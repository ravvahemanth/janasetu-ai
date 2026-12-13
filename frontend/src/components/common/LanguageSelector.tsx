import React from 'react';
import { Globe, AlertCircle } from 'lucide-react';
import { useDocumentStore } from '../../stores/documentStore';

interface Props {
  showDialect?: boolean;
  onChange?: (langCode: string, dialect: string) => void;
}

export const LanguageSelector: React.FC<Props> = ({ showDialect = false, onChange }) => {
  const { languages, selectedLanguage, selectedDialect, setLanguage } = useDocumentStore();

  const currentLang = languages.find((l) => l.code === selectedLanguage) || languages[0];

  const handleLangChange = (code: string) => {
    setLanguage(code, '');
    onChange?.(code, '');
  };

  const handleDialectChange = (dial: string) => {
    setLanguage(selectedLanguage, dial);
    onChange?.(selectedLanguage, dial);
  };

  return (
    <div className="flex flex-col gap-1.5 w-full sm:w-auto max-w-full min-w-0">
      <div className="flex flex-wrap items-center gap-2 max-w-full min-w-0">
        <div className="inline-flex items-center gap-1.5 bg-white border border-sand-200 rounded-lg px-2.5 py-1.5 shadow-sm max-w-full min-w-0 w-full sm:w-auto">
          <Globe className="w-4 h-4 text-teal-600 shrink-0" />
          <select
            aria-label="Select explanation language"
            value={selectedLanguage}
            onChange={(e) => handleLangChange(e.target.value)}
            className="bg-transparent text-sm font-medium text-navy-900 focus:outline-none pr-1 cursor-pointer w-full min-w-0 max-w-full truncate"
          >
            {(languages.length > 0
              ? languages
              : [
                  { code: 'en', name: 'English', native_name: 'English' },
                  { code: 'te', name: 'Telugu', native_name: 'తెలుగు' },
                  { code: 'hi', name: 'Hindi', native_name: 'हिन्दी' },
                  { code: 'gu', name: 'Gujarati', native_name: 'ગુજરાતી' },
                  { code: 'bhb', name: 'Bhili', native_name: 'भीली / ભીલી' },
                ]
            ).map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.name} ({lang.native_name})
              </option>
            ))}
          </select>
        </div>

        {showDialect && currentLang && currentLang.dialects?.length > 0 && (
          <select
            aria-label="Select dialect"
            value={selectedDialect}
            onChange={(e) => handleDialectChange(e.target.value)}
            className="bg-white border border-sand-200 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-none focus:border-teal-500 max-w-full w-full sm:w-auto min-w-0"
          >
            <option value="">Standard / Auto dialect</option>
            {currentLang.dialects.map((d) => (
              <option key={d.code} value={d.code}>
                {d.label}
              </option>
            ))}
          </select>
        )}
      </div>

      {currentLang && currentLang.tts_support === 'unsupported' && (
        <p className="flex items-center gap-1.5 text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>
            {currentLang.name}: Experimental text/glossary support only. Browser voice is unavailable.
          </span>
        </p>
      )}
    </div>
  );
};
