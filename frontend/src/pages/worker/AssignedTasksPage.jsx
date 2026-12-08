import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, MapPin, Navigation } from 'lucide-react';
import WorkerLayout from './WorkerLayout';
import StatusBadge from '../../components/StatusBadge';
import api from '../../services/api';
import { formatDateTime, getGoogleMapsDirectionsUrl, resolveMediaUrl } from '../../constants/domain';

export default function AssignedTasksPage() {
  const [tasks, setTasks] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const params = statusFilter ? { status: statusFilter } : { scope: 'active' };
        const { data } = await api.get('/workers/tasks', { params });
        setTasks(data.tasks || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [statusFilter]);

  return (
    <WorkerLayout title="Assigned Tasks">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="">Active Tasks (Assigned &amp; In Progress)</option>
            <option value="Assigned">Assigned</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
            <option value="Verified">Verified</option>
          </select>
        </div>

        {loading ? (
          <div className="bg-white rounded-xl border border-slate-200 p-10 flex items-center justify-center gap-2 text-sm text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading assigned tasks...
          </div>
        ) : error ? (
          <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 text-sm text-rose-700">
            {error}
          </div>
        ) : tasks.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
            No tasks found for the selected filter.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {tasks.map((task) => (
              <div
                key={task._id}
                className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col"
              >
                <div className="h-44 bg-slate-100 overflow-hidden">
                  <img
                    src={resolveMediaUrl(task.complaintImage)}
                    alt={task.category}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-mono font-semibold text-slate-500">
                        {task.complaintCode}
                      </span>
                      <StatusBadge status={task.status} />
                    </div>
                    <h3 className="text-base font-semibold text-slate-900">{task.category}</h3>
                    <p className="text-xs text-slate-600 line-clamp-2">{task.description}</p>
                    <p className="text-xs text-slate-500 flex items-center gap-1 pt-1">
                      <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span className="truncate">
                        {task.location?.address ||
                          `${task.location?.latitude?.toFixed(5)}, ${task.location?.longitude?.toFixed(5)}`}
                      </span>
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Assigned: {formatDateTime(task.assignedAt || task.createdAt)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
                    <Link
                      to={`/worker/tasks/${task._id}`}
                      className="flex-1 text-center px-3.5 py-2 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 transition"
                    >
                      Open Task &amp; Update
                    </Link>
                    {task.location && (
                      <a
                        href={getGoogleMapsDirectionsUrl(
                          task.location.latitude,
                          task.location.longitude
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition"
                      >
                        <Navigation className="w-3.5 h-3.5" />
                        Navigate
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </WorkerLayout>
  );
}
