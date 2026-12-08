import { useEffect, useState } from 'react';
import { Loader2, AlertTriangle, CheckCircle2 } from 'lucide-react';
import AdminLayout from './AdminLayout';
import StatusBadge from '../../components/StatusBadge';
import api from '../../services/api';
import { formatDateTime } from '../../constants/domain';

export default function AdminWorkProgressPage() {
  const [complaints, setComplaints] = useState([]);
  const [tab, setTab] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const { data } = await api.get('/admin/complaints');
        setComplaints(data.complaints || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const filtered = complaints.filter((c) => {
    if (tab === 'pending') return ['Submitted', 'Pending Assignment'].includes(c.status);
    if (tab === 'active') return ['Assigned', 'In Progress'].includes(c.status);
    if (tab === 'delayed') return c.isDelayed;
    if (tab === 'completed') return ['Completed', 'Verified'].includes(c.status);
    return true;
  });

  return (
    <AdminLayout title="Work Progress Monitoring">
      <div className="space-y-5">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'all', label: `All (${complaints.length})` },
            {
              id: 'pending',
              label: `Unassigned / Pending (${
                complaints.filter((c) => ['Submitted', 'Pending Assignment'].includes(c.status))
                  .length
              })`,
            },
            {
              id: 'active',
              label: `Assigned & In Progress (${
                complaints.filter((c) => ['Assigned', 'In Progress'].includes(c.status)).length
              })`,
            },
            {
              id: 'delayed',
              label: `Delayed (${complaints.filter((c) => c.isDelayed).length})`,
            },
            {
              id: 'completed',
              label: `Completed / Verified (${
                complaints.filter((c) => ['Completed', 'Verified'].includes(c.status)).length
              })`,
            },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                tab === item.id
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
          {loading ? (
            <div className="p-10 flex items-center justify-center gap-2 text-sm text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading work progress...
            </div>
          ) : error ? (
            <div className="p-6 text-sm text-rose-700">{error}</div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3.5">Complaint</th>
                  <th className="px-4 py-3.5">Worker</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Assigned At</th>
                  <th className="px-4 py-3.5">Last Update</th>
                  <th className="px-4 py-3.5">Completed At</th>
                  <th className="px-4 py-3.5">Completion Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                      No tasks in this category.
                    </td>
                  </tr>
                ) : (
                  filtered.map((c) => (
                    <tr key={c._id} className="hover:bg-slate-50">
                      <td className="px-4 py-3.5">
                        <span className="font-mono font-semibold text-slate-800 block">
                          {c.complaintCode}
                        </span>
                        <span className="text-slate-600">{c.category}</span>
                      </td>
                      <td className="px-4 py-3.5 text-slate-700">
                        {c.assignedWorkerId ? c.assignedWorkerId.name : '—'}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-1.5">
                          <StatusBadge status={c.status} />
                          {c.isDelayed && (
                            <span className="inline-flex items-center gap-1 text-rose-700 font-semibold">
                              <AlertTriangle className="w-3.5 h-3.5" /> Delayed
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-slate-500">{formatDateTime(c.assignedAt)}</td>
                      <td className="px-4 py-3.5 text-slate-500">{formatDateTime(c.updatedAt)}</td>
                      <td className="px-4 py-3.5 text-slate-500">
                        {formatDateTime(c.completedAt)}
                      </td>
                      <td className="px-4 py-3.5 text-slate-600 max-w-xs truncate">
                        {c.completionNotes ||
                          (c.hasCompletionProof ? (
                            <span className="inline-flex items-center gap-1 text-emerald-700">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Proof attached
                            </span>
                          ) : (
                            '—'
                          ))}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
