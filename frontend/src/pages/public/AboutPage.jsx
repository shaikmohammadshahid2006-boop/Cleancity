import PublicLayout from '../../components/PublicLayout';
import { Shield, Lock, Map, ClipboardCheck } from 'lucide-react';

export default function AboutPage() {
  return (
    <PublicLayout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-10">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">About Clean City</h1>
          <p className="mt-3 text-base text-slate-600 leading-relaxed">
            Clean City is a municipal sanitation and smart waste management platform designed to close
            the loop between public issue reporting, field crew execution, and operational oversight.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-2">
            <Shield className="w-6 h-6 text-emerald-600" />
            <h2 className="text-base font-semibold text-slate-900">Strict Role Isolation</h2>
            <p className="text-sm text-slate-600">
              Citizens, field workers, and administrators operate in separate authenticated
              environments. Every API query and WebSocket channel enforces ownership on the server.
            </p>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-2">
            <Lock className="w-6 h-6 text-emerald-600" />
            <h2 className="text-base font-semibold text-slate-900">Private Coordination</h2>
            <p className="text-sm text-slate-600">
              Only the reporting citizen and the assigned field worker can view or participate in a
              complaint conversation. Other citizens, other workers, and administrators cannot read
              private messages.
            </p>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-2">
            <Map className="w-6 h-6 text-emerald-600" />
            <h2 className="text-base font-semibold text-slate-900">Open Mapping Stack</h2>
            <p className="text-sm text-slate-600">
              Uses Leaflet, OpenStreetMap, and the Browser Geolocation API so citizens can pinpoint
              issues accurately and workers can launch turn-by-turn navigation without proprietary map
              paywalls.
            </p>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-2">
            <ClipboardCheck className="w-6 h-6 text-emerald-600" />
            <h2 className="text-base font-semibold text-slate-900">Verified Resolution</h2>
            <p className="text-sm text-slate-600">
              Tasks progress from Pending Assignment through Assigned, In Progress, Completed (with
              photographic proof), and Verified—backed by full activity logs.
            </p>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
