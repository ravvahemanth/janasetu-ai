import React from 'react';
import { Link } from 'react-router-dom';
import { BrandLogo } from '../common/BrandLogo';

export const Navbar: React.FC = () => {
  return (
    <header className="sticky top-0 z-30 bg-light-surface-container-lowest border-b border-light-outline-variant">
      <div className="max-w-[1280px] mx-auto px-4 md:px-8 h-16 flex items-center justify-between gap-4">
        <Link to="/" aria-label="Janasetu AI Home">
          <BrandLogo subtitle="Citizen Document Assistant" />
        </Link>

        <nav className="hidden md:flex items-center gap-8" aria-label="Primary">
          <a
            href="#features"
            className="text-[13px] font-semibold text-light-on-surface-variant hover:text-light-primary transition-colors duration-120"
          >
            Features
          </a>
          <a
            href="#languages"
            className="text-[13px] font-semibold text-light-on-surface-variant hover:text-light-primary transition-colors duration-120"
          >
            Languages
          </a>
          <a
            href="#how-it-works"
            className="text-[13px] font-semibold text-light-on-surface-variant hover:text-light-primary transition-colors duration-120"
          >
            How It Works
          </a>
          <a
            href="#privacy"
            className="text-[13px] font-semibold text-light-on-surface-variant hover:text-light-primary transition-colors duration-120"
          >
            Privacy
          </a>
        </nav>

        <div className="flex items-center gap-3">
          <Link
            to="/dashboard"
            className="hidden sm:inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface text-[14px] font-semibold hover:bg-light-surface-container-low transition-colors duration-120"
          >
            Open Dashboard
          </Link>
          <Link
            to="/upload"
            className="inline-flex items-center justify-center gap-1.5 sm:gap-2 min-h-[44px] px-3.5 sm:px-5 py-2 rounded-lg bg-light-secondary text-light-on-secondary text-[14px] font-semibold hover:opacity-95 transition-opacity duration-120 shrink-0 whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[18px] sm:text-[20px]" aria-hidden="true">
              upload_file
            </span>
            <span>Upload Document</span>
          </Link>
        </div>
      </div>
    </header>
  );
};
