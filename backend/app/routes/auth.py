from datetime import datetime, timedelta
from email.message import EmailMessage
import os
import secrets
import smtplib
import requests as http_requests
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database.connection import get_db
from app.models.user import User, StudentProfile, FacultyProfile, Department
from app.models.auth_tokens import RefreshToken, PasswordResetToken
from app.schemas.auth import (
    LoginRequest,
    RegisterRequest,
    Token,
    RefreshTokenRequest,
    LogoutRequest,
    ForgotPasswordRequest,
    ResetPasswordRequest,
    GoogleAuthRequest,
)
from app.schemas.user import UserOut
from app.auth.security import (
    verify_password,
    get_password_hash,
    create_access_token,
    generate_refresh_token,
    hash_token,
)
from app.auth.deps import get_current_user

router = APIRouter(prefix="/auth", tags=["Authentication"])

ALLOWED_PUBLIC_ROLES = {"STUDENT", "FACULTY"}
REFRESH_TOKEN_EXPIRE_DAYS = 7
RESET_OTP_EXPIRE_MINUTES = 15


def _issue_tokens(user: User, db: Session) -> dict:
    access_token = create_access_token(
        data={"sub": str(user.id), "user_id": user.id, "email": user.email, "role": user.role}
    )
    raw_refresh = generate_refresh_token()
    db.add(
        RefreshToken(
            user_id=user.id,
            token_hash=hash_token(raw_refresh),
            expires_at=datetime.utcnow() + timedelta(days=REFRESH_TOKEN_EXPIRE_DAYS),
        )
    )
    db.commit()
    return {
        "access_token": access_token,
        "refresh_token": raw_refresh,
        "token_type": "bearer",
        "role": user.role,
        "user_id": user.id,
        "full_name": user.full_name,
        "email": user.email,
    }


@router.post("/register", response_model=Token)
def register_user(req: RegisterRequest, db: Session = Depends(get_db)):
    requested_role = (req.role or "STUDENT").strip().upper()
    if requested_role not in ALLOWED_PUBLIC_ROLES:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Public registration is restricted to STUDENT and FACULTY accounts.",
        )

    existing = db.query(User).filter(User.email == req.email.lower().strip()).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this email address already exists.",
        )

    dept_id = None
    if req.department_code:
        dept = db.query(Department).filter(Department.code == req.department_code.upper()).first()
        if dept:
            dept_id = dept.id

    user = User(
        email=req.email.lower().strip(),
        hashed_password=get_password_hash(req.password),
        full_name=req.full_name.strip(),
        role=requested_role,
        phone=req.phone,
        department_id=dept_id,
        avatar_url=f"https://api.dicebear.com/7.x/initials/svg?seed={req.full_name}",
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    if user.role == "STUDENT":
        db.add(
            StudentProfile(
                user_id=user.id,
                department_id=dept_id,
                roll_number=req.roll_number,
                semester=req.semester or 1,
                availability="Flexible",
            )
        )
    elif user.role == "FACULTY":
        db.add(
            FacultyProfile(
                user_id=user.id,
                department_id=dept_id,
                designation=req.designation or "Assistant Professor",
            )
        )
    db.commit()

    return _issue_tokens(user, db)


@router.post("/login", response_model=Token)
def login_user(req: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == req.email.lower().strip()).first()
    if not user or not verify_password(req.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password. Please try again.",
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Your account has been deactivated. Please contact the campus admin.",
        )

    return _issue_tokens(user, db)


@router.post("/refresh", response_model=Token)
def refresh_access_token(req: RefreshTokenRequest, db: Session = Depends(get_db)):
    token_row = (
        db.query(RefreshToken)
        .filter(RefreshToken.token_hash == hash_token(req.refresh_token))
        .first()
    )
    if not token_row or token_row.revoked or token_row.expires_at < datetime.utcnow():
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired refresh token. Please sign in again.",
        )

    user = db.query(User).filter(User.id == token_row.user_id, User.is_active == True).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found or inactive.")

    # Rotate refresh token
    token_row.revoked = True
    db.commit()
    return _issue_tokens(user, db)


@router.post("/logout")
def logout_user(req: LogoutRequest = LogoutRequest(), db: Session = Depends(get_db)):
    if req.refresh_token:
        token_row = (
            db.query(RefreshToken)
            .filter(RefreshToken.token_hash == hash_token(req.refresh_token))
            .first()
        )
        if token_row:
            token_row.revoked = True
            db.commit()
    return {"message": "Successfully logged out and session revoked."}


