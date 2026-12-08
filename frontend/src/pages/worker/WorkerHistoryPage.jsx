import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, CheckCircle2 } from 'lucide-react';
import WorkerLayout from './WorkerLayout';
import StatusBadge from '../../components/StatusBadge';
import api from '../../services/api';
import { formatDateTime } from '../../constants/domain';

export default function WorkerHistoryPage() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const { data } = await api.get('/workers/tasks', { params: { scope: 'history' } });
        setTasks(data.tasks || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  return (
    <WorkerLayout title="Completed Work History">
      {loading ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 flex items-center justify-center gap-2 text-sm text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading work history...
        </div>
      ) : error ? (
        <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 text-sm text-rose-700">
          {error}
        </div>
      ) : tasks.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center space-y-2">
          <CheckCircle2 className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-sm font-semibold text-slate-900">No Completed Tasks Yet</p>
          <p className="text-xs text-slate-500">
            Completed and verified tasks will appear here once submitted.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Complaint</th>
                <th className="px-5 py-3.5">Category</th>
                <th className="px-5 py-3.5">Location</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Completed</th>
                <th className="px-5 py-3.5">Proofs</th>
                <th className="px-5 py-3.5" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tasks.map((t) => (
                <tr key={t._id} className="hover:bg-slate-50">
                  <td className="px-5 py-3.5 font-mono text-xs font-semibold text-slate-700">
                    {t.complaintCode}
                  </td>
                  <td className="px-5 py-3.5 font-medium text-slate-900">{t.category}</td>
                  <td className="px-5 py-3.5 text-xs text-slate-600 max-w-xs truncate">
                    {t.location?.address ||
                      `${t.location?.latitude?.toFixed(4)}, ${t.location?.longitude?.toFixed(4)}`}
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={t.status} />
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-500">
                    {formatDateTime(t.completedAt || t.updatedAt)}
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-600">
                    {t.completionImages?.length || 0} photo(s)
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <Link
                      to={`/worker/tasks/${t._id}`}
                      className="text-xs font-semibold text-emerald-700 hover:underline"
                    >
                      View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </WorkerLayout>
  );
}
