import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Home,
  LayoutDashboard,
  Settings,
  Volume2,
  Eye,
  ShieldCheck,
} from 'lucide-react';
import { useDocumentStore } from '../../stores/documentStore';

export const Navbar: React.FC = () => {
  const location = useLocation();
  const { health, simpleMode, toggleSimpleMode } = useDocumentStore();

  const navItems = [
    { to: '/', label: 'Home', icon: Home },
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/settings', label: 'Settings', icon: Settings },
  ];

  return (
    <header className="sticky top-0 z-40 glass-header border-b border-sand-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2.5 group shrink-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-600 to-emerald-600 flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
            <Volume2 className="w-5 h-5 text-white" />
          </div>
          <div className="leading-tight">
            <span className="font-bold text-lg text-navy-900 tracking-tight">
              Janasetu <span className="text-teal-600">AI</span>
            </span>
            <p className="hidden sm:block text-[10px] font-medium text-slate-500 -mt-0.5">
              Every Document Understood
            </p>
          </div>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2">
          {navItems.map(({ to, label, icon: Icon }) => {
            const active =
              to === '/'
                ? location.pathname === '/'
                : location.pathname.startsWith(to);
            return (
              <Link
                key={to}
                to={to}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? 'bg-teal-50 text-teal-700'
                    : 'text-slate-600 hover:bg-sand-100 hover:text-navy-900'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="hidden sm:inline">{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <button
            onClick={toggleSimpleMode}
            title="Toggle Simple Accessibility Mode"
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
              simpleMode
                ? 'bg-navy-900 text-white border-navy-900'
                : 'bg-white text-slate-700 border-sand-200 hover:border-teal-400'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Simple Mode</span>
          </button>

          {health && (
            <Link
              to="/settings"
              title={
                health.gemini_configured
                  ? 'Gemini AI Connected'
                  : 'Gemini API key not configured'
              }
              className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-medium border ${
                health.gemini_configured
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-amber-50 text-amber-800 border-amber-200'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{health.gemini_configured ? 'AI Ready' : 'Key Needed'}</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
};
