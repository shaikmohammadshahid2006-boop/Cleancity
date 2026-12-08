import { Link } from 'react-router-dom';
import {
  MapPin,
  ShieldCheck,
  MessageSquareLock,
  Camera,
  CheckCircle2,
  ArrowRight,
  Truck,
  BarChart3,
} from 'lucide-react';
import PublicLayout from '../../components/PublicLayout';
import { COMPLAINT_CATEGORIES } from '../../constants/domain';

export default function LandingPage() {
  return (
    <PublicLayout>
      {/* Hero */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" />
              Municipal Sanitation &amp; Waste Operations Platform
            </div>
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-tight">
              Report urban waste issues with exact location and verified field resolution.
            </h1>
            <p className="text-base sm:text-lg text-slate-600 max-w-2xl leading-relaxed">
              Clean City connects citizens, municipal field workers, and sanitation monitors in one
              privacy-enforced workflow—combining GPS map pinning, real-time private coordination,
              and before-and-after completion verification.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg text-sm font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition"
              >
                Report a Sanitation Issue
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/how-it-works"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg text-sm font-semibold border border-slate-300 text-slate-700 hover:bg-slate-50 transition"
              >
                See How It Works
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 space-y-4">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
                Three Strictly Separated Portals
              </h2>
              <div className="space-y-3">
                <Link
                  to="/login"
                  className="block bg-white border border-slate-200 rounded-xl p-4 hover:border-emerald-400 transition"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-900">Citizen Portal</span>
                    <ArrowRight className="w-4 h-4 text-emerald-600" />
                  </div>
                  <p className="text-xs text-slate-600 mt-1">
                    Submit geotagged complaints, track status updates, and chat privately with your
                    assigned worker.
                  </p>
                </Link>

                <Link
                  to="/worker/login"
                  className="block bg-white border border-slate-200 rounded-xl p-4 hover:border-emerald-400 transition"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-900">Field Worker Portal</span>
                    <ArrowRight className="w-4 h-4 text-emerald-600" />
                  </div>
                  <p className="text-xs text-slate-600 mt-1">
                    Access assigned tasks, open turn-by-turn navigation, and upload completion proof.
                  </p>
                </Link>

                <Link
                  to="/admin/login"
                  className="block bg-white border border-slate-200 rounded-xl p-4 hover:border-emerald-400 transition"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-900">
                      Monitoring Authority Portal
                    </span>
                    <ArrowRight className="w-4 h-4 text-emerald-600" />
                  </div>
                  <p className="text-xs text-slate-600 mt-1">
                    Assign pending complaints, identify delayed work, and verify completion proof.
                  </p>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Capabilities */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="max-w-2xl mb-10">
          <h2 className="text-2xl font-bold text-slate-900">Built for Accountability &amp; Privacy</h2>
          <p className="text-sm text-slate-600 mt-2">
            Every complaint follows a verified end-to-end operational lifecycle backed by role-based
            access control and immutable activity logs.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            {
              icon: MapPin,
              title: 'GPS & OpenStreetMap Pinning',
              desc: 'Capture exact GPS coordinates or drag a marker manually on OpenStreetMap with automatic address lookup.',
            },
            {
              icon: MessageSquareLock,
              title: 'Private Citizen-Worker Chat',
              desc: 'Real-time Socket.IO messaging strictly scoped to the reporting citizen and assigned worker—never exposed to others or admin.',
            },
            {
              icon: Camera,
              title: 'Before & After Completion Proof',
              desc: 'Field workers upload photographic proof and completion notes before a task can be marked Completed or Verified.',
            },
            {
              icon: Truck,
              title: 'Direct Field Navigation',
              desc: 'Workers view exact coordinates and launch Google Maps directions directly from each assigned task.',
            },
            {
              icon: BarChart3,
              title: 'Real-Time Delay Monitoring',
              desc: 'Administrators monitor pending, active, completed, and delayed tasks with live database statistics.',
            },
            {
              icon: CheckCircle2,
              title: 'Full Audit Trail',
              desc: 'Every status transition is recorded with previous status, new status, actor, and timestamp.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs"
              >
                <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-semibold text-slate-900">{item.title}</h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Supported Categories */}
      <section className="bg-white border-t border-slate-200 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-xl font-bold text-slate-900 mb-6">
            Supported Sanitation &amp; Waste Categories
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {COMPLAINT_CATEGORIES.map((category) => (
              <div
                key={category}
                className="flex items-center gap-3 px-4 py-3 rounded-lg bg-slate-50 border border-slate-200 text-sm font-medium text-slate-800"
              >
                <span className="w-2 h-2 rounded-full bg-emerald-600 shrink-0" />
                {category}
              </div>
            ))}
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
