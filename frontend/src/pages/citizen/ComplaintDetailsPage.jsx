import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Loader2, Clock, UserCheck, MessageSquareLock } from 'lucide-react';
import CitizenLayout from './CitizenLayout';
import StatusBadge from '../../components/StatusBadge';
import LocationViewerMap from '../../components/LocationViewerMap';
import PrivateChatPanel from '../../components/PrivateChatPanel';
import api from '../../services/api';
import { formatDateTime, resolveMediaUrl } from '../../constants/domain';

export default function ComplaintDetailsPage() {
  const { id } = useParams();
  const [complaint, setComplaint] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const { data } = await api.get(`/complaints/${id}`);
        setComplaint(data.complaint);
        setLogs(data.activityLogs || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  return (
    <CitizenLayout title="Complaint Details">
      <div className="space-y-6">
        <Link
          to="/citizen/complaints"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" /> Back to My Complaints
        </Link>

        {loading ? (
          <div className="bg-white rounded-xl border border-slate-200 p-10 flex items-center justify-center gap-2 text-sm text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading complaint details...
          </div>
        ) : error ? (
          <div className="bg-rose-50 border border-rose-200 rounded-xl p-5 text-sm text-rose-700">
            {error}
          </div>
        ) : complaint ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 space-y-6">
              <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-mono font-semibold text-slate-500">
                      {complaint.complaintCode}
                    </span>
                    <h2 className="text-xl font-bold text-slate-900 mt-0.5">
                      {complaint.category}
                    </h2>
                  </div>
                  <StatusBadge status={complaint.status} />
                </div>

                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                  {complaint.description}
                </p>

                <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                  <img
                    src={resolveMediaUrl(complaint.complaintImage)}
                    alt="Reported sanitation issue"
                    className="w-full max-h-96 object-cover"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs text-slate-600">
                  <div className="bg-slate-50 rounded-lg p-3 border border-slate-200">
                    <span className="font-semibold text-slate-700 block">Submitted</span>
                    <span className="mt-0.5 block">{formatDateTime(complaint.createdAt)}</span>
                  </div>
                  <div className="bg-slate-50 rounded-lg p-3 border border-slate-200">
                    <span className="font-semibold text-slate-700 block">Assigned Field Worker</span>
                    <span className="mt-0.5 block">
                      {complaint.assignedWorkerId
                        ? `${complaint.assignedWorkerId.name} (${complaint.assignedWorkerId.phone})`
                        : 'Pending assignment'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
                <h3 className="text-sm font-semibold text-slate-900">Reported Location</h3>
                <LocationViewerMap
                  latitude={complaint.location?.latitude}
                  longitude={complaint.location?.longitude}
                  address={complaint.location?.address}
                  title={complaint.complaintCode}
                />
              </div>

              {complaint.completionImages?.length > 0 && (
                <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Completion Proof &amp; Notes
                  </h3>
                  {complaint.completionNotes && (
                    <p className="text-sm text-slate-700 bg-emerald-50/60 border border-emerald-200 rounded-lg p-3.5">
                      {complaint.completionNotes}
                    </p>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {complaint.completionImages.map((img, idx) => (
                      <div
                        key={`${img.url}-${idx}`}
                        className="rounded-lg overflow-hidden border border-slate-200"
                      >
                        <img
                          src={resolveMediaUrl(img.url)}
                          alt={`Proof ${img.label}`}
                          className="w-full h-44 object-cover"
                        />
                        <div className="px-3 py-1.5 bg-slate-50 text-[11px] font-semibold uppercase text-slate-600">
                          {img.label} photo
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="lg:col-span-5 space-y-6">
              {/* Private Chat */}
              {complaint.assignedWorkerId ? (
                <PrivateChatPanel
                  complaintId={complaint._id}
                  participantName={complaint.assignedWorkerId.name}
                />
              ) : (
                <div className="bg-white rounded-xl border border-slate-200 p-6 text-center space-y-2">
                  <MessageSquareLock className="w-7 h-7 text-slate-400 mx-auto" />
                  <p className="text-sm font-semibold text-slate-900">
                    Private Chat Unavailable Until Assigned
                  </p>
                  <p className="text-xs text-slate-500">
                    Once a field worker is assigned to this complaint, you can message them privately
                    right here.
                  </p>
                </div>
              )}

              {/* Activity Timeline */}
              <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
                <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-emerald-600" />
                  Progress Audit Log
                </h3>
                <div className="space-y-4">
                  {logs.map((log) => (
                    <div
                      key={log._id}
                      className="relative pl-5 border-l-2 border-emerald-200 space-y-1"
                    >
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 absolute -left-[6px] top-1" />
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-900">
                          {log.previousStatus ? `${log.previousStatus} → ` : ''}
                          {log.newStatus}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {formatDateTime(log.createdAt)}
                        </span>
                      </div>
                      {log.note && <p className="text-xs text-slate-600">{log.note}</p>}
                      {log.changedBy && (
                        <p className="text-[11px] text-slate-400 flex items-center gap-1">
                          <UserCheck className="w-3 h-3" /> {log.changedBy.name} ({log.changedBy.role})
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </CitizenLayout>
  );
}
