import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Moon, Sun } from 'lucide-react';
import { useDocumentStore } from '../../stores/documentStore';
import { useThemeStore } from '../../stores/themeStore';
import { BrandLogo } from '../common/BrandLogo';

interface NavEntry {
  to: string;
  label: string;
  icon: string;
}

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const { currentDoc, selectedLanguage, languages, health, simpleMode, toggleSimpleMode } =
    useDocumentStore();
  const { resolvedTheme, toggleTheme } = useThemeStore();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const activeLangObj = languages.find((l) => l.code === selectedLanguage);
  const langDisplay = activeLangObj
    ? `${activeLangObj.name} (${activeLangObj.native_name})`
    : selectedLanguage === 'te'
      ? 'Telugu (తెలుగు)'
      : selectedLanguage === 'hi'
        ? 'Hindi (हिन्दी)'
        : selectedLanguage === 'gu'
          ? 'Gujarati (ગુજરાતી)'
          : selectedLanguage === 'bhb'
            ? 'Bhili (भीली / ભીલી)'
            : 'English';

  const navItems: NavEntry[] = [
    { to: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
    { to: '/upload', label: 'Upload Document', icon: 'upload_file' },
    {
      to: currentDoc ? `/workspace/${currentDoc.doc_id}` : '/dashboard',
      label: 'Document Workspace',
      icon: 'description',
    },
    { to: '/voice-assistant', label: 'Voice Assistant', icon: 'graphic_eq' },
    { to: '/ask-ai', label: 'Ask AI', icon: 'forum' },
    { to: '/eligibility', label: 'Eligibility Checker', icon: 'verified_user' },
    { to: '/action-planner', label: 'Action Planner', icon: 'event_available' },
    { to: '/risk-analysis', label: 'Risk Analysis', icon: 'gpp_maybe' },
    { to: '/document-comparison', label: 'Compare Docs', icon: 'compare' },
    { to: '/settings', label: 'Settings', icon: 'settings' },
  ];

  const isActive = (entry: NavEntry) => {
    if (entry.label === 'Document Workspace') {
      return location.pathname.startsWith('/workspace/');
    }
    return location.pathname === entry.to;
  };

  const SidebarInner = (
    <div className="flex flex-col justify-between h-full sidebar-surface border-r border-light-outline-variant p-4">
      <div className="flex flex-col gap-5 min-h-0">
        <div className="flex items-center justify-between px-1">
          <Link to="/" onClick={() => setDrawerOpen(false)}>
            <BrandLogo subtitle="Every Voice Heard" />
          </Link>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close navigation menu"
            className="lg:hidden w-10 h-10 inline-flex items-center justify-center rounded-lg text-light-on-surface-variant hover:bg-light-surface-container-low"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <nav className="flex flex-col gap-1 overflow-y-auto" aria-label="Sidebar Navigation">
          {navItems.map((entry) => {
            const active = isActive(entry);
            return (
              <Link
                key={entry.label}
                to={entry.to}
                onClick={() => setDrawerOpen(false)}
                aria-current={active ? 'page' : undefined}
                className={`flex items-center gap-3 min-h-[44px] px-3 rounded-lg text-[14px] transition-colors duration-120 ${
                  active
                    ? 'bg-light-primary text-light-on-primary font-semibold'
                    : 'text-light-on-surface-variant font-medium hover:bg-light-surface-container-low hover:text-light-on-surface'
                }`}
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  {entry.icon}
                </span>
                <span className="truncate">{entry.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Bottom Theme, Simple Mode & Selected Language Card */}
      <div className="flex flex-col gap-2.5 pt-3 shrink-0">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} mode`}
            className="flex items-center justify-center gap-1.5 min-h-[40px] px-2.5 rounded-lg border border-light-outline-variant bg-light-surface text-[12px] font-semibold text-light-primary hover:bg-light-surface-container-low transition-colors"
          >
            {resolvedTheme === 'dark' ? (
              <Sun className="w-3.5 h-3.5 text-amber-400" />
            ) : (
              <Moon className="w-3.5 h-3.5" />
            )}
            <span>{resolvedTheme === 'dark' ? 'Light' : 'Dark'}</span>
          </button>

          <button
            type="button"
            onClick={toggleSimpleMode}
            className={`flex items-center justify-center gap-1.5 min-h-[40px] px-2.5 rounded-lg border text-[12px] font-semibold transition-colors ${
              simpleMode
                ? 'bg-light-primary text-light-on-primary border-light-primary'
                : 'bg-light-surface border-light-outline-variant text-light-primary hover:bg-light-surface-container-low'
            }`}
          >
            <span>Simple</span>
            <span className="font-mono text-[10px]">{simpleMode ? 'ON' : 'OFF'}</span>
          </button>
        </div>

        <div className="bg-light-surface-container-low border border-light-outline-variant rounded-xl p-3.5 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-light-on-surface-variant">
              Selected Language
            </span>
            <Link
              to="/settings"
              onClick={() => setDrawerOpen(false)}
              className="text-[12px] font-semibold text-light-secondary hover:underline"
            >
              Change
            </Link>
          </div>
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-light-primary text-[18px]" aria-hidden="true">
              translate
            </span>
            <span className="text-[14px] font-semibold text-light-on-surface truncate">
              {langDisplay}
            </span>
          </div>
          {health && (
            <p className="text-[11px] text-light-on-surface-variant font-mono">
              AI: {health.gemini_configured ? 'Ready' : 'No Key'} · OCR:{' '}
              {health.ocr_available ? 'Ready' : 'Off'}
            </p>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-light-surface text-light-on-surface flex flex-col lg:flex-row">
      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-30 bg-light-surface-container-lowest border-b border-light-outline-variant px-4 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open navigation menu"
            className="inline-flex items-center justify-center w-11 h-11 rounded-lg border border-light-outline-variant bg-light-surface text-light-on-surface"
          >
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              menu
            </span>
          </button>
          <Link to="/" className="font-title text-[16px] font-semibold text-light-primary">
            Janasetu AI
          </Link>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} mode`}
            className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-light-outline-variant bg-light-surface text-light-primary"
          >
            {resolvedTheme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>
          <Link
            to="/settings"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-light-surface-container-low border border-light-outline-variant text-[12px] font-medium text-light-primary"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              translate
            </span>
            <span>{activeLangObj?.name || 'English'}</span>
          </Link>
        </div>
      </header>

      {/* Mobile Drawer Overlay */}
      {drawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-light-primary/40"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-[280px] max-w-[85vw] h-full shadow-modal z-10">
            {SidebarInner}
          </aside>
        </div>
      )}

      {/* Desktop Persistent Sidebar (260px per Stitch design system) */}
      <aside className="hidden lg:block lg:w-[260px] lg:shrink-0 sticky top-0 h-screen">
        {SidebarInner}
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <main className="flex-1 pb-20 lg:pb-8">{children}</main>

        {/* Mobile Bottom Quick Nav */}
        <nav
          aria-label="Mobile quick navigation"
          className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-16 bg-light-surface-container-lowest border-t border-light-outline-variant grid grid-cols-4"
        >
          {[
            { to: '/dashboard', label: 'Home', icon: 'dashboard' },
            { to: '/upload', label: 'Upload', icon: 'upload_file' },
            { to: '/voice-assistant', label: 'Voice', icon: 'graphic_eq' },
            { to: '/ask-ai', label: 'Ask AI', icon: 'forum' },
          ].map((item) => {
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
                  active
                    ? 'text-light-secondary bg-light-surface-container-low'
                    : 'text-light-on-surface-variant'
                }`}
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
};
