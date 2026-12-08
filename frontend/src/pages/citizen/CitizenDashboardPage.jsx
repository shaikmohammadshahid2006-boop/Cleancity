import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  Clock,
  Wrench,
  CheckCircle2,
  PlusCircle,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import CitizenLayout from './CitizenLayout';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { formatDateTime } from '../../constants/domain';

export default function CitizenDashboardPage() {
  const { user } = useAuth();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const { data } = await api.get('/complaints');
        setComplaints(data.complaints || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const total = complaints.length;
  const pending = complaints.filter((c) => ['Submitted', 'Pending Assignment'].includes(c.status)).length;
  const active = complaints.filter((c) => ['Assigned', 'In Progress'].includes(c.status)).length;
  const resolved = complaints.filter((c) => ['Completed', 'Verified'].includes(c.status)).length;

  return (
    <CitizenLayout title="Citizen Dashboard">
      <div className="space-y-6">
        <div className="bg-white rounded-xl border border-slate-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Welcome back, {user?.name}</h2>
            <p className="text-sm text-slate-600 mt-1">
              Track your submitted sanitation complaints and communicate privately with assigned
              field workers.
            </p>
          </div>
          <Link
            to="/citizen/submit"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition shrink-0"
          >
            <PlusCircle className="w-4 h-4" />
            Submit New Complaint
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="My Reports" value={total} icon={FileText} accent="slate" />
          <StatCard label="Pending Assignment" value={pending} icon={Clock} accent="amber" />
          <StatCard label="Active Work" value={active} icon={Wrench} accent="indigo" />
          <StatCard label="Completed / Verified" value={resolved} icon={CheckCircle2} accent="emerald" />
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">Recent Complaints</h3>
            <Link
              to="/citizen/complaints"
              className="text-xs font-semibold text-emerald-700 hover:underline inline-flex items-center gap-1"
            >
              View all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="p-8 flex items-center justify-center gap-2 text-sm text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading your complaints...
            </div>
          ) : error ? (
            <div className="p-6 text-sm text-rose-700">{error}</div>
          ) : complaints.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <p className="text-sm text-slate-600">You have not submitted any complaints yet.</p>
              <Link
                to="/citizen/submit"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-600 text-white"
              >
                Report Your First Issue
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {complaints.slice(0, 5).map((item) => (
                <Link
                  key={item._id}
                  to={`/citizen/complaints/${item._id}`}
                  className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50 transition block"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2.5">
                      <span className="text-xs font-mono font-semibold text-slate-500">
                        {item.complaintCode}
                      </span>
                      <StatusBadge status={item.status} />
                    </div>
                    <p className="text-sm font-semibold text-slate-900">{item.category}</p>
                    <p className="text-xs text-slate-500 truncate">
                      {item.location?.address || item.description}
                    </p>
                  </div>
                  <div className="text-xs text-slate-500 shrink-0 text-left sm:text-right">
                    <p>{formatDateTime(item.createdAt)}</p>
                    {item.assignedWorkerId && (
                      <p className="text-emerald-700 font-medium mt-0.5">
                        Worker: {item.assignedWorkerId.name}
                      </p>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </CitizenLayout>
  );
}
