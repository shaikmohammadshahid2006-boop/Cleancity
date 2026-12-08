import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, Navigation } from 'lucide-react';
import WorkerLayout from './WorkerLayout';
import LocationViewerMap from '../../components/LocationViewerMap';
import StatusBadge from '../../components/StatusBadge';
import api from '../../services/api';
import { getGoogleMapsDirectionsUrl } from '../../constants/domain';

export default function WorkerMapPage() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const { data } = await api.get('/workers/tasks', { params: { scope: 'active' } });
        setTasks(data.tasks || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const markers = tasks
    .filter((t) => Number.isFinite(t.location?.latitude) && Number.isFinite(t.location?.longitude))
    .map((t) => ({
      id: t._id,
      title: `${t.complaintCode} (${t.status})`,
      category: t.category,
      address: t.location.address,
      latitude: t.location.latitude,
      longitude: t.location.longitude,
    }));

  return (
    <WorkerLayout title="Interactive Location Map">
      {loading ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 flex items-center justify-center gap-2 text-sm text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading task locations...
        </div>
      ) : error ? (
        <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 text-sm text-rose-700">
          {error}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <LocationViewerMap markers={markers} heightClass="h-[440px]" />
          </div>

          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 text-sm font-semibold text-slate-900">
              Active Assigned Locations ({tasks.length})
            </div>
            {tasks.length === 0 ? (
              <p className="p-6 text-sm text-slate-500 text-center">No active assigned tasks.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {tasks.map((t) => (
                  <div
                    key={t._id}
                    className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-semibold text-slate-500">
                          {t.complaintCode}
                        </span>
                        <StatusBadge status={t.status} />
                      </div>
                      <p className="text-sm font-semibold text-slate-900 mt-1">{t.category}</p>
                      <p className="text-xs text-slate-500">
                        {t.location?.address ||
                          `${t.location?.latitude?.toFixed(5)}, ${t.location?.longitude?.toFixed(5)}`}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Link
                        to={`/worker/tasks/${t._id}`}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 text-slate-700 hover:bg-slate-50"
                      >
                        Task Details
                      </Link>
                      <a
                        href={getGoogleMapsDirectionsUrl(
                          t.location?.latitude,
                          t.location?.longitude
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700"
                      >
                        <Navigation className="w-3.5 h-3.5" />
                        Navigate
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </WorkerLayout>
  );
}
