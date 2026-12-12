import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDocumentStore } from '../stores/documentStore';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { loadSample } = useDocumentStore();
  const [loadingDemo, setLoadingDemo] = useState(false);

  const handleTryDemo = async () => {
    setLoadingDemo(true);
    try {
      const doc = await loadSample('v1');
      navigate(`/workspace/${doc.doc_id}`);
    } catch {
      navigate('/dashboard');
    } finally {
      setLoadingDemo(false);
    }
  };

  return (
    <div className="bg-light-surface text-light-on-surface flex flex-col">
      {/* Hero Section (Converted from stitch_janasetu_ai_document_platform/landing_page/code.html) */}
      <section className="max-w-[1280px] mx-auto px-4 md:px-8 py-12 md:py-20 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6 flex flex-col gap-6">
            <div className="inline-flex items-center gap-2 self-start px-3 py-1.5 rounded-full bg-light-surface-container-low border border-light-outline-variant">
              <span className="material-symbols-outlined text-light-secondary text-[16px]" aria-hidden="true">
                record_voice_over
              </span>
              <span className="text-[12px] font-medium text-light-primary">
                Voice-First · Telugu, Hindi &amp; English
              </span>
            </div>

            <h1 className="font-display text-[32px] leading-[40px] md:text-[44px] md:leading-[52px] tracking-[-0.5px] text-light-primary">
              Every Document Understood. Every Voice Heard.
            </h1>

            <p className="font-body text-[16px] leading-[26px] text-light-on-surface-variant max-w-prose">
              Janasetu AI reads government notices, scholarship forms, welfare schemes, and official letters—then explains what they mean, checks if you qualify, and speaks the answer aloud in your own language.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
              <Link
                to="/upload"
                className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 rounded-lg bg-light-secondary text-light-on-secondary text-[15px] font-semibold hover:opacity-95 transition-opacity duration-120"
              >
                <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                  upload_file
                </span>
                <span>Upload or Scan Document</span>
              </Link>
              <button
                type="button"
                disabled={loadingDemo}
                onClick={() => void handleTryDemo()}
                className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface text-[15px] font-semibold hover:bg-light-surface-container-low transition-colors duration-120 disabled:opacity-60"
              >
                <span className="material-symbols-outlined text-[22px] text-light-primary" aria-hidden="true">
                  {loadingDemo ? 'hourglass_top' : 'play_circle'}
                </span>
                <span>{loadingDemo ? 'Loading Sample…' : 'Try Sample Notice'}</span>
              </button>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-light-outline-variant">
              <div>
                <p className="font-headline text-[18px] sm:text-[22px] text-light-primary tabular-nums">
                  3 Languages
                </p>
                <p className="text-[12px] font-medium text-light-on-surface-variant">
                  Telugu, Hindi, English
                </p>
              </div>
              <div>
                <p className="font-headline text-[18px] sm:text-[22px] text-light-primary tabular-nums">
                  100% Cited
                </p>
                <p className="text-[12px] font-medium text-light-on-surface-variant">
                  Page-level proof shown
                </p>
              </div>
              <div>
                <p className="font-headline text-[18px] sm:text-[22px] text-light-primary tabular-nums">
                  Zero Jargon
                </p>
                <p className="text-[12px] font-medium text-light-on-surface-variant">
                  Plain spoken answers
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-2xl p-4 flex flex-col gap-4">
              {/* Crisp civic product preview card (replaces external hotlink so it never breaks offline) */}
              <div className="rounded-xl bg-light-surface-container-low border border-light-surface-container-high p-6 sm:p-8 space-y-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container text-[11px] font-semibold">
                    <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                      verified
                    </span>
                    Sarvam Neural Voice · te-IN
                  </span>
                  <span className="font-mono text-[11px] text-light-on-surface-variant">
                    Page 1 of 3
                  </span>
                </div>

                <div className="bg-white rounded-xl border border-light-outline-variant p-4 space-y-2.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-light-secondary">
                    Simple Telugu Explanation
                  </p>
                  <p className="text-[15px] leading-[24px] text-light-on-surface font-medium">
                    “ఈ స్కాలర్‌షిప్ నోటీసు ప్రకారం అర్హులైన విద్యార్థులకు ట్యూషన్ ఫీజు మరియు నెలవారీ సహాయం లభిస్తుంది. చివరి తేదీ: 15 మార్చి 2026.”
                  </p>
                  <div className="pt-2 border-t border-light-outline-variant/60 flex flex-wrap items-center gap-2 text-[11px] font-semibold text-light-primary">
                    <span className="px-2 py-0.5 rounded bg-light-surface-container-low">
                      Cited: Page 2
                    </span>
                    <span className="px-2 py-0.5 rounded bg-light-surface-container-low">
                      Tesseract OCR Ready
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex-1 h-2 bg-light-surface-container-highest rounded-full overflow-hidden">
                    <div className="h-full w-2/3 bg-light-secondary rounded-full" />
                  </div>
                  <span className="font-mono text-[11px] text-light-primary">
                    Pause · Ask · Continue
                  </span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-2 pb-1">
                <div className="flex items-center gap-3">
                  <span className="w-10 h-10 rounded-full bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                      volume_up
                    </span>
                  </span>
                  <div>
                    <p className="text-[15px] font-semibold text-light-on-surface">
                      Post-Matric Scholarship 2026
                    </p>
                    <p className="text-[12px] font-medium text-light-on-surface-variant">
                      Demo notice · Telugu, Hindi &amp; English voice
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleTryDemo()}
                  className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-light-secondary hover:underline min-h-[36px]"
                >
                  <span>Try demo</span>
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    arrow_forward
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Supported Languages */}
      <section
        id="languages"
        className="bg-light-surface-container-lowest border-y border-light-outline-variant py-12"
      >
        <div className="max-w-[1280px] mx-auto px-4 md:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-headline text-[26px] md:text-[28px] leading-[36px] text-light-on-surface">
                Read and listen in your language
              </h2>
              <p className="text-[14px] text-light-on-surface-variant mt-1">
                Switch between spoken and written explanations anytime without re-uploading.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-surface-container-low text-light-primary text-[12px] font-medium self-start">
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                translate
              </span>
              Male &amp; Female Natural Voices
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-light-surface border border-light-outline-variant rounded-xl p-6 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-title text-[18px] font-semibold text-light-primary">
                  తెలుగు (Telugu)
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-light-success-container text-light-on-success-container text-[12px] font-medium">
                  Voice + Text
                </span>
              </div>
              <p className="text-[14px] leading-[22px] text-light-on-surface-variant">
                “ఈ స్కాలర్‌షిప్ నోటీసు ప్రకారం మీరు సంవత్సరానికి ₹12,000 పొందవచ్చు. చివరి తేదీ 31 జనవరి 2026.”
              </p>
            </div>

            <div className="bg-light-surface border border-light-outline-variant rounded-xl p-6 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-title text-[18px] font-semibold text-light-primary">
                  हिन्दी (Hindi)
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-light-success-container text-light-on-success-container text-[12px] font-medium">
                  Voice + Text
                </span>
              </div>
              <p className="text-[14px] leading-[22px] text-light-on-surface-variant">
                “इस छात्रवृत्ति योजना के तहत पात्र छात्रों को प्रति वर्ष ₹12,000 की सहायता मिलेगी। अंतिम तिथि 31 जनवरी 2026 है।”
              </p>
            </div>

            <div className="bg-light-surface border border-light-outline-variant rounded-xl p-6 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-title text-[18px] font-semibold text-light-primary">
                  English (Simple)
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-light-success-container text-light-on-success-container text-[12px] font-medium">
                  Voice + Text
                </span>
              </div>
              <p className="text-[14px] leading-[22px] text-light-on-surface-variant">
                “This scholarship gives ₹12,000 per year to eligible students. Submit your income certificate before 31 Jan 2026.”
              </p>
            </div>
          </div>

          <p className="mt-5 text-[12px] text-light-on-surface-variant">
            Transparency note: Gondi and Lambadi currently offer experimental text/glossary assistance only — native voice playback is not yet available.
          </p>
        </div>
      </section>

      {/* Explore Features */}
      <section id="features" className="max-w-[1280px] mx-auto px-4 md:px-8 py-14 w-full">
        <div className="max-w-2xl mb-10">
          <h2 className="font-headline text-[26px] md:text-[28px] leading-[36px] text-light-on-surface">
            Everything needed to understand and act on a notice
          </h2>
          <p className="text-[14px] leading-[22px] text-light-on-surface-variant mt-2">
            Built for smartphones and desktops with large buttons, clear icons, and zero confusing legal terms.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            {
              to: '/dashboard',
              icon: 'splitscreen',
              accent: 'bg-light-surface-container-low text-light-primary',
              title: 'Side-by-Side Document Reader',
              desc: 'See the original PDF or photo on the left and a plain-language breakdown of dates, amounts, and rules on the right.',
            },
            {
              to: '/voice-assistant',
              icon: 'graphic_eq',
              accent: 'bg-light-secondary-container text-light-on-secondary-container',
              title: 'Interrupt & Ask Voice Assistant',
              desc: 'Listen to your document read aloud. Pause anytime to ask a voice question, then continue right where you left off.',
            },
            {
              to: '/eligibility',
              icon: 'verified_user',
              accent: 'bg-light-surface-container-low text-light-primary',
              title: 'Instant Eligibility & Risk Check',
              desc: 'Know which criteria you meet, which certificates are missing, and what penalties apply if a deadline is missed.',
            },
            {
              to: '/action-planner',
              icon: 'event_available',
              accent: 'bg-light-surface-container-low text-light-primary',
              title: 'Step-by-Step Action Plan',
              desc: 'Turn complicated rules into a simple checklist of certificates to gather, offices to visit, and dates on your calendar.',
            },
            {
              to: '/document-comparison',
              icon: 'compare',
              accent: 'bg-light-surface-container-low text-light-primary',
              title: 'Compare Old & New Notices',
              desc: 'Upload two government circulars to highlight every changed date, benefit amount, and eligibility rule automatically.',
            },
            {
              to: '/ask-ai',
              icon: 'fact_check',
              accent: 'bg-light-surface-container-low text-light-primary',
              title: 'Verified Page-Cited Answers',
              desc: 'Every answer links to the exact page and quote. If a document does not contain an answer, Janasetu AI tells you clearly.',
            },
          ].map((item) => (
            <Link
              key={item.title}
              to={item.to}
              className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 hover:border-light-primary transition-colors duration-120 flex flex-col gap-3"
            >
              <div className={`w-11 h-11 rounded-lg flex items-center justify-center ${item.accent}`}>
                <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                  {item.icon}
                </span>
              </div>
              <h3 className="font-title text-[18px] font-semibold text-light-on-surface">
                {item.title}
              </h3>
              <p className="text-[14px] leading-[22px] text-light-on-surface-variant">
                {item.desc}
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section
        id="how-it-works"
        className="bg-light-surface-container-low border-y border-light-outline-variant py-14"
      >
        <div className="max-w-[1280px] mx-auto px-4 md:px-8">
          <h2 className="font-headline text-[26px] md:text-[28px] text-light-on-surface mb-8">
            How it works in three simple steps
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 flex flex-col gap-3">
              <span className="material-symbols-outlined text-light-secondary text-[28px]" aria-hidden="true">
                photo_camera
              </span>
              <h3 className="font-title text-[18px] font-semibold text-light-on-surface">
                1. Upload PDF or take a photo
              </h3>
              <p className="text-[14px] leading-[22px] text-light-on-surface-variant">
                Snap multiple pages with your phone camera or upload a PDF from WhatsApp or a portal.
              </p>
            </div>
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 flex flex-col gap-3">
              <span className="material-symbols-outlined text-light-primary text-[28px]" aria-hidden="true">
                translate
              </span>
              <h3 className="font-title text-[18px] font-semibold text-light-on-surface">
                2. Read or listen in your language
              </h3>
              <p className="text-[14px] leading-[22px] text-light-on-surface-variant">
                Get an instant summary, key deadlines, and natural voice narration in Telugu, Hindi, or English.
              </p>
            </div>
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 flex flex-col gap-3">
              <span className="material-symbols-outlined text-light-secondary text-[28px]" aria-hidden="true">
                task_alt
              </span>
              <h3 className="font-title text-[18px] font-semibold text-light-on-surface">
                3. Check eligibility &amp; act on time
              </h3>
              <p className="text-[14px] leading-[22px] text-light-on-surface-variant">
                Follow a clear checklist of documents needed and spot any penalties before submitting.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Accessibility and Privacy */}
      <section id="privacy" className="max-w-[1280px] mx-auto px-4 md:px-8 py-14 w-full">
        <div className="bg-light-primary text-light-on-primary rounded-2xl p-8 md:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8 flex flex-col gap-4">
            <div className="inline-flex items-center gap-2 self-start px-3 py-1 rounded-full bg-light-primary-container text-light-on-primary text-[12px] font-medium">
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                shield
              </span>
              <span>Built for Rural Accessibility &amp; Citizen Privacy</span>
            </div>
            <h2 className="font-headline text-[26px] md:text-[28px] leading-[36px] text-light-on-primary">
              Your family documents stay private and under your control.
            </h2>
            <p className="text-[16px] leading-[26px] text-light-inverse-on-surface max-w-prose">
              Documents are processed temporarily in memory with explicit consent and never stored permanently. Large buttons, high-contrast text, and voice-first controls ensure anyone can use Janasetu AI comfortably.
            </p>
          </div>
          <div className="lg:col-span-4 flex flex-col gap-3">
            <Link
              to="/dashboard"
              className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 rounded-lg bg-light-secondary text-light-on-secondary text-[15px] font-semibold hover:opacity-95 transition-opacity duration-120"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                arrow_forward
              </span>
              <span>Launch Janasetu AI</span>
            </Link>
            <Link
              to="/settings"
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-lg border border-light-outline-variant bg-light-primary-container text-light-on-primary text-[13px] font-semibold hover:opacity-90 transition-opacity duration-120"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                accessibility_new
              </span>
              <span>Accessibility &amp; Privacy Settings</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-light-surface-container-lowest border-t border-light-outline-variant py-8">
        <div className="max-w-[1280px] mx-auto px-4 md:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2 justify-center sm:justify-start">
            <span className="font-title text-[16px] font-semibold text-light-primary">
              Janasetu AI
            </span>
            <span className="text-[14px] text-light-on-surface-variant">
              · Digital Public Infrastructure Assistant (Edvinci Hackathon 2026)
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-6 text-[13px] font-semibold text-light-on-surface-variant">
            <Link to="/dashboard" className="hover:text-light-primary">
              Dashboard
            </Link>
            <Link to="/upload" className="hover:text-light-primary">
              Upload
            </Link>
            <Link to="/voice-assistant" className="hover:text-light-primary">
              Voice Assistant
            </Link>
            <Link to="/settings" className="hover:text-light-primary">
              Settings
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
