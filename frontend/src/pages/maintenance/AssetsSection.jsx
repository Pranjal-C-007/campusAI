import React, { useState } from 'react';
import {
  Plus,
  QrCode,
  Search,
  MapPin,
  Building2,
  History,
  Edit3,
  AlertTriangle,
  CalendarPlus,
  Camera,
  CheckCircle2,
} from 'lucide-react';
import Modal from '../../components/Modal';
import { maintenanceService } from '../../services/campusService';
import {
  AssetQRCodeView,
  MaintenanceBadge,
  QRScannerModal,
} from './MaintenanceBadges';

const ASSET_CATEGORIES = [
  'AC',
  'Projector',
  'Computer',
  'Laboratory Equipment',
  'Fans',
  'Electrical',
  'Network',
  'Plumbing',
  'Furniture',
];

const ASSET_CONDITIONS = ['EXCELLENT', 'GOOD', 'FAIR', 'NEEDS_REPAIR', 'CRITICAL'];
const ASSET_STATUSES = ['OPERATIONAL', 'UNDER_MAINTENANCE', 'OUT_OF_SERVICE'];
const DEPARTMENTS = ['CSE', 'IT', 'ECE', 'MECH', 'MGMT', 'Central Library', 'Administration'];

const AssetsSection = ({
  assets,
  isAdmin,
  canManage,
  technicians,
  onRefresh,
  onReportForAsset,
  onNotify,
}) => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [conditionFilter, setConditionFilter] = useState('ALL');
  const [deptFilter, setDeptFilter] = useState('ALL');

  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [qrModalAsset, setQrModalAsset] = useState(null);
  const [detailAsset, setDetailAsset] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [editingAsset, setEditingAsset] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [newAsset, setNewAsset] = useState({
    asset_code: '',
    name: '',
    category: 'AC',
    department: 'CSE',
    location: '',
    condition: 'GOOD',
    serial_number: '',
    manufacturer: '',
    notes: '',
  });

  const [editForm, setEditForm] = useState({
    name: '',
    category: '',
    department: '',
    location: '',
    condition: 'GOOD',
    status: 'OPERATIONAL',
    notes: '',
  });

  const [pmForm, setPmForm] = useState({
    title: '',
    maintenance_type: 'PREVENTIVE',
    scheduled_date: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
    assigned_to_id: '',
  });

  const filteredAssets = assets.filter((a) => {
    const q = search.toLowerCase();
    const matchesSearch =
      !q ||
      a.name.toLowerCase().includes(q) ||
      a.asset_code.toLowerCase().includes(q) ||
      a.location.toLowerCase().includes(q) ||
      a.department.toLowerCase().includes(q);
    const matchesCat = categoryFilter === 'ALL' || a.category.toLowerCase() === categoryFilter.toLowerCase();
    const matchesCond = conditionFilter === 'ALL' || a.condition === conditionFilter;
    const matchesDept = deptFilter === 'ALL' || a.department === deptFilter;
    return matchesSearch && matchesCat && matchesCond && matchesDept;
  });

  const openAssetDetail = async (assetId) => {
    setLoadingDetail(true);
    try {
      const data = await maintenanceService.getAssetDetail(assetId);
      setDetailAsset(data);
    } catch (err) {
      onNotify?.(err.response?.data?.detail || 'Could not load asset history.', 'error');
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleScanDetected = async (code) => {
    setIsScannerOpen(false);
    try {
      const data = await maintenanceService.lookupAsset(code);
      setDetailAsset(data);
      onNotify?.(`QR scanned: Loaded ${data.name} (${data.asset_code})`);
    } catch (err) {
      onNotify?.(err.response?.data?.detail || `No asset matched QR '${code}'`, 'error');
    }
  };

  const handleRegisterAsset = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const created = await maintenanceService.createAsset(newAsset);
      setIsRegisterOpen(false);
      setNewAsset({
        asset_code: '',
        name: '',
        category: 'AC',
        department: 'CSE',
        location: '',
        condition: 'GOOD',
        serial_number: '',
        manufacturer: '',
        notes: '',
      });
      setQrModalAsset(created);
      onNotify?.(`Registered ${created.name} (${created.asset_code}) with unique QR code.`);
      onRefresh();
    } catch (err) {
      onNotify?.(err.response?.data?.detail || 'Failed to register asset.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (asset) => {
    setEditingAsset(asset);
    setEditForm({
      name: asset.name,
      category: asset.category,
      department: asset.department,
      location: asset.location,
      condition: asset.condition,
      status: asset.status,
      notes: asset.notes || '',
    });
  };

  const handleUpdateAsset = async (e) => {
    e.preventDefault();
    if (!editingAsset) return;
    setSubmitting(true);
    try {
      await maintenanceService.updateAsset(editingAsset.id, editForm);
      setEditingAsset(null);
      onNotify?.(`Updated asset ${editingAsset.asset_code}.`);
      onRefresh();
      if (detailAsset && detailAsset.id === editingAsset.id) {
        openAssetDetail(editingAsset.id);
      }
    } catch (err) {
      onNotify?.(err.response?.data?.detail || 'Failed to update asset.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSchedulePM = async (e) => {
    e.preventDefault();
    if (!detailAsset || !pmForm.title.trim()) return;
    setSubmitting(true);
    try {
      await maintenanceService.schedulePreventive(detailAsset.id, {
        title: pmForm.title,
        maintenance_type: pmForm.maintenance_type,
        scheduled_date: `${pmForm.scheduled_date}T10:00:00`,
        assigned_to_id: pmForm.assigned_to_id ? Number(pmForm.assigned_to_id) : null,
      });
      setPmForm({
        title: '',
        maintenance_type: 'PREVENTIVE',
        scheduled_date: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
        assigned_to_id: '',
      });
      onNotify?.(`Preventive check scheduled for ${detailAsset.asset_code}.`);
      await openAssetDetail(detailAsset.id);
      onRefresh();
    } catch (err) {
      onNotify?.(err.response?.data?.detail || 'Failed to schedule maintenance.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="glass-panel p-4 rounded-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[210px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search by asset name, ID, location, department..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">All Categories</option>
            {ASSET_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>

          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">All Departments</option>
            {DEPARTMENTS.map((dept) => (
              <option key={dept} value={dept}>{dept}</option>
            ))}
          </select>

          <select
            value={conditionFilter}
            onChange={(e) => setConditionFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">All Conditions</option>
            {ASSET_CONDITIONS.map((cond) => (
              <option key={cond} value={cond}>{cond.replace(/_/g, ' ')}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsScannerOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors"
          >
            <Camera className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            Scan QR Code
          </button>

          {isAdmin && (
            <button
              type="button"
              onClick={() => setIsRegisterOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-sm transition-colors"
            >
              <Plus className="w-4 h-4" />
              Register Asset
            </button>
          )}
        </div>
      </div>

      {/* Assets Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filteredAssets.length === 0 ? (
          <div className="col-span-full glass-panel p-10 rounded-2xl text-center text-xs text-slate-400">
            No registered campus assets match your current filters.
          </div>
        ) : (
          filteredAssets.map((asset) => (
            <div
              key={asset.id}
              className="glass-panel glass-panel-hover p-5 rounded-2xl flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="inline-block font-mono text-[11px] font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-500/10 px-2 py-0.5 rounded-md">
                      {asset.asset_code}
                    </span>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-1.5">
                      {asset.name}
                    </h3>
                  </div>
                  <MaintenanceBadge value={asset.condition} kind="condition" />
                </div>

                <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                  <div className="flex items-center gap-2">
                    <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>
                      <strong>{asset.category}</strong> • {asset.department}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{asset.location}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <MaintenanceBadge value={asset.status} kind="status" />
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {asset.complaint_count || 0} ticket(s) • {asset.open_complaint_count || 0} open
                  </span>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setQrModalAsset(asset)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 hover:bg-indigo-100 dark:hover:bg-indigo-500/20 text-indigo-600 dark:text-indigo-300 text-[11px] font-semibold transition-colors"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    QR Code
                  </button>
                  <button
                    type="button"
                    onClick={() => openAssetDetail(asset.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-semibold transition-colors"
                  >
                    <History className="w-3.5 h-3.5" />
                    History
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  {canManage && (
                    <button
                      type="button"
                      onClick={() => openEditModal(asset)}
                      className="p-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors"
                      title="Update asset info & condition"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onReportForAsset(asset)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-500/10 hover:bg-rose-100 dark:hover:bg-rose-500/20 text-rose-600 dark:text-rose-300 text-[11px] font-semibold transition-colors"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Report
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Register New Asset Modal (Admin) */}
      <Modal
        isOpen={isRegisterOpen}
        onClose={() => setIsRegisterOpen(false)}
        title="Register New Campus Asset"
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleRegisterAsset} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Asset Name *
              </label>
              <input
                type="text"
                required
                value={newAsset.name}
                onChange={(e) => setNewAsset({ ...newAsset, name: e.target.value })}
                placeholder="e.g., LG Split AC 1.5T"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Asset ID (optional auto)
              </label>
              <input
                type="text"
                value={newAsset.asset_code}
                onChange={(e) => setNewAsset({ ...newAsset, asset_code: e.target.value })}
                placeholder="e.g., AST-AC-205"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Category *
              </label>
              <select
                value={newAsset.category}
                onChange={(e) => setNewAsset({ ...newAsset, category: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
              >
                {ASSET_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Department *
              </label>
              <select
                value={newAsset.department}
                onChange={(e) => setNewAsset({ ...newAsset, department: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
              >
                {DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Initial Condition
              </label>
              <select
                value={newAsset.condition}
                onChange={(e) => setNewAsset({ ...newAsset, condition: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
              >
                {ASSET_CONDITIONS.map((c) => (
                  <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Campus Location *
            </label>
            <input
              type="text"
              required
              value={newAsset.location}
              onChange={(e) => setNewAsset({ ...newAsset, location: e.target.value })}
              placeholder="e.g., Science Block, Floor 2, Room A-202"
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Manufacturer
              </label>
              <input
                type="text"
                value={newAsset.manufacturer}
                onChange={(e) => setNewAsset({ ...newAsset, manufacturer: e.target.value })}
                placeholder="e.g., Daikin / Epson / Dell"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Serial Number
              </label>
              <input
                type="text"
                value={newAsset.serial_number}
                onChange={(e) => setNewAsset({ ...newAsset, serial_number: e.target.value })}
                placeholder="Optional manufacturer serial"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Notes
            </label>
            <textarea
              rows={2}
              value={newAsset.notes}
              onChange={(e) => setNewAsset({ ...newAsset, notes: e.target.value })}
              placeholder="Maintenance specifications or warranty details..."
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsRegisterOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold disabled:opacity-50"
            >
              {submitting ? 'Saving...' : 'Register & Generate QR'}
            </button>
          </div>
        </form>
      </Modal>

      {/* QR Code Display Modal */}
      <Modal
        isOpen={Boolean(qrModalAsset)}
        onClose={() => setQrModalAsset(null)}
        title={`Asset QR Code • ${qrModalAsset?.asset_code || ''}`}
        maxWidth="max-w-sm"
      >
        {qrModalAsset && (
          <div className="text-center space-y-4">
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">{qrModalAsset.name}</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{qrModalAsset.location}</p>
            </div>
            <AssetQRCodeView
              value={qrModalAsset.qr_token}
              assetCode={qrModalAsset.asset_code}
              assetName={qrModalAsset.name}
            />
            <p className="text-[11px] font-mono text-slate-400 break-all">{qrModalAsset.qr_token}</p>
            <button
              type="button"
              onClick={() => {
                const target = qrModalAsset;
                setQrModalAsset(null);
                onReportForAsset(target);
              }}
              className="w-full py-2 rounded-xl bg-rose-50 dark:bg-rose-500/10 hover:bg-rose-100 text-rose-600 dark:text-rose-300 text-xs font-semibold transition-colors"
            >
              Report Fault for This Asset
            </button>
          </div>
        )}
      </Modal>

      {/* Edit Asset Modal */}
      <Modal
        isOpen={Boolean(editingAsset)}
        onClose={() => setEditingAsset(null)}
        title={`Update Asset • ${editingAsset?.asset_code || ''}`}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleUpdateAsset} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Asset Name</label>
              <input
                type="text"
                required
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Department</label>
              <select
                value={editForm.department}
                onChange={(e) => setEditForm({ ...editForm, department: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
              >
                {DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Condition</label>
              <select
                value={editForm.condition}
                onChange={(e) => setEditForm({ ...editForm, condition: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
              >
                {ASSET_CONDITIONS.map((c) => (
                  <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Operational Status</label>
              <select
                value={editForm.status}
                onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
              >
                {ASSET_STATUSES.map((s) => (
                  <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Location</label>
            <input
              type="text"
              required
              value={editForm.location}
              onChange={(e) => setEditForm({ ...editForm, location: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Notes</label>
            <textarea
              rows={2}
              value={editForm.notes}
              onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingAsset(null)}
              className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold disabled:opacity-50"
            >
              {submitting ? 'Updating...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Asset Details & Maintenance History Modal */}
      <Modal
        isOpen={Boolean(detailAsset) || loadingDetail}
        onClose={() => setDetailAsset(null)}
        title={detailAsset ? `${detailAsset.name} (${detailAsset.asset_code})` : 'Loading Asset...'}
        maxWidth="max-w-3xl"
      >
        {loadingDetail && !detailAsset ? (
          <div className="py-12 text-center text-xs text-slate-400">Loading maintenance records...</div>
        ) : detailAsset ? (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
              <div className="md:col-span-8 space-y-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <MaintenanceBadge value={detailAsset.condition} kind="condition" />
                  <MaintenanceBadge value={detailAsset.status} kind="status" />
                  <span className="px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 font-semibold">
                    {detailAsset.category}
                  </span>
                </div>
                <p className="text-slate-600 dark:text-slate-300">
                  <strong>Department:</strong> {detailAsset.department} • <strong>Location:</strong> {detailAsset.location}
                </p>
                {detailAsset.manufacturer && (
                  <p className="text-slate-500 dark:text-slate-400">
                    Manufacturer: {detailAsset.manufacturer} {detailAsset.serial_number ? `• S/N: ${detailAsset.serial_number}` : ''}
                  </p>
                )}
                {detailAsset.notes && (
                  <p className="text-slate-500 dark:text-slate-400 italic">{detailAsset.notes}</p>
                )}
                <div className="pt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const target = detailAsset;
                      setDetailAsset(null);
                      onReportForAsset(target);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Report Complaint
                  </button>
                  {canManage && (
                    <button
                      type="button"
                      onClick={() => openEditModal(detailAsset)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Edit Info / Condition
                    </button>
                  )}
                </div>
              </div>
              <div className="md:col-span-4 flex justify-center">
                <AssetQRCodeView
                  value={detailAsset.qr_token}
                  assetCode={detailAsset.asset_code}
                  assetName={detailAsset.name}
                  size={125}
                />
              </div>
            </div>

            {/* Schedule Preventive Maintenance (Admin / Tech) */}
            {canManage && (
              <form
                onSubmit={handleSchedulePM}
                className="p-4 rounded-2xl border border-indigo-100 dark:border-indigo-500/20 bg-indigo-50/40 dark:bg-indigo-950/20 space-y-3"
              >
                <h4 className="text-xs font-bold text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5">
                  <CalendarPlus className="w-4 h-4" />
                  Schedule Preventive Inspection
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                  <input
                    type="text"
                    required
                    value={pmForm.title}
                    onChange={(e) => setPmForm({ ...pmForm, title: e.target.value })}
                    placeholder="Task title (e.g., Filter cleaning)"
                    className="sm:col-span-2 px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                  />
                  <input
                    type="date"
                    required
                    value={pmForm.scheduled_date}
                    onChange={(e) => setPmForm({ ...pmForm, scheduled_date: e.target.value })}
                    className="px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                  />
                  <select
                    value={pmForm.assigned_to_id}
                    onChange={(e) => setPmForm({ ...pmForm, assigned_to_id: e.target.value })}
                    className="px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                  >
                    <option value="">Assign Tech (Optional)</option>
                    {technicians.map((t) => (
                      <option key={t.id} value={t.id}>{t.full_name}</option>
                    ))}
                  </select>
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
                >
                  Add Preventive Schedule
                </button>
              </form>
            )}

            {/* History & Linked Complaints */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Maintenance History ({detailAsset.history_logs?.length || 0})
                </h4>
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {detailAsset.history_logs?.length ? (
                    detailAsset.history_logs.map((log) => (
                      <div
                        key={log.id}
                        className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-800 dark:text-slate-100">{log.summary}</span>
                          <span className="text-[10px] text-slate-400 shrink-0">
                            {new Date(log.created_at).toLocaleDateString()}
                          </span>
                        </div>
                        {log.details && <p className="text-[11px] text-slate-500 dark:text-slate-400">{log.details}</p>}
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-slate-400 py-4">No maintenance logs yet.</p>
                  )}
                </div>
              </div>

              <div className="space-y-2.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Linked Complaints ({detailAsset.complaints?.length || 0})
                </h4>
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {detailAsset.complaints?.length ? (
                    detailAsset.complaints.map((c) => (
                      <div
                        key={c.id}
                        className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 text-xs space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">{c.ticket_code}</span>
                          <div className="flex items-center gap-1">
                            <MaintenanceBadge value={c.priority} kind="priority" />
                            <MaintenanceBadge value={c.status} kind="status" />
                          </div>
                        </div>
                        <p className="font-semibold text-slate-800 dark:text-slate-100">{c.title}</p>
                        {c.resolution_notes && (
                          <p className="text-[11px] text-emerald-600 dark:text-emerald-400 flex items-start gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                            <span>{c.resolution_notes}</span>
                          </p>
                        )}
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-slate-400 py-4">No complaints reported for this asset.</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </Modal>

      {/* QR Scanner Modal */}
      <QRScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onDetected={handleScanDetected}
      />
    </div>
  );
};

export default AssetsSection;
