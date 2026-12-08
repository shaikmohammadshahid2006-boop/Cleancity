import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, PlusCircle, MapPin } from 'lucide-react';
import CitizenLayout from './CitizenLayout';
import StatusBadge from '../../components/StatusBadge';
import api from '../../services/api';
import { COMPLAINT_STATUSES, formatDateTime, resolveMediaUrl } from '../../constants/domain';

export default function MyComplaintsPage() {
  const [complaints, setComplaints] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const params = statusFilter ? { status: statusFilter } : {};
        const { data } = await api.get('/complaints', { params });
        setComplaints(data.complaints || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [statusFilter]);

  return (
    <CitizenLayout title="My Complaints">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="">All Statuses</option>
            {COMPLAINT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <Link
            to="/citizen/submit"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-emerald-600 text-white hover:bg-emerald-700"
          >
            <PlusCircle className="w-4 h-4" />
            New Complaint
          </Link>
        </div>

        {loading ? (
          <div className="bg-white rounded-xl border border-slate-200 p-10 flex items-center justify-center gap-2 text-sm text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading complaints...
          </div>
        ) : error ? (
          <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 text-sm text-rose-700">
            {error}
          </div>
        ) : complaints.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
            No complaints match the selected filter.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {complaints.map((c) => (
              <Link
                key={c._id}
                to={`/citizen/complaints/${c._id}`}
                className="bg-white rounded-xl border border-slate-200 overflow-hidden hover:border-emerald-400 transition flex flex-col"
              >
                <div className="h-44 bg-slate-100 overflow-hidden">
                  <img
                    src={resolveMediaUrl(c.complaintImage)}
                    alt={c.category}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-mono font-semibold text-slate-500">
                        {c.complaintCode}
                      </span>
                      <StatusBadge status={c.status} />
                    </div>
                    <h3 className="text-base font-semibold text-slate-900">{c.category}</h3>
                    <p className="text-xs text-slate-600 line-clamp-2">{c.description}</p>
                  </div>
                  <div className="pt-3 border-t border-slate-100 text-xs text-slate-500 space-y-1">
                    <p className="flex items-center gap-1.5 truncate">
                      <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      {c.location?.address ||
                        `${c.location?.latitude?.toFixed(4)}, ${c.location?.longitude?.toFixed(4)}`}
                    </p>
                    <p>Submitted: {formatDateTime(c.createdAt)}</p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </CitizenLayout>
  );
}
