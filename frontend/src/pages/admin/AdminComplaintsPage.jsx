import { useEffect, useState, useCallback } from 'react';
import {
  Loader2,
  Search,
  UserPlus,
  CheckCircle2,
  Eye,
  X,
  AlertCircle,
  Clock,
} from 'lucide-react';
import AdminLayout from './AdminLayout';
import StatusBadge from '../../components/StatusBadge';
import LocationViewerMap from '../../components/LocationViewerMap';
import api from '../../services/api';
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_STATUSES,
  formatDateTime,
  resolveMediaUrl,
} from '../../constants/domain';

export default function AdminComplaintsPage() {
  const [complaints, setComplaints] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [filters, setFilters] = useState({
    status: '',
    category: '',
    startDate: '',
    endDate: '',
    area: '',
    delayedOnly: false,
  });

  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [selectedLogs, setSelectedLogs] = useState([]);
  const [assignModalComplaint, setAssignModalComplaint] = useState(null);
  const [assignWorkerId, setAssignWorkerId] = useState('');
  const [assignNote, setAssignNote] = useState('');
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState('');

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (filters.status) params.status = filters.status;
      if (filters.category) params.category = filters.category;
      if (filters.startDate) params.startDate = filters.startDate;
      if (filters.endDate) params.endDate = filters.endDate;
      if (filters.area.trim()) params.area = filters.area.trim();
      if (filters.delayedOnly) params.delayedOnly = 'true';

      const [complaintsRes, workersRes] = await Promise.all([
        api.get('/admin/complaints', { params }),
        api.get('/admin/workers'),
      ]);

      setComplaints(complaintsRes.data.complaints || []);
      setWorkers((workersRes.data.workers || []).filter((w) => w.isActive));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const openInspector = async (complaint) => {
    setSelectedComplaint(complaint);
    setSelectedLogs([]);
    try {
      const { data } = await api.get(`/activity/${complaint._id}`);
      setSelectedLogs(data.logs || []);
    } catch {
      setSelectedLogs([]);
    }
  };

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (!assignWorkerId) return;
    setActionBusy(true);
    setActionError('');
    try {
      await api.post(`/admin/complaints/${assignModalComplaint._id}/assign`, {
        workerId: assignWorkerId,
        note: assignNote,
      });
      setAssignModalComplaint(null);
      setAssignWorkerId('');
      setAssignNote('');
      await fetchData();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setActionBusy(false);
    }
  };

  const handleVerify = async (complaintId) => {
    setActionBusy(true);
    setActionError('');
    try {
      await api.patch(`/admin/complaints/${complaintId}/verify`, {
        note: 'Verified completion proof on monitoring dashboard.',
      });
      setSelectedComplaint(null);
      await fetchData();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setActionBusy(false);
    }
  };

  return (
    <AdminLayout title="All Complaint Statuses">
      <div className="space-y-5">
        {/* Filters */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Status</label>
            <select
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
            >
              <option value="">All Statuses</option>
              {COMPLAINT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Category</label>
            <select
              value={filters.category}
              onChange={(e) => setFilters({ ...filters, category: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
            >
              <option value="">All Categories</option>
              {COMPLAINT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">From Date</label>
            <input
              type="date"
              value={filters.startDate}
              onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">To Date</label>
            <input
              type="date"
              value={filters.endDate}
              onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              Area / Address
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                type="text"
                value={filters.area}
                onChange={(e) => setFilters({ ...filters, area: e.target.value })}
                placeholder="Filter by area..."
                className="w-full pl-8 pr-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 cursor-pointer text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={filters.delayedOnly}
              onChange={(e) => setFilters({ ...filters, delayedOnly: e.target.checked })}
              className="rounded text-emerald-600"
            />
            Delayed Tasks Only
          </label>
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
          {loading ? (
            <div className="p-10 flex items-center justify-center gap-2 text-sm text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading complaints...
            </div>
          ) : error ? (
            <div className="p-6 text-sm text-rose-700">{error}</div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3.5">Complaint ID</th>
                  <th className="px-4 py-3.5">Category</th>
                  <th className="px-4 py-3.5">Reporting Citizen</th>
                  <th className="px-4 py-3.5">Assigned Worker</th>
                  <th className="px-4 py-3.5">Submitted</th>
                  <th className="px-4 py-3.5">Current Status</th>
                  <th className="px-4 py-3.5">Last Updated</th>
                  <th className="px-4 py-3.5">Proof</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {complaints.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-10 text-center text-slate-500">
                      No complaints match the current filters.
                    </td>
                  </tr>
                ) : (
                  complaints.map((c) => (
                    <tr key={c._id} className="hover:bg-slate-50">
                      <td className="px-4 py-3.5 font-mono font-semibold text-slate-800">
                        {c.complaintCode}
                      </td>
                      <td className="px-4 py-3.5 font-medium text-slate-900">{c.category}</td>
                      <td className="px-4 py-3.5 text-slate-600">
                        {c.citizenId?.name || 'Citizen'}
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">
                        {c.assignedWorkerId ? (
                          c.assignedWorkerId.name
                        ) : (
                          <span className="text-amber-700 font-semibold">Unassigned</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-slate-500">{formatDateTime(c.createdAt)}</td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-1.5">
                          <StatusBadge status={c.status} />
                          {c.isDelayed && (
                            <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 font-semibold text-[10px]">
                              Delayed
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-slate-500">{formatDateTime(c.updatedAt)}</td>
                      <td className="px-4 py-3.5 text-slate-600">
                        {c.hasCompletionProof ? (
                          <span className="text-emerald-700 font-semibold">Uploaded</span>
                        ) : (
                          'None'
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openInspector(c)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" /> Inspect
                          </button>
                          {['Submitted', 'Pending Assignment', 'Assigned'].includes(c.status) && (
                            <button
                              type="button"
                              onClick={() => {
                                setAssignModalComplaint(c);
                                setAssignWorkerId(c.assignedWorkerId?._id || '');
                                setActionError('');
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
                            >
                              <UserPlus className="w-3.5 h-3.5" />
                              {c.assignedWorkerId ? 'Reassign' : 'Assign'}
                            </button>
                          )}
                          {c.status === 'Completed' && (
                            <button
                              type="button"
                              onClick={() => handleVerify(c._id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-slate-900 text-white hover:bg-slate-800 cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" /> Verify
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Assign Worker Modal */}
      {assignModalComplaint && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Assign Field Worker ({assignModalComplaint.complaintCode})
              </h3>
              <button
                type="button"
                onClick={() => setAssignModalComplaint(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {actionError && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" /> {actionError}
              </div>
            )}

            <form onSubmit={handleAssignSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Select Active Field Worker
                </label>
                <select
                  required
                  value={assignWorkerId}
                  onChange={(e) => setAssignWorkerId(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg bg-white"
                >
                  <option value="">-- Choose Field Worker --</option>
                  {workers.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} ({w.phone}) — Active: {w.assignedCount + w.inProgressCount}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Assignment Note (Optional)
                </label>
                <input
                  type="text"
                  value={assignNote}
                  onChange={(e) => setAssignNote(e.target.value)}
                  placeholder="Priority instructions for field worker..."
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAssignModalComplaint(null)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold border border-slate-200 text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionBusy}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
                >
                  {actionBusy ? 'Assigning...' : 'Confirm Assignment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Operational Inspector Modal (No Private Messages) */}
      {selectedComplaint && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-semibold text-slate-500">
                    {selectedComplaint.complaintCode}
                  </span>
                  <StatusBadge status={selectedComplaint.status} />
                </div>
                <h3 className="text-lg font-bold text-slate-900 mt-1">
                  {selectedComplaint.category}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedComplaint(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-slate-700">{selectedComplaint.description}</p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-xs font-semibold text-slate-600 mb-1.5">Submitted Photo</p>
                <img
                  src={resolveMediaUrl(selectedComplaint.complaintImage)}
                  alt="Complaint"
                  className="w-full h-52 object-cover rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-600 mb-1.5">Operational Location</p>
                <LocationViewerMap
                  latitude={selectedComplaint.location?.latitude}
                  longitude={selectedComplaint.location?.longitude}
                  address={selectedComplaint.location?.address}
                  heightClass="h-52"
                />
              </div>
            </div>

            {selectedComplaint.completionImages?.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-700">
                  Completion Proof &amp; Work Notes
                </p>
                {selectedComplaint.completionNotes && (
                  <p className="text-xs text-slate-700 bg-emerald-50 border border-emerald-200 rounded-lg p-3">
                    {selectedComplaint.completionNotes}
                  </p>
                )}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {selectedComplaint.completionImages.map((img, i) => (
                    <div key={i} className="rounded-lg overflow-hidden border border-slate-200">
                      <img
                        src={resolveMediaUrl(img.url)}
                        alt={img.label}
                        className="w-full h-32 object-cover"
                      />
                      <div className="px-2 py-1 bg-slate-50 text-[10px] font-semibold uppercase text-slate-600">
                        {img.label}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-emerald-600" />
                Status Change Timestamps
              </p>
              <div className="space-y-2 border-l-2 border-emerald-200 pl-3">
                {selectedLogs.map((log) => (
                  <div key={log._id} className="text-xs">
                    <span className="font-semibold text-slate-800">
                      {log.previousStatus ? `${log.previousStatus} → ` : ''}
                      {log.newStatus}
                    </span>{' '}
                    <span className="text-slate-400">({formatDateTime(log.createdAt)})</span>
                    {log.note && <p className="text-slate-600">{log.note}</p>}
                  </div>
                ))}
              </div>
            </div>

            {selectedComplaint.status === 'Completed' && (
              <div className="flex justify-end pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => handleVerify(selectedComplaint._id)}
                  disabled={actionBusy}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Verify Completion Proof
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
