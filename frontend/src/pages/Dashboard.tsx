import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LanguageSelector } from '../components/common/LanguageSelector';
import { StatusBanner } from '../components/common/StatusBanner';
import { CameraScannerModal } from '../components/upload/CameraScannerModal';
import { useConversationStore } from '../stores/conversationStore';
import { useDocumentStore } from '../stores/documentStore';

export const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const {
    documents,
    health,
    fetchDocuments,
    deleteDocument,
    uploadScannedPages,
    loadSample,
    error,
    clearError,
  } = useDocumentStore();
  const { recentConversations, fetchRecentConversations } = useConversationStore();

  const [scannerOpen, setScannerOpen] = useState(false);
  const [consent, setConsent] = useState(false);
  const [loadingSample, setLoadingSample] = useState<string | null>(null);

  useEffect(() => {
    void fetchDocuments();
    void fetchRecentConversations();
  }, [fetchDocuments, fetchRecentConversations]);

  const handleLoadDemo = async (variant: 'v1' | 'rental' | 'trilingual' = 'v1') => {
    setLoadingSample(variant);
    try {
      const doc = await loadSample(variant);
      navigate(`/workspace/${doc.doc_id}`);
    } finally {
      setLoadingSample(null);
    }
  };

  return (
    <div className="p-4 md:p-8 max-w-[1180px] mx-auto space-y-8">
      {/* Welcome Header (exact Stitch dashboard/code.html structure, real state) */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-[26px] md:text-[28px] leading-[36px] text-light-on-surface">
            Your Document Dashboard
          </h1>
          <p className="text-[14px] text-light-on-surface-variant mt-1">
            Upload, scan, and listen to official notices in Telugu, Hindi, English, Gujarati, or Bhili.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <LanguageSelector />
          <Link
            to="/voice-assistant"
            className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-lg bg-light-primary text-light-on-primary text-[13px] font-semibold hover:bg-light-primary-container transition-colors duration-120"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              mic
            </span>
            <span>Voice Help</span>
          </Link>
        </div>
      </section>

      {health && !health.gemini_configured && (
        <StatusBanner
          variant="warning"
          title="Gemini API key not configured on backend"
          message="Upload, OCR, preview, and search work. Add GEMINI_API_KEY in backend/.env to enable AI summaries, Q&A, eligibility checks, and comparison."
          actionLink={{ label: 'View setup instructions →', to: '/settings' }}
        />
      )}

      {error && <StatusBanner variant="error" message={error} onDismiss={clearError} />}

      {/* Primary Action Cards: Upload & Camera Scanner (exact Stitch layout) */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 flex flex-col justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[26px]" aria-hidden="true">
                upload_file
              </span>
            </div>
            <div>
              <h2 className="font-title text-[18px] font-semibold text-light-on-surface">
                Upload a Document
              </h2>
              <p className="text-[14px] text-light-on-surface-variant mt-1">
                Upload PDF notices, scholarship letters, bank forms, or scanned images (JPG/PNG).
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              to="/upload"
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-lg bg-light-secondary text-light-on-secondary text-[14px] font-semibold hover:opacity-95 transition-opacity"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                add_circle
              </span>
              <span>Upload PDF or File</span>
            </Link>
            <button
              type="button"
              disabled={loadingSample !== null}
              onClick={() => void handleLoadDemo('v1')}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2.5 rounded-lg border border-light-outline-variant bg-light-surface text-light-primary text-[13px] font-semibold hover:bg-light-surface-container-low disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                play_circle
              </span>
              <span>{loadingSample === 'v1' ? 'Loading…' : 'Try Demo Notice'}</span>
            </button>
          </div>
        </article>

        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 flex flex-col justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-light-surface-container-low text-light-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[26px]" aria-hidden="true">
                photo_camera
              </span>
            </div>
            <div>
              <h2 className="font-title text-[18px] font-semibold text-light-on-surface">
                Scan with Camera
              </h2>
              <p className="text-[14px] text-light-on-surface-variant mt-1">
                Capture one or more pages directly with your camera. Built-in OCR extracts English, Hindi &amp; Telugu text.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setScannerOpen(true)}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-lg bg-light-primary text-light-on-primary text-[14px] font-semibold hover:bg-light-primary-container transition-colors"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                document_scanner
              </span>
              <span>Open Live Scanner</span>
            </button>
          </div>
        </article>
      </section>

      {/* Try Demo Documents */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-title text-[16px] font-semibold text-light-on-surface">
            Try Sample Demo Documents
          </h2>
          <span className="text-[12px] text-light-on-surface-variant">
            One-click synthetic PDFs to test analysis, risk alerts &amp; multilingual Q&amp;A
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              variant: 'v1' as const,
              icon: 'school',
              badge: 'Scholarship · 3 Pages',
              title: 'Tribal Scholarship Notice',
              desc: 'Eligibility rules, DBT deadlines, income limits, and required certificates.',
            },
            {
              variant: 'rental' as const,
              icon: 'home_work',
              badge: 'Legal / Contract · 2 Pages',
              title: 'Residential Rental Agreement',
              desc: 'Rent terms, ₹90,000 deposit, lock-in period, unannounced entry & penalty clauses.',
            },
            {
              variant: 'trilingual' as const,
              icon: 'translate',
              badge: 'EN · తెలుగు · हिन्दी · 2 Pages',
              title: 'Trilingual Welfare Notice',
              desc: 'Official circular in English, Telugu, and Hindi with e-KYC deadline & helpline.',
            },
          ].map((sample) => (
            <button
              key={sample.variant}
              type="button"
              disabled={loadingSample !== null}
              onClick={() => void handleLoadDemo(sample.variant)}
              className="text-left bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-5 flex flex-col justify-between gap-3 hover:border-light-secondary transition-colors disabled:opacity-60"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="w-9 h-9 rounded-lg bg-light-surface-container-low text-light-primary flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                      {sample.icon}
                    </span>
                  </div>
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container">
                    {sample.badge}
                  </span>
                </div>
                <h3 className="font-title text-[15px] font-semibold text-light-on-surface">
                  {sample.title}
                </h3>
                <p className="text-[12.5px] leading-[19px] text-light-on-surface-variant">
                  {sample.desc}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-light-secondary">
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  {loadingSample === sample.variant ? 'hourglass_top' : 'play_circle'}
                </span>
                <span>{loadingSample === sample.variant ? 'Loading…' : 'Open Demo'}</span>
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Quick Access AI Tools */}
      <section className="space-y-3">
        <h2 className="font-title text-[16px] font-semibold text-light-on-surface">
          Quick AI Tools
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { to: '/voice-assistant', label: 'Voice AI', icon: 'graphic_eq' },
            { to: '/ask-ai', label: 'Ask AI', icon: 'forum' },
            { to: '/eligibility', label: 'Eligibility', icon: 'verified_user' },
            { to: '/action-planner', label: 'Action Plan', icon: 'event_available' },
            { to: '/risk-analysis', label: 'Risk Alerts', icon: 'gpp_maybe' },
            { to: '/document-comparison', label: 'Compare Docs', icon: 'compare' },
          ].map((tool) => (
            <Link
              key={tool.to}
              to={tool.to}
              className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-4 flex flex-col items-start gap-2 hover:border-light-secondary transition-colors min-h-[84px]"
            >
              <span className="material-symbols-outlined text-light-secondary text-[22px]" aria-hidden="true">
                {tool.icon}
              </span>
              <span className="text-[13px] font-semibold text-light-primary">
                {tool.label}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Recent Documents & Recent Activity */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-title text-[18px] font-semibold text-light-on-surface">
              Recent Session Documents
            </h2>
            <span className="font-mono text-[12px] text-light-on-surface-variant">
              {documents.length} active
            </span>
          </div>

          {documents.length === 0 ? (
            <div className="rounded-xl bg-light-surface-container-low border border-light-surface-container-high p-8 text-center space-y-2">
              <span className="material-symbols-outlined text-[32px] text-light-on-surface-variant" aria-hidden="true">
                folder_open
              </span>
              <p className="text-[14px] font-semibold text-light-primary">
                No documents uploaded in this session yet
              </p>
              <p className="text-[13px] text-light-on-surface-variant">
                Upload a PDF/photo or click <strong>Try Demo Notice</strong> above to start.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {documents.map((doc) => (
                <div
                  key={doc.doc_id}
                  className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-light-surface border border-light-outline-variant hover:border-light-primary transition-colors"
                >
                  <div className="min-w-0 flex-1 flex items-start gap-3">
                    <div className="w-10 h-10 rounded-lg bg-light-surface-container-low text-light-primary flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                        description
                      </span>
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/workspace/${doc.doc_id}`}
                          className="font-semibold text-[14px] text-light-primary hover:text-light-secondary truncate"
                        >
                          {doc.filename}
                        </Link>
                        {doc.is_sample && (
                          <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container">
                            Demo
                          </span>
                        )}
                      </div>
                      <p className="text-[12px] text-light-on-surface-variant mt-0.5">
                        {doc.document_type} · {doc.page_count} page(s) · {doc.detected_language}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      to={`/workspace/${doc.doc_id}`}
                      className="inline-flex items-center gap-1 px-3.5 py-2 min-h-[40px] rounded-lg bg-light-secondary text-light-on-secondary text-[13px] font-semibold hover:opacity-95"
                    >
                      Open
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        arrow_forward
                      </span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => void deleteDocument(doc.doc_id)}
                      className="w-10 h-10 inline-flex items-center justify-center rounded-lg text-light-on-surface-variant hover:text-light-error hover:bg-light-error-container/60 transition-colors"
                      title="Delete document from session"
                      aria-label={`Delete ${doc.filename}`}
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        delete
                      </span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-4 bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 space-y-4">
          <h2 className="font-title text-[18px] font-semibold text-light-on-surface">
            Recent Conversations
          </h2>

          {recentConversations.length === 0 ? (
            <p className="text-[13px] text-light-on-surface-variant">
              Ask questions about any document in Ask AI or Voice Assistant to see your session history here.
            </p>
          ) : (
            <div className="space-y-3">
              {recentConversations.slice(0, 5).map((conv) => (
                <Link
                  key={conv.conversation_id}
                  to={`/workspace/${conv.doc_id}`}
                  className="block p-3.5 rounded-xl bg-light-surface border border-light-outline-variant hover:border-light-secondary transition-colors"
                >
                  <p className="text-[13px] font-semibold text-light-primary truncate">
                    {conv.document_name}
                  </p>
                  <p className="text-[12px] text-light-on-surface-variant line-clamp-2 mt-1">
                    {conv.last_message}
                  </p>
                  <p className="text-[11px] font-mono text-light-on-surface-variant/80 mt-1.5">
                    {conv.message_count} messages
                  </p>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      <CameraScannerModal
        open={scannerOpen}
        consent={consent}
        onConsentChange={setConsent}
        onClose={() => setScannerOpen(false)}
        onUploadPages={async (files, givenConsent) => {
          const doc = await uploadScannedPages(files, givenConsent, 'Scanned_Document');
          navigate(`/workspace/${doc.doc_id}`);
        }}
      />
    </div>
  );
};
