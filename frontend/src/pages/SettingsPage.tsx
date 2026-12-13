import React, { useEffect, useState } from 'react';
import {
  BookMarked,
  CheckCircle2,
  Eye,
  KeyRound,
  Loader2,
  Monitor,
  Moon,
  Play,
  Shield,
  Sun,
  Trash2,
  AlertTriangle,
  Send,
  Volume2,
} from 'lucide-react';
import { documentService } from '../services/documentService';
import { useDocumentStore } from '../stores/documentStore';
import { useThemeStore, type ThemePreference } from '../stores/themeStore';
import { useVoiceStore } from '../stores/voiceStore';
import type { GlossaryEntry } from '../types';

export const SettingsPage: React.FC = () => {
  const {
    health,
    simpleMode,
    highContrast,
    textScale,
    selectedLanguage,
    setLanguage,
    toggleSimpleMode,
    toggleHighContrast,
    setTextScale,
    clearSession,
    fetchHealth,
  } = useDocumentStore();

  const {
    theme,
    resolvedTheme,
    setTheme,
  } = useThemeStore();

  const {
    capabilities,
    speechRate,
    previewing,
    voiceError,
    fetchCapabilities,
    getSpeakersForLang,
    getActiveSpeakerId,
    setSelectedSpeaker,
    setSpeechRate,
    previewSelectedVoice,
  } = useVoiceStore();

  const [glossary, setGlossary] = useState<GlossaryEntry[]>([]);
  const [voiceLang, setVoiceLang] = useState<'te' | 'hi' | 'en' | 'gu' | 'bhb'>('te');
  const [fbLang, setFbLang] = useState('te');
  const [fbTerm, setFbTerm] = useState('');
  const [fbSuggestion, setFbSuggestion] = useState('');
  const [fbStatus, setFbStatus] = useState<string | null>(null);
  const [clearedMsg, setClearedMsg] = useState<string | null>(null);

  useEffect(() => {
    void fetchHealth();
    void fetchCapabilities();
    documentService
      .getGlossary()
      .then((res) => setGlossary(res.glossary))
      .catch(() => {});
  }, [fetchHealth, fetchCapabilities]);

  const handleFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fbTerm.trim() || !fbSuggestion.trim()) return;
    try {
      const res = await documentService.submitTranslationFeedback({
        language: fbLang,
        original_term: fbTerm,
        suggested_translation: fbSuggestion,
      });
      setFbStatus(res.message);
      setFbTerm('');
      setFbSuggestion('');
    } catch {
      setFbStatus('Could not submit feedback right now.');
    }
  };

  const handleClearAll = async () => {
    if (!window.confirm('Delete all your uploaded documents and conversation history from this session?')) return;
    await clearSession();
    setClearedMsg('Your session data has been permanently cleared.');
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">
          Settings, Privacy & Language Glossary
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Configure accessibility, verify backend AI status, manage your session data, and improve community translations.
        </p>
      </div>

      {/* System / Gemini API Status */}
      <div className="bg-white rounded-2xl border border-sand-200 shadow-card p-6 space-y-4">
        <h2 className="text-base font-bold text-navy-900 flex items-center gap-2">
          <KeyRound className="w-5 h-5 text-teal-600" />
          Backend AI & OCR Configuration
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
          <div
            className={`rounded-xl border p-4 ${
              health === null
                ? 'bg-sand-50 border-sand-200'
                : health.gemini_configured
                  ? 'bg-emerald-50 border-emerald-200'
                  : 'bg-amber-50 border-amber-200'
            }`}
          >
            <div className="flex items-center gap-2 font-bold">
              {health === null ? (
                <Loader2 className="w-4 h-4 text-slate-500 animate-spin" />
              ) : health.gemini_configured ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-amber-700" />
              )}
              <span>
                Gemini API:{' '}
                {health === null
                  ? 'Checking…'
                  : health.gemini_configured
                    ? 'Connected'
                    : 'Key Not Configured'}
              </span>
            </div>
            <p className="text-xs text-slate-700 mt-1">
              Model: <code>{health?.gemini_model || 'gemini-2.5-flash'}</code>
            </p>
          </div>

          <div
            className={`rounded-xl border p-4 ${
              health === null && !capabilities
                ? 'bg-sand-50 border-sand-200'
                : health?.sarvam_configured || capabilities?.sarvam_configured
                  ? 'bg-emerald-50 border-emerald-200'
                  : 'bg-amber-50 border-amber-200'
            }`}
          >
            <div className="flex items-center gap-2 font-bold">
              {health === null && !capabilities ? (
                <Loader2 className="w-4 h-4 text-slate-500 animate-spin" />
              ) : health?.sarvam_configured || capabilities?.sarvam_configured ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-amber-700" />
              )}
              <span>
                Sarvam TTS:{' '}
                {health === null && !capabilities
                  ? 'Checking…'
                  : health?.sarvam_configured || capabilities?.sarvam_configured
                    ? 'Connected'
                    : 'Key Not Configured'}
              </span>
            </div>
            <p className="text-xs text-slate-700 mt-1">
              Model: <code>{health?.sarvam_tts_model || 'bulbul:v4-flash'}</code>
            </p>
          </div>

          <div
            className={`rounded-xl border p-4 ${
              health === null
                ? 'bg-sand-50 border-sand-200'
                : health.ocr_available
                  ? 'bg-emerald-50 border-emerald-200'
                  : 'bg-sand-50 border-sand-200'
            }`}
          >
            <div className="flex items-center gap-2 font-bold">
              {health === null ? (
                <Loader2 className="w-4 h-4 text-slate-500 animate-spin" />
              ) : health.ocr_available ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-slate-500" />
              )}
              <span>
                Tesseract OCR:{' '}
                {health === null
                  ? 'Checking…'
                  : health.ocr_available
                    ? 'Available'
                    : 'Not Installed'}
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-1">
              {health === null ? 'Connecting to backend…' : health.ocr_status}
            </p>
          </div>
        </div>

        {health !== null && !health.gemini_configured && (
          <div className="rounded-xl bg-navy-900 text-slate-100 p-4 text-xs leading-relaxed space-y-2">
            <p className="font-bold text-teal-300">How to enable Gemini AI (Free Tier):</p>
            <ol className="list-decimal pl-5 space-y-1">
              <li>Get a free API key from Google AI Studio (aistudio.google.com).</li>
              <li>Copy <code>backend/.env.example</code> to <code>backend/.env</code>.</li>
              <li>Set <code>GEMINI_API_KEY=your_key_here</code> (never put it in frontend files).</li>
              <li>Restart the FastAPI backend server.</li>
            </ol>
          </div>
        )}
      </div>

      {/* Neural Voice Selection & Preview */}
      <div className="bg-white rounded-2xl border border-sand-200 shadow-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-navy-900 flex items-center gap-2">
              <Volume2 className="w-5 h-5 text-teal-600" />
              Neural Voice Selection (Sarvam Bulbul V4 Flash)
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Verified native voices for Telugu, Hindi, English (India), and Gujarati. Bhili is text-only (experimental).{' '}
              {capabilities?.pricing_note || ''}
            </p>
          </div>

          <label className="flex items-center gap-2 text-xs font-semibold text-navy-900">
            <span>Speaking Speed:</span>
            <select
              value={speechRate}
              onChange={(e) => setSpeechRate(Number(e.target.value))}
              className="rounded-lg border border-sand-200 bg-sand-50 px-2.5 py-1.5"
            >
              {[0.75, 0.9, 1.0, 1.1, 1.25, 1.5].map((r) => (
                <option key={r} value={r}>
                  {r}x
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Language Tabs */}
        <div className="flex flex-wrap gap-2">
          {(
            [
              { code: 'te', label: 'Telugu (తెలుగు)' },
              { code: 'hi', label: 'Hindi (हिन्दी)' },
              { code: 'en', label: 'English (India)' },
              { code: 'gu', label: 'Gujarati (ગુજરાતી)' },
              { code: 'bhb', label: 'Bhili (Text Only)' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.code}
              onClick={() => setVoiceLang(tab.code)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                voiceLang === tab.code
                  ? 'bg-teal-600 text-white border-teal-600'
                  : 'bg-sand-50 text-slate-700 border-sand-200 hover:border-teal-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {voiceError && (
          <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-900">
            {voiceError}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {getSpeakersForLang(voiceLang).map((sp) => {
            const selected = getActiveSpeakerId(voiceLang) === sp.id;
            return (
              <div
                key={sp.id}
                onClick={() => setSelectedSpeaker(voiceLang, sp.id)}
                className={`cursor-pointer rounded-xl border p-4 transition-all ${
                  selected
                    ? 'border-teal-600 bg-teal-50/60 ring-2 ring-teal-200'
                    : 'border-sand-200 bg-sand-50/50 hover:border-teal-300'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-sm text-navy-900">{sp.label}</p>
                    <p className="text-[11px] font-mono text-slate-500 mt-0.5">{sp.id}</p>
                  </div>
                  {selected && (
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-teal-600 text-white">
                      Selected
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-600 mt-2">{sp.description}</p>
                <button
                  type="button"
                  disabled={previewing}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedSpeaker(voiceLang, sp.id);
                    void previewSelectedVoice(voiceLang, sp.id);
                  }}
                  className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-teal-50 border border-teal-200 text-teal-800 text-xs font-semibold disabled:opacity-50"
                >
                  {previewing && selected ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Play className="w-3.5 h-3.5" />
                  )}
                  Play Preview
                </button>
              </div>
            );
          })}
        </div>
        {getSpeakersForLang(voiceLang).length === 0 && (
          <div className="rounded-xl border border-light-warning/40 bg-light-warning-container px-4 py-3 text-xs text-light-on-warning-container">
            {voiceLang === 'bhb' ? (
              <p>
                <strong>Bhili (Experimental — Text Only):</strong> No verified neural TTS voice exists yet for Bhili. Document text assistance and glossary fallback are provided honestly without displaying a fake voice preview.
              </p>
            ) : (
              <p>
                Configure <code>SARVAM_API_KEY</code> in <code>backend/.env</code> to load verified Bulbul V4 Flash voices.
              </p>
            )}
          </div>
        )}
      </div>

      {/* Accessibility */}
      <div className="bg-white rounded-2xl border border-sand-200 shadow-card p-6 space-y-4">
        <h2 className="text-base font-bold text-navy-900 flex items-center gap-2">
          <Eye className="w-5 h-5 text-teal-600" />
          Appearance, Accessibility &amp; Language Preferences
        </h2>

        {/* Theme Selector (Light / Dark / System) */}
        <div className="flex flex-wrap items-center justify-between gap-3 py-2 border-b border-sand-100">
          <div>
            <p className="font-semibold text-sm text-navy-900">Theme</p>
            <p className="text-xs text-slate-500">
              Currently showing <strong>{resolvedTheme === 'dark' ? 'Dark' : 'Light'}</strong> mode.
            </p>
          </div>
          <div
            className="inline-flex items-center gap-1.5 p-1 rounded-xl border border-light-outline-variant bg-light-surface-container-low"
            role="group"
            aria-label="Theme selection"
          >
            {(
              [
                { id: 'light', label: 'Light', icon: Sun },
                { id: 'dark', label: 'Dark', icon: Moon },
                { id: 'system', label: 'System', icon: Monitor },
              ] as { id: ThemePreference; label: string; icon: React.ComponentType<{ className?: string }> }[]
            ).map(({ id, label, icon: Icon }) => {
              const active = theme === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setTheme(id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] rounded-lg text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-light-primary text-white'
                      : 'text-light-on-surface-variant hover:text-light-primary'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 py-2 border-b border-sand-100">
          <div>
            <p className="font-semibold text-sm text-navy-900">Preferred Explanation Language</p>
            <p className="text-xs text-slate-500">
              Independent from Voice Output language selected in the Neural Voice card above.
            </p>
          </div>
          <select
            aria-label="Preferred explanation language"
            value={selectedLanguage}
            onChange={(e) => setLanguage(e.target.value, '')}
            className="rounded-lg border border-outline-variant bg-surface px-3 py-2 text-xs font-semibold text-primary min-h-[40px]"
          >
            <option value="en">English</option>
            <option value="te">Telugu (తెలుగు)</option>
            <option value="hi">Hindi (हिन्दी)</option>
            <option value="gu">Gujarati (ગુજરાતી)</option>
            <option value="bhb">Bhili (Experimental)</option>
            <option value="gon">Gondi (Experimental)</option>
            <option value="lmn">Lambadi (Experimental)</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 py-2 border-b border-sand-100">
          <div>
            <p className="font-semibold text-sm text-navy-900">Text Size</p>
            <p className="text-xs text-slate-500">Adjust reading comfort across the entire platform.</p>
          </div>
          <div className="flex items-center gap-1.5">
            {(
              [
                { id: 'normal', label: 'Normal' },
                { id: 'large', label: 'Large' },
                { id: 'xlarge', label: 'Extra Large' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                onClick={() => setTextScale(opt.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border min-h-[38px] ${
                  textScale === opt.id
                    ? 'bg-primary text-white border-primary'
                    : 'bg-surface-low text-primary border-outline-variant/60'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 py-2 border-b border-sand-100">
          <div>
            <p className="font-semibold text-sm text-navy-900">Simple Mode</p>
            <p className="text-xs text-slate-500">Larger buttons and text for easier reading and tapping.</p>
          </div>
          <button
            onClick={toggleSimpleMode}
            className={`px-4 py-2 rounded-xl text-xs font-bold ${
              simpleMode ? 'bg-teal-600 text-white' : 'bg-sand-100 text-navy-900'
            }`}
          >
            {simpleMode ? 'ON' : 'OFF'}
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 py-2">
          <div>
            <p className="font-semibold text-sm text-navy-900">High Contrast Mode</p>
            <p className="text-xs text-slate-500">Stronger contrast between text and backgrounds.</p>
          </div>
          <button
            onClick={toggleHighContrast}
            className={`px-4 py-2 rounded-xl text-xs font-bold ${
              highContrast ? 'bg-navy-900 text-white' : 'bg-sand-100 text-navy-900'
            }`}
          >
            {highContrast ? 'ON' : 'OFF'}
          </button>
        </div>
      </div>

      {/* Privacy & Session Deletion */}
      <div className="bg-white rounded-2xl border border-sand-200 shadow-card p-6 space-y-3">
        <h2 className="text-base font-bold text-navy-900 flex items-center gap-2">
          <Shield className="w-5 h-5 text-emerald-600" />
          Privacy & Data Controls
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
          Uploaded documents are kept strictly in temporary server memory for up to{' '}
          <strong>{health?.session_ttl_minutes || 120} minutes</strong>. Document text and questions are never written to application logs.
        </p>
        <button
          onClick={() => void handleClearAll()}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-semibold text-sm"
        >
          <Trash2 className="w-4 h-4" />
          Clear All My Session Data
        </button>
        {clearedMsg && <p className="text-xs font-semibold text-emerald-700">{clearedMsg}</p>}
      </div>

      {/* Community Glossary */}
      <div className="bg-white rounded-2xl border border-sand-200 shadow-card p-6 space-y-4">
        <h2 className="text-base font-bold text-navy-900 flex items-center gap-2">
          <BookMarked className="w-5 h-5 text-teal-600" />
          Community Plain-Language Glossary
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-sand-100 text-slate-700">
                <th className="p-2.5 rounded-tl-lg font-bold">Official Term</th>
                <th className="p-2.5 font-bold">Simple English</th>
                <th className="p-2.5 font-bold">Telugu (తెలుగు)</th>
                <th className="p-2.5 rounded-tr-lg font-bold">Hindi (हिन्दी)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand-200">
              {glossary.map((g) => (
                <tr key={g.term} className="hover:bg-sand-50">
                  <td className="p-2.5 font-bold text-navy-900 whitespace-nowrap">{g.term}</td>
                  <td className="p-2.5 text-slate-600">{g.en}</td>
                  <td className="p-2.5 text-slate-700">{g.te}</td>
                  <td className="p-2.5 text-slate-700">{g.hi}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Translation Feedback Form */}
        <form onSubmit={handleFeedback} className="pt-4 border-t border-sand-200 space-y-3">
          <h3 className="text-sm font-bold text-navy-900">Suggest a Better Local Translation</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <select
              value={fbLang}
              onChange={(e) => setFbLang(e.target.value)}
              className="rounded-xl border border-sand-200 px-3 py-2 text-sm bg-white"
            >
              <option value="te">Telugu</option>
              <option value="hi">Hindi</option>
              <option value="gu">Gujarati</option>
              <option value="bhb">Bhili (Experimental)</option>
              <option value="gon">Gondi (Experimental)</option>
              <option value="lmn">Lambadi (Experimental)</option>
            </select>
            <input
              type="text"
              value={fbTerm}
              onChange={(e) => setFbTerm(e.target.value)}
              placeholder="Official term (e.g. Renewal)"
              className="rounded-xl border border-sand-200 px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={fbSuggestion}
              onChange={(e) => setFbSuggestion(e.target.value)}
              placeholder="Simpler local word/phrase"
              className="rounded-xl border border-sand-200 px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold"
          >
            <Send className="w-3.5 h-3.5" />
            Submit Feedback
          </button>
          {fbStatus && <p className="text-xs font-medium text-emerald-700">{fbStatus}</p>}
        </form>
      </div>
    </div>
  );
};
