import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ClipboardList,
  Clock,
  Wrench,
  CheckCircle2,
  ArrowRight,
  Loader2,
  MapPin,
} from 'lucide-react';
import WorkerLayout from './WorkerLayout';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { formatDateTime } from '../../constants/domain';

export default function WorkerDashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    totalAssigned: 0,
    pendingStart: 0,
    inProgress: 0,
    completed: 0,
  });
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const { data } = await api.get('/workers/dashboard');
        setStats(data.stats || {});
        setTasks(data.recentTasks || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  return (
    <WorkerLayout title="Field Worker Dashboard">
      <div className="space-y-6">
        <div className="bg-white rounded-xl border border-slate-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Field Crew: {user?.name}</h2>
            <p className="text-sm text-slate-600 mt-1">
              View tasks assigned to you, navigate to complaint locations, and submit completion
              proof.
            </p>
          </div>
          <Link
            to="/worker/map"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition shrink-0"
          >
            <MapPin className="w-4 h-4" />
            Open Task Map
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Total Assigned" value={stats.totalAssigned} icon={ClipboardList} accent="slate" />
          <StatCard label="Awaiting Start" value={stats.pendingStart} icon={Clock} accent="sky" />
          <StatCard label="In Progress" value={stats.inProgress} icon={Wrench} accent="indigo" />
          <StatCard label="Completed" value={stats.completed} icon={CheckCircle2} accent="emerald" />
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">Assigned Tasks</h3>
            <Link
              to="/worker/tasks"
              className="text-xs font-semibold text-emerald-700 hover:underline inline-flex items-center gap-1"
            >
              View all tasks <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="p-8 flex items-center justify-center gap-2 text-sm text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading assigned tasks...
            </div>
          ) : error ? (
            <div className="p-6 text-sm text-rose-700">{error}</div>
          ) : tasks.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No tasks are currently assigned to you.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {tasks.map((task) => (
                <Link
                  key={task._id}
                  to={`/worker/tasks/${task._id}`}
                  className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50 transition block"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2.5">
                      <span className="text-xs font-mono font-semibold text-slate-500">
                        {task.complaintCode}
                      </span>
                      <StatusBadge status={task.status} />
                    </div>
                    <p className="text-sm font-semibold text-slate-900">{task.category}</p>
                    <p className="text-xs text-slate-500 truncate">
                      {task.location?.address || task.description}
                    </p>
                  </div>
                  <div className="text-xs text-slate-500 shrink-0 text-left sm:text-right">
                    <p>Updated: {formatDateTime(task.updatedAt)}</p>
                    {task.citizenId && <p className="mt-0.5">Citizen: {task.citizenId.name}</p>}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </WorkerLayout>
  );
}
