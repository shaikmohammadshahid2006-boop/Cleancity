import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Leaf, Menu, X, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function PublicLayout({ children }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user } = useAuth();

  const dashboardPath =
    user?.role === 'admin'
      ? '/admin/dashboard'
      : user?.role === 'worker'
        ? '/worker/dashboard'
        : '/citizen/dashboard';

  const navLinkClass = ({ isActive }) =>
    `text-sm font-medium transition ${
      isActive ? 'text-emerald-700 font-semibold' : 'text-slate-600 hover:text-slate-900'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
              <Leaf className="w-5 h-5" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight text-slate-900">Clean City</span>
              <span className="hidden sm:block text-[11px] font-medium text-slate-500 -mt-1">
                Public Sanitation Platform
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-7">
            <NavLink to="/" end className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/about" className={navLinkClass}>
              About Project
            </NavLink>
            <NavLink to="/how-it-works" className={navLinkClass}>
              How It Works
            </NavLink>
            <NavLink to="/contact" className={navLinkClass}>
              Contact
            </NavLink>
          </nav>

          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <Link
                to={dashboardPath}
                className="px-4 py-2 rounded-lg text-sm font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition"
              >
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-3.5 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100 transition"
                >
                  Citizen Login
                </Link>
                <Link
                  to="/worker/login"
                  className="px-3.5 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100 transition"
                >
                  Worker Portal
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 rounded-lg text-sm font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition"
                >
                  Register
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3">
            <div className="flex flex-col gap-2">
              <NavLink to="/" end onClick={() => setMobileOpen(false)} className={navLinkClass}>
                Home
              </NavLink>
              <NavLink to="/about" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                About Project
              </NavLink>
              <NavLink
                to="/how-it-works"
                onClick={() => setMobileOpen(false)}
                className={navLinkClass}
              >
                How It Works
              </NavLink>
              <NavLink to="/contact" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                Contact
              </NavLink>
            </div>
            <div className="pt-3 border-t border-slate-200 flex flex-col gap-2">
              {user ? (
                <Link
                  to={dashboardPath}
                  onClick={() => setMobileOpen(false)}
                  className="w-full text-center px-4 py-2 rounded-lg text-sm font-semibold bg-emerald-600 text-white"
                >
                  Go to Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="w-full text-center px-4 py-2 rounded-lg text-sm font-medium border border-slate-200 text-slate-700"
                  >
                    Citizen Login
                  </Link>
                  <Link
                    to="/worker/login"
                    onClick={() => setMobileOpen(false)}
                    className="w-full text-center px-4 py-2 rounded-lg text-sm font-medium border border-slate-200 text-slate-700"
                  >
                    Worker Portal
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileOpen(false)}
                    className="w-full text-center px-4 py-2 rounded-lg text-sm font-semibold bg-emerald-600 text-white"
                  >
                    Register
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-slate-900 text-slate-300 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 text-white font-semibold">
              <Leaf className="w-4 h-4 text-emerald-400" />
              <span>Clean City</span>
            </div>
            <p className="text-xs text-slate-400 mt-1.5">
              Smart Waste Management &amp; Public Sanitation Monitoring Platform
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs">
            <Link to="/about" className="hover:text-white transition">
              About
            </Link>
            <Link to="/how-it-works" className="hover:text-white transition">
              How It Works
            </Link>
            <Link to="/contact" className="hover:text-white transition">
              Contact
            </Link>
            <Link to="/worker/login" className="hover:text-white transition">
              Worker Login
            </Link>
            <Link
              to="/admin/login"
              className="inline-flex items-center gap-1 text-slate-400 hover:text-white transition"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Admin Portal
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
