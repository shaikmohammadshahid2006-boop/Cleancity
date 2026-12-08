import { Link } from 'react-router-dom';
import PublicLayout from '../../components/PublicLayout';

const STEPS = [
  {
    step: '01',
    title: 'Citizen Reports Issue',
    desc: 'Register or log in, choose a sanitation category, attach a photo, and capture GPS or map coordinates.',
  },
  {
    step: '02',
    title: 'Queued as Pending Assignment',
    desc: 'The complaint is saved in MongoDB with status Pending Assignment and logged in the audit trail.',
  },
  {
    step: '03',
    title: 'Task Assigned to Field Worker',
    desc: 'An administrator assigns an active field worker, triggering instant notifications to both worker and citizen.',
  },
  {
    step: '04',
    title: 'On-Site Navigation & Private Chat',
    desc: 'The assigned worker views the exact map pin, launches Google Maps directions, and chats privately with the citizen if clarification is needed.',
  },
  {
    step: '05',
    title: 'Work Execution & Proof Upload',
    desc: 'The worker marks the task In Progress, resolves the issue, uploads before-and-after photos with notes, and marks it Completed.',
  },
  {
    step: '06',
    title: 'Monitoring & Final Verification',
    desc: 'The monitoring dashboard tracks timestamps, completion proof availability, and verifies completed tasks.',
  },
];

export default function HowItWorksPage() {
  return (
    <PublicLayout>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-10">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">How Clean City Works</h1>
          <p className="mt-3 text-base text-slate-600">
            A transparent, accountable workflow from citizen report to verified resolution.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {STEPS.map((item) => (
            <div key={item.step} className="bg-white rounded-xl border border-slate-200 p-6">
              <span className="inline-block text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md">
                STEP {item.step}
              </span>
              <h2 className="mt-3 text-lg font-semibold text-slate-900">{item.title}</h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>

        <div className="bg-slate-900 text-white rounded-2xl p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold">Ready to report an issue in your neighborhood?</h3>
            <p className="text-sm text-slate-300 mt-1">
              Create your citizen account in under a minute.
            </p>
          </div>
          <Link
            to="/register"
            className="px-5 py-2.5 rounded-lg text-sm font-semibold bg-emerald-600 text-white hover:bg-emerald-500 transition shrink-0"
          >
            Create Account
          </Link>
        </div>
      </div>
    </PublicLayout>
  );
}
