import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  Users,
  PlusCircle,
  Sparkles,
  CheckCircle2,
  XCircle,
  Search,
  Calendar,
  ArrowRight,
  Clock,
  Briefcase,
  UserCheck,
  AlertCircle,
  Settings2
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { authService, eventService, teamService } from '../../services/campusService';
import StatusBadge from '../../components/StatusBadge';
import Modal from '../../components/Modal';
import EmptyState from '../../components/EmptyState';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import ErrorState from '../../components/ErrorState';

const TEAM_CATEGORIES = [
  'Hackathon',
  'Academic Project',
  'Research',
  'Startup / Product',
  'Competition',
];

const TeamBuilderPage = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlEventId = searchParams.get('event_id') || '';

  const [teams, setTeams] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [skillsList, setSkillsList] = useState([]);
  const [eventsList, setEventsList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [toastMsg, setToastMsg] = useState('');

  // Filters
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [skillFilter, setSkillFilter] = useState('');
  const [eventFilter, setEventFilter] = useState(urlEventId);
  const [mineOnly, setMineOnly] = useState(false);

  // Selected Team & Recommendations
  const [selectedTeam, setSelectedTeam] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [loadingRecs, setLoadingRecs] = useState(false);

  // Create / Manage Modals
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');
  const [createForm, setCreateForm] = useState({
    title: '',
    description: '',
    category: urlEventId ? 'Hackathon' : 'Academic Project',
    department_id: '',
    event_id: urlEventId,
    application_deadline: '',
    required_skills: '',
    preferred_experience: 'Intermediate',
    preferred_department: '',
    target_semester: 6,
    team_size: 4
  });

  // Join Request Modal
  const [joinModalTeam, setJoinModalTeam] = useState(null);
  const [joinRole, setJoinRole] = useState('Full-Stack Developer');
  const [joinMessage, setJoinMessage] = useState('');
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    Promise.all([
      authService.getDepartments().catch(() => []),
      authService.getSkills().catch(() => []),
      eventService.getEvents().catch(() => []),
    ]).then(([depts, skills, evs]) => {
      setDepartments(depts);
      setSkillsList(skills);
      setEventsList(evs.filter((e) => e.status !== 'COMPLETED' && e.status !== 'CANCELLED'));
    });
  }, []);

  useEffect(() => {
    if (urlEventId) {
      setEventFilter(urlEventId);
    }
  }, [urlEventId]);

  const loadRecommendations = async (teamId) => {
    setLoadingRecs(true);
    try {
      const recs = await teamService.getRecommendations(teamId);
      setRecommendations(recs);
    } catch (err) {
      console.error('Error loading recommendations:', err);
    } finally {
      setLoadingRecs(false);
    }
  };

  const fetchTeams = async (preserveSelectedId = null) => {
    setLoading(true);
    setErrorMsg('');
    try {
      const data = await teamService.getTeams({
        search: search.trim() || undefined,
        category: categoryFilter !== 'ALL' ? categoryFilter : undefined,
        department_id: departmentFilter || undefined,
        skill: skillFilter || undefined,
        event_id: eventFilter || undefined,
        mine_only: mineOnly ? true : undefined,
      });
      setTeams(data);
      const targetId = preserveSelectedId || selectedTeam?.id;
      const found = targetId ? data.find((t) => t.id === targetId) : data[0];
      if (found) {
        setSelectedTeam(found);
        loadRecommendations(found.id);
      } else {
        setSelectedTeam(null);
        setRecommendations([]);
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Failed to load project teams.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTeams();
  }, [search, categoryFilter, departmentFilter, skillFilter, eventFilter, mineOnly]);

  const handleSelectTeam = (team) => {
    setSelectedTeam(team);
    loadRecommendations(team.id);
  };

  const handleCreateTeam = async (e) => {
    e.preventDefault();
    setCreating(true);
    setCreateError('');
    try {
      const deptObj = departments.find((d) => String(d.id) === String(createForm.department_id));
      const created = await teamService.createTeam({
        title: createForm.title.trim(),
        description: createForm.description.trim(),
        category: createForm.category,
        department_id: createForm.department_id ? parseInt(createForm.department_id, 10) : null,
        event_id: createForm.event_id ? parseInt(createForm.event_id, 10) : null,
        application_deadline: createForm.application_deadline ? `${createForm.application_deadline}T23:59:59` : null,
        requirement: {
          required_skills: createForm.required_skills.trim(),
          preferred_experience: createForm.preferred_experience,
          preferred_department: deptObj ? deptObj.name : createForm.preferred_department || undefined,
          target_semester: parseInt(createForm.target_semester, 10) || 6,
          team_size: parseInt(createForm.team_size, 10) || 4,
        },
      });
      setIsCreateOpen(false);
      setToastMsg('Project team created! AI teammate recommendations are ready.');
      fetchTeams(created.id);
    } catch (err) {
      setCreateError(err.response?.data?.detail || 'Failed to create project team.');
    } finally {
      setCreating(false);
    }
  };

  const handleSubmitJoin = async (e) => {
    e.preventDefault();
    if (!joinModalTeam) return;
    setJoining(true);
    try {
      const res = await teamService.joinTeam(joinModalTeam.id, joinRole, joinMessage);
      setToastMsg(res.message);
      setJoinModalTeam(null);
      setJoinMessage('');
      fetchTeams(joinModalTeam.id);
    } catch (err) {
      setToastMsg(err.response?.data?.detail || 'Unable to submit join request.');
      setJoinModalTeam(null);
    } finally {
      setJoining(false);
    }
  };

  const handleDecision = async (teamId, memberId, action) => {
    try {
      const updated = await teamService.decideJoinRequest(teamId, memberId, action);
      setToastMsg(
        action === 'ACCEPT'
          ? 'Teammate accepted into project!'
          : 'Join request declined.'
      );
      setSelectedTeam(updated);
      fetchTeams(teamId);
    } catch (err) {
      setToastMsg(err.response?.data?.detail || 'Action failed.');
    }
  };

  const handleStatusChange = async (teamId, newStatus) => {
    try {
      const updated = await teamService.updateTeam(teamId, { status: newStatus });
      setToastMsg(`Project status updated to ${updated.status}.`);
      setSelectedTeam(updated);
      fetchTeams(teamId);
    } catch (err) {
      setToastMsg(err.response?.data?.detail || 'Failed to update team status.');
    }
  };

  const isOwner = selectedTeam && user && selectedTeam.creator_id === user.id;
  const acceptedMembers = selectedTeam ? selectedTeam.members.filter((m) => m.status === 'ACCEPTED') : [];
  const pendingMembers = selectedTeam ? selectedTeam.members.filter((m) => m.status === 'PENDING') : [];

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-600 dark:text-indigo-400 text-xs font-semibold mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            Explainable AI Teammate Matching & Project Collaboration
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            AI Team Builder
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Create project teams, discover teammates with transparent match explanations, and manage join requests.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start">
          <Link
            to="/student/profile"
            className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-indigo-400"
          >
            Update My Skills
          </Link>
          <button
            onClick={() => {
              setCreateError('');
              setCreateForm((prev) => ({
                ...prev,
                event_id: eventFilter || prev.event_id,
                category: eventFilter ? 'Hackathon' : prev.category,
              }));
              setIsCreateOpen(true);
            }}
            className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs sm:text-sm transition-all shadow-glow-sm flex items-center gap-1.5"
          >
            <PlusCircle className="w-4 h-4" />
            Create Project Team
          </button>
        </div>
      </div>

      {toastMsg && (
        <div className="p-3.5 rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/30 flex items-center justify-between text-indigo-700 dark:text-indigo-300 text-xs">
          <span>{toastMsg}</span>
          <button onClick={() => setToastMsg('')}>✕</button>
        </div>
      )}

      {/* Search & Filters */}
      <div className="glass-panel p-4 rounded-2xl border border-slate-100 dark:border-slate-800 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setMineOnly(false)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold ${
                !mineOnly
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              All Projects
            </button>
            <button
              onClick={() => setMineOnly(true)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold ${
                mineOnly
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              My Teams & Requests
            </button>
            {eventFilter && (
              <button
                onClick={() => {
                  setEventFilter('');
                  searchParams.delete('event_id');
                  setSearchParams(searchParams);
                }}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-purple-50 dark:bg-purple-500/15 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-500/30"
              >
                Filtered by Event ✕
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search project or skill..."
                className="pl-8 pr-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500 w-52"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-700 dark:text-slate-300"
            >
              <option value="ALL">All Categories</option>
              {TEAM_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>

            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              className="px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-700 dark:text-slate-300"
            >
              <option value="">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>{d.code} - {d.name}</option>
              ))}
            </select>

            <select
              value={skillFilter}
              onChange={(e) => setSkillFilter(e.target.value)}
              className="px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-700 dark:text-slate-300"
            >
              <option value="">All Skills</option>
              {skillsList.map((s) => (
                <option key={s.id} value={s.name}>{s.name}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Main Split View */}
      {errorMsg ? (
        <ErrorState title="Unable to load teams" message={errorMsg} onRetry={() => fetchTeams()} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column (5 cols): Projects List */}
          <div className="lg:col-span-5 space-y-4">
            <h3 className="font-bold text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1">
              Available Projects ({teams.length})
            </h3>

            {loading ? (
              <LoadingSkeleton count={3} />
            ) : teams.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No matching projects"
                description="No projects match your current filters. Try clearing filters or start a new team."
                actionText="Create Team"
                onAction={() => setIsCreateOpen(true)}
              />
            ) : (
              teams.map((team) => {
                const isSelected = selectedTeam?.id === team.id;
                const canRequest =
                  !team.my_membership_status &&
                  team.status === 'OPEN' &&
                  team.spots_remaining > 0;

                return (
                  <div
                    key={team.id}
                    onClick={() => handleSelectTeam(team)}
                    className={`glass-panel p-5 rounded-3xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'border-indigo-500 bg-white dark:bg-slate-900 shadow-glow-sm'
                        : 'border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <StatusBadge status={team.status} />
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px] font-semibold">
                          {team.category}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        Owner: <strong className="text-slate-800 dark:text-slate-200">{team.creator_name}</strong>
                      </span>
                    </div>

                    <h4 className="font-bold text-slate-900 dark:text-white text-base leading-snug">{team.title}</h4>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 line-clamp-2">{team.description}</p>

                    {team.event_title && (
                      <div className="mt-2 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-purple-50 dark:bg-purple-500/15 text-purple-700 dark:text-purple-300 text-[11px] font-semibold">
                        <Calendar className="w-3 h-3" /> Event: {team.event_title}
                      </div>
                    )}

                    {team.requirements && (
                      <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap gap-1.5">
                        {team.requirements.required_skills.split(',').map((skill, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-0.5 rounded-lg bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 text-[10px] font-semibold border border-indigo-200 dark:border-indigo-500/20"
                          >
                            {skill.trim()}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="mt-3 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span>
                        <strong className="text-slate-800 dark:text-slate-200">{team.spots_remaining}</strong> of {team.team_size} spots open
                      </span>

                      {team.my_membership_status ? (
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold">
                          {team.my_membership_status === 'ACCEPTED'
                            ? 'Member'
                            : team.my_membership_status === 'PENDING'
                            ? 'Request Pending'
                            : 'Declined'}
                        </span>
                      ) : canRequest ? (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setJoinModalTeam(team);
                          }}
                          className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
                        >
                          Request to Join <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <span className="text-[11px] text-slate-400">{team.status}</span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Right Column (7 cols): Team Details, Members, Requests & AI Recommendations */}
          <div className="lg:col-span-7 space-y-5">
            {selectedTeam ? (
              <>
                {/* Selected Team Detail Card */}
                <div className="glass-panel p-6 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1.5">
                        <StatusBadge status={selectedTeam.status} />
                        <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 text-xs font-semibold">
                          {selectedTeam.category}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          {selectedTeam.department_name}
                        </span>
                      </div>
                      <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">{selectedTeam.title}</h2>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                        {selectedTeam.description}
                      </p>
                    </div>

                    {isOwner && (
                      <div className="flex items-center gap-2">
                        <Settings2 className="w-4 h-4 text-slate-400" />
                        <select
                          value={selectedTeam.status}
                          onChange={(e) => handleStatusChange(selectedTeam.id, e.target.value)}
                          className="px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200"
                        >
                          <option value="OPEN">OPEN</option>
                          <option value="FULL">FULL</option>
                          <option value="COMPLETED">COMPLETED</option>
                          <option value="CLOSED">CLOSED</option>
                        </select>
                      </div>
                    )}
                  </div>

                  {/* Key Metrics Row */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Open Positions</span>
                      <span className="font-bold text-slate-900 dark:text-white">
                        {selectedTeam.spots_remaining} of {selectedTeam.team_size} seats left
                      </span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Application Deadline</span>
                      <span className="font-bold text-amber-600 dark:text-amber-400">
                        {selectedTeam.application_deadline
                          ? new Date(selectedTeam.application_deadline).toLocaleDateString()
                          : 'Rolling'}
                      </span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Linked Event</span>
                      <span className="font-bold text-indigo-600 dark:text-indigo-400 truncate block">
                        {selectedTeam.event_title || 'General Campus Project'}
                      </span>
                    </div>
                  </div>

                  {/* Current Team Members & Their Skills */}
                  <div className="space-y-2.5">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Current Team Members ({acceptedMembers.length} / {selectedTeam.team_size})
                    </h4>
                    <div className="space-y-2">
                      {acceptedMembers.map((m) => (
                        <div
                          key={m.id}
                          className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-slate-900 dark:text-white">{m.user_name}</span>
                              <span className="px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 text-[10px] font-semibold">
                                {m.role_in_team}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              {m.department_name || 'Student'} {m.semester ? `• Sem ${m.semester}` : ''}
                            </p>
                          </div>

                          <div className="flex flex-wrap gap-1">
                            {m.skills?.length > 0 ? (
                              m.skills.map((sk, i) => (
                                <span
                                  key={i}
                                  className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[10px] font-medium text-slate-700 dark:text-slate-300"
                                >
                                  {sk}
                                </span>
                              ))
                            ) : (
                              <span className="text-[10px] text-slate-400">No skills listed</span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Pending Join Requests (Owner Management) */}
                  {isOwner && pendingMembers.length > 0 && (
                    <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                        Pending Join Requests ({pendingMembers.length})
                      </h4>
                      <div className="space-y-2">
                        {pendingMembers.map((reqItem) => (
                          <div
                            key={reqItem.id}
                            className="p-3.5 rounded-2xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-bold text-slate-900 dark:text-white">{reqItem.user_name}</span>
                                <span className="text-[11px] text-slate-500">wants role: <strong>{reqItem.role_in_team}</strong></span>
                              </div>
                              {reqItem.application_message && (
                                <p className="text-[11px] text-slate-600 dark:text-slate-300 italic">"{reqItem.application_message}"</p>
                              )}
                              <div className="flex flex-wrap gap-1">
                                {reqItem.skills?.map((sk, idx) => (
                                  <span key={idx} className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 text-[10px] border border-slate-200 dark:border-slate-700">
                                    {sk}
                                  </span>
                                ))}
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                onClick={() => handleDecision(selectedTeam.id, reqItem.id, 'ACCEPT')}
                                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" /> Accept
                              </button>
                              <button
                                onClick={() => handleDecision(selectedTeam.id, reqItem.id, 'REJECT')}
                                className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold flex items-center gap-1"
                              >
                                <XCircle className="w-3.5 h-3.5" /> Reject
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {!selectedTeam.my_membership_status && selectedTeam.status === 'OPEN' && selectedTeam.spots_remaining > 0 && (
                    <button
                      onClick={() => setJoinModalTeam(selectedTeam)}
                      className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                    >
                      <UserCheck className="w-4 h-4" />
                      Request to Join This Team
                    </button>
                  )}
                </div>

                {/* AI Recommended Teammates (with explicit explanations) */}
                <div className="glass-panel p-6 rounded-3xl border border-indigo-200 dark:border-indigo-500/30 space-y-4">
                  <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
                    <span className="text-[10px] uppercase font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5" />
                      AI Teammate Recommendations
                    </span>
                    <h3 className="font-extrabold text-slate-900 dark:text-white text-lg mt-0.5">
                      Suggested Teammates for "{selectedTeam.title}"
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Ranked by matching technical skills, shared project interests, and department compatibility — with clear explanations.
                    </p>
                  </div>

                  {loadingRecs ? (
                    <LoadingSkeleton count={2} />
                  ) : recommendations.length === 0 ? (
                    <p className="text-center text-xs text-slate-400 py-8">
                      No additional candidates available outside current team members and applicants.
                    </p>
                  ) : (
                    <div className="space-y-4">
                      {recommendations.map((rec) => (
                        <div
                          key={rec.user_id}
                          className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 space-y-3"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <h4 className="font-bold text-sm text-slate-900 dark:text-white">{rec.full_name}</h4>
                                <span className="text-xs text-slate-500 dark:text-slate-400">
                                  • {rec.department} • {rec.academic_year || `Sem ${rec.semester}`}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                {rec.email} • Availability: {rec.availability || 'Flexible'}
                              </p>
                            </div>
                            {rec.department_compatible && (
                              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-[11px] font-semibold">
                                Dept. Match
                              </span>
                            )}
                          </div>

                          {/* Why Recommended Explanations */}
                          <div className="p-3 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-500/20 space-y-1">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300 block">
                              Why Recommended
                            </span>
                            <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-200 list-disc pl-4">
                              {rec.match_reasons.map((reason, rIdx) => (
                                <li key={rIdx}>{reason}</li>
                              ))}
                            </ul>
                          </div>

                          {rec.project_experience && (
                            <p className="text-xs text-slate-600 dark:text-slate-300 flex items-start gap-1.5">
                              <Briefcase className="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
                              <span><strong>Experience:</strong> {rec.project_experience}</span>
                            </p>
                          )}

                          <div className="flex flex-wrap items-center gap-1.5 pt-1">
                            <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium mr-1">Skills:</span>
                            {rec.skills.map((skill, sIdx) => {
                              const isMatched = rec.matched_skills.includes(skill);
                              return (
                                <span
                                  key={sIdx}
                                  className={`px-2 py-0.5 rounded-lg text-[10px] font-semibold border ${
                                    isMatched
                                      ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
                                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                                  }`}
                                >
                                  {isMatched ? `✓ ${skill}` : skill}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <EmptyState
                icon={Users}
                title="Select a project"
                description="Choose a project on the left to view team members, open positions, and AI teammate recommendations."
              />
            )}
          </div>
        </div>
      )}

      {/* Modal: Create Project Team */}
      <Modal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Create Project Team"
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleCreateTeam} className="space-y-4">
          {createError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{createError}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Project Title</label>
            <input
              type="text"
              required
              minLength={3}
              value={createForm.title}
              onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })}
              placeholder="e.g., Smart Energy Grid Optimizer"
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Project Category</label>
              <select
                value={createForm.category}
                onChange={(e) => setCreateForm({ ...createForm, category: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
              >
                {TEAM_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Linked Event (Optional)</label>
              <select
                value={createForm.event_id}
                onChange={(e) => setCreateForm({ ...createForm, event_id: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="">None (Standalone Project)</option>
                {eventsList.map((ev) => (
                  <option key={ev.id} value={ev.id}>{ev.title}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Project Description</label>
            <textarea
              required
              minLength={10}
              rows={3}
              value={createForm.description}
              onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
              placeholder="Describe the problem, goals, and roles you need..."
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Required Skills (comma separated)
            </label>
            <input
              type="text"
              required
              value={createForm.required_skills}
              onChange={(e) => setCreateForm({ ...createForm, required_skills: e.target.value })}
              placeholder="e.g., React, Python, Machine Learning, UI/UX"
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Team Size</label>
              <input
                type="number"
                min={2}
                max={15}
                required
                value={createForm.team_size}
                onChange={(e) => setCreateForm({ ...createForm, team_size: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Preferred Dept.</label>
              <select
                value={createForm.department_id}
                onChange={(e) => setCreateForm({ ...createForm, department_id: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="">Any Department</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Application Deadline</label>
              <input
                type="date"
                value={createForm.application_deadline}
                onChange={(e) => setCreateForm({ ...createForm, application_deadline: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={creating}
            className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm transition-all shadow-glow-sm"
          >
            {creating ? 'Publishing & Matching...' : 'Publish Project & Find Teammates'}
          </button>
        </form>
      </Modal>

      {/* Modal: Request to Join */}
      <Modal
        isOpen={!!joinModalTeam}
        onClose={() => setJoinModalTeam(null)}
        title={`Request to Join "${joinModalTeam?.title || ''}"`}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSubmitJoin} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Preferred Role</label>
            <input
              type="text"
              required
              value={joinRole}
              onChange={(e) => setJoinRole(e.target.value)}
              placeholder="e.g., Backend Developer, UI/UX Designer"
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Short Note to Team Owner</label>
            <textarea
              rows={3}
              value={joinMessage}
              onChange={(e) => setJoinMessage(e.target.value)}
              placeholder="Share why your skills and experience fit this project..."
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
            />
          </div>
          <button
            type="submit"
            disabled={joining}
            className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs"
          >
            {joining ? 'Sending Request...' : 'Send Join Request'}
          </button>
        </form>
      </Modal>
    </div>
  );
};

export default TeamBuilderPage;
