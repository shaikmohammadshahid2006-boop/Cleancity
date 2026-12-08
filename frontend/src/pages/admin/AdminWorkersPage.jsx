import { useEffect, useState, useCallback } from 'react';
import { Loader2, Users } from 'lucide-react';
import AdminLayout from './AdminLayout';
import api from '../../services/api';
import { formatDateTime } from '../../constants/domain';

export default function AdminWorkersPage() {
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadWorkers = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/workers');
      setWorkers(data.workers || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWorkers();
  }, [loadWorkers]);

  const handleToggleStatus = async (worker) => {
    try {
      await api.patch(`/admin/workers/${worker.id}/status`, { isActive: !worker.isActive });
      await loadWorkers();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <AdminLayout title="Field Worker Activity">
      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        {loading ? (
          <div className="p-10 flex items-center justify-center gap-2 text-sm text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading field worker activity...
          </div>
        ) : error ? (
          <div className="p-6 text-sm text-rose-700">{error}</div>
        ) : workers.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Users className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="text-sm font-semibold text-slate-900">No Registered Field Workers</p>
            <p className="text-xs text-slate-500">
              Field workers appear here once they register using the shared worker access password.
            </p>
          </div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3.5">Worker Name</th>
                <th className="px-4 py-3.5">Contact</th>
                <th className="px-4 py-3.5">Assigned</th>
                <th className="px-4 py-3.5">In Progress</th>
                <th className="px-4 py-3.5">Completed</th>
                <th className="px-4 py-3.5">Delayed</th>
                <th className="px-4 py-3.5">Last Activity</th>
                <th className="px-4 py-3.5">Account</th>
                <th className="px-4 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {workers.map((w) => (
                <tr key={w.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3.5 font-semibold text-slate-900">{w.name}</td>
                  <td className="px-4 py-3.5 text-slate-600">
                    <div>{w.email}</div>
                    <div className="text-slate-400">{w.phone}</div>
                  </td>
                  <td className="px-4 py-3.5 font-semibold text-sky-700">{w.assignedCount}</td>
                  <td className="px-4 py-3.5 font-semibold text-indigo-700">
                    {w.inProgressCount}
                  </td>
                  <td className="px-4 py-3.5 font-semibold text-emerald-700">
                    {w.completedCount}
                  </td>
                  <td className="px-4 py-3.5 font-semibold text-rose-700">{w.delayedCount}</td>
                  <td className="px-4 py-3.5 text-slate-500">
                    {formatDateTime(w.lastActivityAt)}
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`px-2 py-0.5 rounded-full font-semibold ${
                        w.isActive
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {w.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(w)}
                      className="px-2.5 py-1 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                      {w.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </AdminLayout>
  );
}
