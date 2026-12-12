import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FileSearch,
  Globe2,
  Headphones,
  Mic,
  ShieldCheck,
  Sparkles,
  Upload,
  AlertTriangle,
  Accessibility,
} from 'lucide-react';
import { useDocumentStore } from '../stores/documentStore';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { languages, loadSample } = useDocumentStore();

  const handleTryDemo = async () => {
    try {
      const doc = await loadSample('v1');
      navigate(`/workspace/${doc.doc_id}`);
    } catch {
      navigate('/dashboard');
    }
  };

  const features = [
    {
      icon: Headphones,
      title: 'Interruptible Voice-First AI',
      desc: 'Listen to clear spoken explanations, interrupt anytime by speaking a question, and resume from the exact sentence where you stopped.',
      accent: 'bg-teal-100 text-teal-700',
    },
    {
      icon: FileSearch,
      title: 'Evidence-Backed Answers',
      desc: 'Every answer cites the exact page and paragraph from your uploaded document. Click any citation to highlight the original text.',
      accent: 'bg-emerald-100 text-emerald-700',
    },
    {
      icon: Globe2,
      title: 'Honest Multilingual Engine',
      desc: 'Full support for English, Telugu, and Hindi with simple-language rewriting, plus experimental glossary-backed help for Gondi and Lambadi.',
      accent: 'bg-sky-100 text-sky-700',
    },
    {
      icon: CheckCircle2,
      title: 'Eligibility & Action Planner',
      desc: 'Check stated eligibility criteria against your own details, view required certificates, deadlines, and step-by-step checklists.',
      accent: 'bg-indigo-100 text-indigo-700',
    },
    {
      icon: AlertTriangle,
      title: 'Risk & Penalty Detection',
      desc: 'Spots fines, strict deadlines, attendance penalties, and unusual clauses with plain-language warnings and source citations.',
      accent: 'bg-amber-100 text-amber-800',
    },
    {
      icon: ShieldCheck,
      title: 'Privacy-First by Design',
      desc: 'Documents are processed temporarily in memory with explicit consent, never logged, and can be permanently deleted from your session.',
      accent: 'bg-rose-100 text-rose-700',
    },
  ];

  const steps = [
    {
      num: '01',
      title: 'Upload or Capture',
      desc: 'Upload any PDF, JPG, or PNG official document — or snap a clear photo from your mobile phone.',
    },
    {
      num: '02',
      title: 'Pick Your Language',
      desc: 'Choose English, Telugu, Hindi, or experimental tribal-language glossary assistance.',
    },
    {
      num: '03',
      title: 'Listen & Interrupt',
      desc: 'Janasetu explains aloud in simple words. Speak up anytime to ask a doubt — it pauses and answers with proof.',
    },
    {
      num: '04',
      title: 'Continue & Act',
      desc: 'Say "CONTINUE" to pick up right where you left off. Follow the checklist, deadlines, and eligibility report.',
    },
  ];

  return (
    <div className="min-h-screen">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-sand-200/70 bg-gradient-to-b from-sand-50 via-white to-sand-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-14 pb-20 lg:pt-20 lg:pb-24">
          <div className="max-w-3xl mx-auto text-center">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-xs font-semibold mb-6">
              <Sparkles className="w-3.5 h-3.5" />

            </span>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-navy-900 tracking-tight leading-[1.12]">
              Every Document Understood.{' '}
              <span className="bg-gradient-to-r from-teal-600 to-emerald-600 bg-clip-text text-transparent">
                Every Voice Heard.
              </span>
            </h1>

            <p className="mt-6 text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl mx-auto">
              Janasetu AI turns complicated government notifications, scholarships, welfare schemes, bank notices, and insurance policies into simple spoken explanations in your regional language — with voice interruption and exact resume.
            </p>

            <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm sm:text-base shadow-soft transition-all hover:-translate-y-0.5"
              >
                <Upload className="w-4 h-4" />
                Upload a Document
                <ArrowRight className="w-4 h-4" />
              </Link>
              <button
                onClick={() => void handleTryDemo()}
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-white hover:bg-sand-100 text-navy-900 border border-sand-200 font-bold text-sm sm:text-base shadow-sm transition-all"
              >
                <Mic className="w-4 h-4 text-rose-600" />
                Try Live Scholarship Demo
              </button>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-slate-500">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" /> 100% Free & Open-Source Stack
              </span>
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-teal-600" /> No Permanent Document Storage
              </span>
              <span className="flex items-center gap-1.5">
                <Accessibility className="w-4 h-4 text-sky-600" /> Simple Mode for Everyone
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">
            Built for Real Communities, Not Just PDF Summaries
          </h2>
          <p className="text-sm sm:text-base text-slate-600 mt-2">
            Every workflow is designed for clarity, low literacy barriers, and truthful evidence-backed answers.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="bg-white rounded-2xl border border-sand-200 p-6 shadow-card hover:shadow-soft transition-shadow"
              >
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center mb-4 ${f.accent}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-base text-navy-900 mb-2">{f.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <section className="bg-navy-900 text-white py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              How Janasetu AI Works
            </h2>
            <p className="text-sm sm:text-base text-slate-300 mt-2">
              A seamless voice-first conversation loop that never loses your place.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {steps.map((s) => (
              <div
                key={s.num}
                className="rounded-2xl bg-white/5 border border-white/10 p-6"
              >
                <span className="text-2xl font-extrabold text-teal-400">{s.num}</span>
                <h3 className="font-bold text-base mt-3 mb-2">{s.title}</h3>
                <p className="text-sm text-slate-300 leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Honest Supported Languages */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
        <div className="max-w-2xl mb-10">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">
            Transparent Language & Voice Support
          </h2>
          <p className="text-sm sm:text-base text-slate-600 mt-2">
            We never invent or exaggerate language capabilities. Here is exactly what works today.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {(languages.length
            ? languages
            : [
              {
                code: 'en',
                name: 'English',
                native_name: 'English',
                text_support: 'full',
                tts_support: 'browser_supported',
                stt_support: 'browser_supported',
                support_note: 'Full understanding and voice support.',
              },
              {
                code: 'te',
                name: 'Telugu',
                native_name: 'తెలుగు',
                text_support: 'full',
                tts_support: 'browser_dependent',
                stt_support: 'browser_supported',
                support_note: 'Full AI explanation; voice depends on installed browser voices.',
              },
              {
                code: 'hi',
                name: 'Hindi',
                native_name: 'हिन्दी',
                text_support: 'full',
                tts_support: 'browser_dependent',
                stt_support: 'browser_supported',
                support_note: 'Full AI explanation; voice depends on installed browser voices.',
              },
            ]
          ).map((lang) => (
            <div
              key={lang.code}
              className="bg-white rounded-2xl border border-sand-200 p-5 shadow-card"
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <div>
                  <h3 className="font-bold text-navy-900">{lang.name}</h3>
                  <p className="text-xs text-slate-500">{lang.native_name}</p>
                </div>
                <span
                  className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full ${lang.text_support === 'full'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                    }`}
                >
                  {lang.text_support === 'full' ? 'Full Support' : 'Experimental'}
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed mb-3">{lang.support_note}</p>
              <div className="flex flex-wrap gap-1.5 text-[10px] font-semibold">
                <span className="px-2 py-0.5 rounded bg-sand-100 text-slate-700">
                  Speech Out: {lang.tts_support === 'unsupported' ? 'Not yet available' : 'Browser TTS'}
                </span>
                <span className="px-2 py-0.5 rounded bg-sand-100 text-slate-700">
                  Voice In: {lang.stt_support === 'unsupported' ? 'Not yet available' : 'Browser STT'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Privacy & Footer */}
      <footer className="border-t border-sand-200 bg-white py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2 font-semibold text-navy-900">
            <BookOpen className="w-4 h-4 text-teal-600" />
            Janasetu AI — Built for Edvinci AI Hackathon 2026 (PS-03)
          </div>
          <p className="text-center sm:text-right">
            Informational explanations only — not legal, financial, or medical advice.
          </p>
        </div>
      </footer>
    </div>
  );
};
