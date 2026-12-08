import { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Loader2,
  Play,
  CheckCircle2,
  UploadCloud,
  AlertCircle,
  Clock,
} from 'lucide-react';
import WorkerLayout from './WorkerLayout';
import StatusBadge from '../../components/StatusBadge';
import LocationViewerMap from '../../components/LocationViewerMap';
import PrivateChatPanel from '../../components/PrivateChatPanel';
import api from '../../services/api';
import { formatDateTime, resolveMediaUrl } from '../../constants/domain';

export default function WorkerTaskDetailsPage() {
  const { id } = useParams();
  const [task, setTask] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [beforeFile, setBeforeFile] = useState(null);
  const [afterFile, setAfterFile] = useState(null);
  const [completionNotes, setCompletionNotes] = useState('');
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadTask = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/complaints/${id}`);
      setTask(data.complaint);
      setLogs(data.activityLogs || []);
      setCompletionNotes(data.complaint.completionNotes || '');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadTask();
  }, [loadTask]);

  const handleStartWork = async () => {
    setActionError('');
    setActionSuccess('');
    setSubmitting(true);
    try {
      await api.patch(`/complaints/${id}/status`, {
        status: 'In Progress',
        note: 'Field worker arrived on site and started sanitation work.',
      });
      setActionSuccess('Task marked as In Progress.');
      await loadTask();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCompleteWork = async (e) => {
    e.preventDefault();
    setActionError('');
    setActionSuccess('');

    if (!beforeFile && !afterFile && (!task?.completionImages || task.completionImages.length === 0)) {
      setActionError('Please upload before and/or after completion proof photographs.');
      return;
    }

    const formData = new FormData();
    formData.append('status', 'Completed');
    formData.append('completionNotes', completionNotes);
    formData.append('note', 'Sanitation work completed with photographic proof.');
    if (beforeFile) formData.append('beforeImages', beforeFile);
    if (afterFile) formData.append('afterImages', afterFile);

    setSubmitting(true);
    try {
      await api.patch(`/complaints/${id}/status`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setBeforeFile(null);
      setAfterFile(null);
      setActionSuccess('Task marked as Completed and proof uploaded.');
      await loadTask();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <WorkerLayout title="Task Details & Execution">
      <div className="space-y-6">
        <Link
          to="/worker/tasks"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Assigned Tasks
        </Link>

        {loading ? (
          <div className="bg-white rounded-xl border border-slate-200 p-10 flex items-center justify-center gap-2 text-sm text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading task details...
          </div>
        ) : error ? (
          <div className="bg-rose-50 border border-rose-200 rounded-xl p-5 text-sm text-rose-700">
            {error}
          </div>
        ) : task ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 space-y-6">
              {/* Complaint Info */}
              <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-mono font-semibold text-slate-500">
                      {task.complaintCode}
                    </span>
                    <h2 className="text-xl font-bold text-slate-900 mt-0.5">{task.category}</h2>
                  </div>
                  <StatusBadge status={task.status} />
                </div>

                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                  {task.description}
                </p>

                <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                  <img
                    src={resolveMediaUrl(task.complaintImage)}
                    alt="Reported waste issue"
                    className="w-full max-h-96 object-cover"
                  />
                </div>

                {task.citizenId && (
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs text-slate-700">
                    <span className="font-semibold text-slate-900">Reporting Citizen:</span>{' '}
                    {task.citizenId.name} ({task.citizenId.phone})
                  </div>
                )}
              </div>

              {/* Map & Google Maps Navigate */}
              <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
                <h3 className="text-sm font-semibold text-slate-900">
                  Exact Complaint Location &amp; Navigation
                </h3>
                <LocationViewerMap
                  latitude={task.location?.latitude}
                  longitude={task.location?.longitude}
                  address={task.location?.address}
                  title={task.complaintCode}
                  showNavigateButton
                />
              </div>

              {/* Task Workflow Controls */}
              <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
                <h3 className="text-base font-semibold text-slate-900">Task Progress Update</h3>

                {actionError && (
                  <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{actionError}</span>
                  </div>
                )}
                {actionSuccess && (
                  <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{actionSuccess}</span>
                  </div>
                )}

                {task.status === 'Assigned' && (
                  <button
                    type="button"
                    onClick={handleStartWork}
                    disabled={submitting}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60 transition cursor-pointer"
                  >
                    <Play className="w-4 h-4" />
                    {submitting ? 'Updating...' : 'Start Work (Mark In Progress)'}
                  </button>
                )}

                {task.status === 'In Progress' && (
                  <form onSubmit={handleCompleteWork} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                          Before Work Photo
                        </label>
                        <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 rounded-xl p-4 cursor-pointer hover:border-emerald-500">
                          <UploadCloud className="w-5 h-5 text-slate-400 mb-1" />
                          <span className="text-xs text-slate-600 text-center">
                            {beforeFile ? beforeFile.name : 'Select Before Photo'}
                          </span>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={(e) => setBeforeFile(e.target.files?.[0] || null)}
                            className="hidden"
                          />
                        </label>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                          After Work Photo
                        </label>
                        <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 rounded-xl p-4 cursor-pointer hover:border-emerald-500">
                          <UploadCloud className="w-5 h-5 text-slate-400 mb-1" />
                          <span className="text-xs text-slate-600 text-center">
                            {afterFile ? afterFile.name : 'Select After Photo'}
                          </span>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={(e) => setAfterFile(e.target.files?.[0] || null)}
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Work Completion Notes
                      </label>
                      <textarea
                        required
                        rows={3}
                        value={completionNotes}
                        onChange={(e) => setCompletionNotes(e.target.value)}
                        placeholder="Describe cleanup actions taken, waste cleared, and site condition..."
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60 transition cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {submitting ? 'Uploading Proof...' : 'Upload Proof & Mark Completed'}
                    </button>
                  </form>
                )}

                {['Completed', 'Verified'].includes(task.status) && (
                  <div className="space-y-4">
                    <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                      This task is marked <strong>{task.status}</strong>.
                      {task.completedAt && ` Completed on ${formatDateTime(task.completedAt)}.`}
                    </div>
                    {task.completionNotes && (
                      <p className="text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-3.5">
                        {task.completionNotes}
                      </p>
                    )}
                    {task.completionImages?.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {task.completionImages.map((img, idx) => (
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
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-5 space-y-6">
              <PrivateChatPanel
                complaintId={task._id}
                participantName={task.citizenId?.name || 'Citizen'}
              />

              <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
                <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-emerald-600" />
                  Task Audit Log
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
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </WorkerLayout>
  );
}
