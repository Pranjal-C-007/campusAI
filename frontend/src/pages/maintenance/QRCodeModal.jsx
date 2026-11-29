import React, { useEffect, useState, useRef } from 'react';
import QRCode from 'qrcode';
import { X, Download, Printer, Copy, Check, QrCode } from 'lucide-react';

const QRCodeModal = ({ isOpen, onClose, asset, onReportForAsset }) => {
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const printRef = useRef(null);

  useEffect(() => {
    if (asset) {
      // Standard QR payload linking to the asset
      const payload = asset.qr_data || `campuspilot://asset/${asset.asset_id}?name=${encodeURIComponent(asset.name)}&loc=${encodeURIComponent(asset.building + '-' + asset.room_number)}`;
      QRCode.toDataURL(payload, {
        width: 320,
        margin: 2,
        color: {
          dark: '#0f172a',
          light: '#ffffff'
        }
      })
        .then(url => setQrDataUrl(url))
        .catch(err => console.error("QR Code generation error:", err));
    }
  }, [asset]);

  if (!isOpen || !asset) return null;

  const handleDownload = () => {
    if (!qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `QR_${asset.asset_id}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleCopyId = () => {
    navigator.clipboard.writeText(asset.asset_id);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrint = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    printWindow.document.write(`
      <html>
        <head>
          <title>Asset QR Tag - ${asset.asset_id}</title>
          <style>
            body {
              font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
              display: flex;
              align-items: center;
              justify-content: center;
              height: 100vh;
              margin: 0;
              background: #fff;
            }
            .tag {
              border: 2px dashed #0f172a;
              padding: 24px;
              border-radius: 16px;
              text-align: center;
              width: 280px;
            }
            .logo {
              font-weight: 800;
              font-size: 14px;
              color: #4f46e5;
              letter-spacing: 0.5px;
              margin-bottom: 8px;
            }
            .qr-img {
              width: 200px;
              height: 200px;
              margin: 0 auto;
            }
            .asset-id {
              font-size: 18px;
              font-weight: 800;
              color: #0f172a;
              margin-top: 10px;
            }
            .asset-name {
              font-size: 12px;
              font-weight: 600;
              color: #334155;
              margin: 4px 0;
            }
            .location {
              font-size: 11px;
              color: #64748b;
            }
            .instruction {
              font-size: 10px;
              color: #94a3b8;
              margin-top: 10px;
              border-top: 1px solid #e2e8f0;
              padding-top: 6px;
            }
          </style>
        </head>
        <body>
          <div class="tag">
            <div class="logo">CAMPUSPILOT AI • ASSET TAG</div>
            <img class="qr-img" src="${qrDataUrl}" alt="${asset.asset_id}" />
            <div class="asset-id">${asset.asset_id}</div>
            <div class="asset-name">${asset.name}</div>
            <div class="location">${asset.building} • ${asset.room_number}</div>
            <div class="instruction">Scan with CampusPilot AI to report issues or view history</div>
          </div>
          <script>
            window.onload = function() {
              window.print();
              window.close();
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-100 dark:border-indigo-500/20 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white text-base">Asset QR Code</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">{asset.asset_id}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* QR Body */}
        <div className="p-6 flex flex-col items-center text-center">
          <div className="p-4 bg-white rounded-2xl shadow-md border border-slate-200 mb-4 inline-block">
            {qrDataUrl ? (
              <img src={qrDataUrl} alt={asset.asset_id} className="w-56 h-56 object-contain" />
            ) : (
              <div className="w-56 h-56 flex items-center justify-center text-slate-400 text-xs">
                Generating QR...
              </div>
            )}
          </div>

          <div className="w-full bg-slate-50 dark:bg-slate-800/60 p-3.5 rounded-2xl border border-slate-200/60 dark:border-slate-700/60 mb-5 text-left">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Asset Details</span>
              <button
                onClick={handleCopyId}
                className="inline-flex items-center gap-1 text-[11px] text-indigo-600 dark:text-indigo-400 hover:underline font-medium"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied ID' : 'Copy ID'}
              </button>
            </div>
            <p className="text-sm font-bold text-slate-900 dark:text-white">{asset.name}</p>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
              {asset.building} • {asset.room_number} ({asset.department})
            </p>
            <div className="mt-2 flex items-center gap-2">
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 font-semibold">
                {asset.category}
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 font-semibold">
                Condition: {asset.condition}
              </span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-2 gap-3 w-full">
            <button
              onClick={handleDownload}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold transition-all shadow-sm"
            >
              <Download className="w-4 h-4 text-slate-500" />
              Download PNG
            </button>
            <button
              onClick={handlePrint}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-all shadow-sm shadow-indigo-200 dark:shadow-none"
            >
              <Printer className="w-4 h-4" />
              Print Sticker
            </button>
          </div>

          {onReportForAsset && (
            <button
              onClick={() => {
                onClose();
                onReportForAsset(asset);
              }}
              className="mt-3 w-full py-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline text-center"
            >
              Report a Complaint for this Asset →
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default QRCodeModal;
