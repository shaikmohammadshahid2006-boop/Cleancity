import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  Clock,
  UserCheck,
  Wrench,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  ArrowRight,
  ShieldAlert,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import AdminLayout from './AdminLayout';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import api from '../../services/api';
import { formatDateTime } from '../../constants/domain';

const PIE_COLORS = ['#64748b', '#f59e0b', '#0ea5e9', '#6366f1', '#10b981', '#15803d'];

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const res = await api.get('/admin/dashboard');
        setData(res.data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) {
    return (
      <AdminLayout title="Monitoring Dashboard">
        <div className="bg-white rounded-xl border border-slate-200 p-10 flex items-center justify-center gap-2 text-sm text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading monitoring metrics...
        </div>
      </AdminLayout>
    );
  }

  if (error) {
    return (
      <AdminLayout title="Monitoring Dashboard">
        <div className="bg-rose-50 border border-rose-200 rounded-xl p-5 text-sm text-rose-700">
          {error}
        </div>
      </AdminLayout>
    );
  }

  const stats = data?.stats || {};
  const statusDistribution = data?.statusDistribution || [];
  const categoryStats = data?.categoryStats || [];
  const recentComplaints = data?.recentComplaints || [];
  const recentActivity = data?.recentActivity || [];

  return (
    <AdminLayout title="Sanitation Monitoring Dashboard">
      <div className="space-y-6">
        <div className="bg-slate-900 text-white rounded-xl p-4 px-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs">
            <ShieldAlert className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              Operational Monitoring Mode: Private citizen-worker chat messages are strictly hidden
              to preserve user privacy.
            </span>
          </div>
          <span className="text-xs text-slate-300">
            Delayed threshold: {data?.delayedThresholdHours || 48}h without update
          </span>
        </div>

        {/* 6 Required Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          <StatCard label="Total Reports" value={stats.totalReports || 0} icon={FileText} accent="slate" />
          <StatCard label="Pending Work" value={stats.pendingWork || 0} icon={Clock} accent="amber" />
          <StatCard label="Assigned Work" value={stats.assignedWork || 0} icon={UserCheck} accent="sky" />
          <StatCard label="Work in Progress" value={stats.workInProgress || 0} icon={Wrench} accent="indigo" />
          <StatCard label="Completed Work" value={stats.completedWork || 0} icon={CheckCircle2} accent="emerald" />
          <StatCard label="Delayed Work" value={stats.delayedWork || 0} icon={AlertTriangle} accent="rose" />
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-6">
            <h2 className="text-sm font-semibold text-slate-900 mb-4">
              Complaint Status Distribution
            </h2>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusDistribution}
                    dataKey="count"
                    nameKey="status"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={88}
                    paddingAngle={2}
                  >
                    {statusDistribution.map((entry, idx) => (
                      <Cell key={entry.status} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-2 gap-2 mt-2">
              {statusDistribution.map((item, idx) => (
                <div key={item.status} className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 text-slate-600 truncate">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                    />
                    {item.status}
                  </span>
                  <span className="font-semibold text-slate-900">{item.count}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-6">
            <h2 className="text-sm font-semibold text-slate-900 mb-4">
              Category-wise Complaint Statistics
            </h2>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={categoryStats}
                  layout="vertical"
                  margin={{ top: 5, right: 20, left: 20, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                  <YAxis
                    type="category"
                    dataKey="category"
                    width={160}
                    tick={{ fontSize: 11 }}
                  />
                  <Tooltip />
                  <Bar dataKey="count" fill="#059669" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Work Progress Table + Recent Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">Work Progress Overview</h2>
              <Link
                to="/admin/complaints"
                className="text-xs font-semibold text-emerald-700 hover:underline inline-flex items-center gap-1"
              >
                Manage &amp; Filter All <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
                  <tr>
                    <th className="px-4 py-3">ID</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Worker</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Proof</th>
                    <th className="px-4 py-3">Updated</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentComplaints.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                        No complaints recorded in the database yet.
                      </td>
                    </tr>
                  ) : (
                    recentComplaints.map((c) => (
                      <tr key={c._id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-mono font-semibold text-slate-700">
                          {c.complaintCode}
                        </td>
                        <td className="px-4 py-3 text-slate-800 font-medium">{c.category}</td>
                        <td className="px-4 py-3 text-slate-600">
                          {c.assignedWorkerId ? c.assignedWorkerId.name : 'Unassigned'}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            <StatusBadge status={c.status} />
                            {c.isDelayed && (
                              <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 font-semibold text-[10px]">
                                Delayed
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          {c.hasCompletionProof ? 'Available' : 'Pending'}
                        </td>
                        <td className="px-4 py-3 text-slate-500">{formatDateTime(c.updatedAt)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900">Recent Complaint Activity</h2>
            {recentActivity.length === 0 ? (
              <p className="text-xs text-slate-500">No status changes recorded yet.</p>
            ) : (
              <div className="space-y-3.5 max-h-96 overflow-y-auto pr-1">
                {recentActivity.map((log) => (
                  <div key={log._id} className="border-l-2 border-emerald-200 pl-3 space-y-0.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono font-semibold text-slate-800">
                        {log.complaintId?.complaintCode || 'Complaint'}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {formatDateTime(log.createdAt)}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-slate-700">
                      {log.previousStatus ? `${log.previousStatus} → ` : ''}
                      {log.newStatus}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      By {log.changedBy?.name || 'System'} ({log.changedBy?.role || 'system'})
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
