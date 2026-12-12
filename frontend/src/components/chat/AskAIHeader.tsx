import React from 'react';
import { Link } from 'react-router-dom';

interface Props {
  answerLanguage: 'en' | 'te' | 'hi';
  onLanguageChange: (lang: 'en' | 'te' | 'hi') => void;
}

export const AskAIHeader: React.FC<Props> = ({ answerLanguage, onLanguageChange }) => {
  const options: { code: 'en' | 'te' | 'hi'; label: string }[] = [
    { code: 'en', label: 'English' },
    { code: 'te', label: 'తెలుగు' },
    { code: 'hi', label: 'हिन्दी' },
  ];

  return (
    <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 className="font-headline text-[26px] md:text-[28px] leading-[36px] text-light-on-surface">
          Ask AI About This Document
        </h1>
        <p className="text-[14px] leading-[22px] text-light-on-surface-variant mt-1">
          Tap a question below or speak. Every answer cites the exact page and quote.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-center">
        <div
          className="inline-flex items-center gap-1 p-1 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant"
          role="group"
          aria-label="Answer Language"
        >
          {options.map((opt) => {
            const active = answerLanguage === opt.code;
            return (
              <button
                key={opt.code}
                type="button"
                onClick={() => onLanguageChange(opt.code)}
                aria-pressed={active}
                className={`min-h-[36px] px-3 rounded text-[12px] font-medium transition-colors duration-120 ${
                  active
                    ? 'bg-light-primary text-light-on-primary font-semibold'
                    : 'text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <Link
          to="/eligibility"
          className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-lg bg-light-secondary text-light-on-secondary text-[13px] font-semibold hover:opacity-95 transition-opacity"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            verified_user
          </span>
          <span>Check My Eligibility</span>
        </Link>
      </div>
    </header>
  );
};
