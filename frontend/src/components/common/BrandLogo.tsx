import React from 'react';

interface Props {
  subtitle?: string;
}

export const BrandLogo: React.FC<Props> = ({ subtitle = 'Citizen Document Assistant' }) => (
  <div className="flex items-center gap-3 shrink-0">
    <div className="w-9 h-9 rounded-lg bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M4 16C4 11.5817 7.58172 8 12 8C16.4183 8 20 11.5817 20 16"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M8 16C8 13.7909 9.79086 12 12 12C14.2091 12 16 13.7909 16 16"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle cx="12" cy="16.5" r="1.75" fill="currentColor" />
      </svg>
    </div>
    <div className="flex flex-col leading-tight">
      <span className="font-title text-[16px] font-semibold text-light-primary leading-tight">
        Janasetu AI
      </span>
      <span className="hidden sm:block font-body text-[11px] font-medium text-light-on-surface-variant">
        {subtitle}
      </span>
    </div>
  </div>
);