@router.post("/forgot-password")
def forgot_password(req: ForgotPasswordRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == req.email.lower().strip()).first()
    if not user:
        return {"message": "If an account exists for that email, a 6-digit reset OTP has been generated."}

    otp = f"{secrets.randbelow(1000000):06d}"
    db.add(
        PasswordResetToken(
            user_id=user.id,
            otp_hash=hash_token(otp),
            expires_at=datetime.utcnow() + timedelta(minutes=RESET_OTP_EXPIRE_MINUTES),
        )
    )
    db.commit()

    resp = {"message": "If an account exists for that email, a 6-digit reset OTP has been sent."}
    mailtrap_token = os.getenv("MAILTRAP_API_TOKEN")
    smtp_host = os.getenv("SMTP_HOST")
    smtp_user = os.getenv("SMTP_USER")
    smtp_pass = os.getenv("SMTP_PASS")
    smtp_port = int(os.getenv("SMTP_PORT", "587"))

    email_body = (
        f"Hello {user.full_name},\n\n"
        f"Your 6-digit password reset OTP is: {otp}\n"
        f"This code expires in {RESET_OTP_EXPIRE_MINUTES} minutes.\n\n"
        "If you did not request this, please ignore this email."
    )

    if mailtrap_token:
        http_requests.post(
            "https://send.api.mailtrap.io/api/send",
            headers={
                "Authorization": f"Bearer {mailtrap_token}",
                "Content-Type": "application/json",
            },
            json={
                "from": {
                    "email": os.getenv("MAILTRAP_SENDER_EMAIL", "hello@demomailtrap.co"),
                    "name": os.getenv("MAILTRAP_SENDER_NAME", "CampusPilot AI"),
                },
                "to": [{"email": user.email}],
                "subject": "CampusPilot AI - Password Reset OTP",
                "text": email_body,
                "category": "Password Reset",
            },
            timeout=10,
        )
    elif smtp_host and smtp_user and smtp_pass:
        msg = EmailMessage()
        msg["Subject"] = "CampusPilot AI - Password Reset OTP"
        msg["From"] = os.getenv("SMTP_FROM", smtp_user)
        msg["To"] = user.email
        msg.set_content(email_body)
        with smtplib.SMTP(smtp_host, smtp_port, timeout=10) as server:
            server.starttls()
            server.login(smtp_user, smtp_pass)
            server.send_message(msg)
    else:
        resp["dev_otp"] = otp
    return resp


@router.post("/reset-password")
def reset_password(req: ResetPasswordRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == req.email.lower().strip()).first()
    if not user:
        raise HTTPException(status_code=400, detail="Invalid email or OTP.")

    reset_row = (
        db.query(PasswordResetToken)
        .filter(
            PasswordResetToken.user_id == user.id,
            PasswordResetToken.otp_hash == hash_token(req.otp.strip()),
            PasswordResetToken.used == False,
            PasswordResetToken.expires_at >= datetime.utcnow(),
        )
        .order_by(PasswordResetToken.created_at.desc())
        .first()
    )
    if not reset_row:
        raise HTTPException(status_code=400, detail="Invalid or expired OTP.")

    user.hashed_password = get_password_hash(req.new_password)
    reset_row.used = True
    # Revoke all active refresh tokens for this user
    db.query(RefreshToken).filter(RefreshToken.user_id == user.id, RefreshToken.revoked == False).update(
        {"revoked": True}
    )
    db.commit()
    return {"message": "Password reset successfully. Please sign in with your new password."}


@router.post("/google", response_model=Token)
def google_sign_in(req: GoogleAuthRequest, db: Session = Depends(get_db)):
    try:
        r = http_requests.get(
            "https://oauth2.googleapis.com/tokeninfo",
            params={"id_token": req.id_token},
            timeout=5,
        )
        if r.status_code != 200:
            raise HTTPException(status_code=401, detail="Invalid Google ID token.")
        info = r.json()
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=503, detail="Unable to verify Google token.")

    email = (info.get("email") or "").lower().strip()
    if not email or info.get("email_verified") not in (True, "true"):
        raise HTTPException(status_code=401, detail="Google account email is not verified.")

    expected_aud = os.getenv("GOOGLE_CLIENT_ID")
    if expected_aud and info.get("aud") != expected_aud:
        raise HTTPException(status_code=401, detail="Google token audience mismatch.")

    user = db.query(User).filter(User.email == email).first()
    if not user:
        full_name = info.get("name") or email.split("@")[0]
        user = User(
            email=email,
            hashed_password=get_password_hash(secrets.token_urlsafe(32)),
            full_name=full_name,
            role="STUDENT",
            avatar_url=info.get("picture") or f"https://api.dicebear.com/7.x/initials/svg?seed={full_name}",
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        db.add(StudentProfile(user_id=user.id, semester=1, availability="Flexible"))
        db.commit()

    if not user.is_active:
        raise HTTPException(status_code=400, detail="Your account has been deactivated.")

    return _issue_tokens(user, db)


@router.get("/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user
