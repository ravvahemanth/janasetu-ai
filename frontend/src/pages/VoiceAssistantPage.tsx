import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ActiveDocBar } from '../components/common/ActiveDocBar';
import { DocumentViewer } from '../components/document/DocumentViewer';
import { VoiceAssistantPanel } from '../components/voice/VoiceAssistantPanel';
import { useDocumentStore } from '../stores/documentStore';

export const VoiceAssistantPage: React.FC = () => {
  const { currentDoc } = useDocumentStore();
  const [mobilePane, setMobilePane] = useState<'assistant' | 'reader'>('assistant');

  return (
    <ActiveDocBar
      title="Voice Assistant"
      subtitle="Listen to your documents, ask questions naturally, and understand every important detail."
      requireAnalysis
    >
      {({ analysis }) =>
        analysis ? (
          <div className="flex flex-col gap-4">
            {/* Compact Stitch Document Context Bar */}
            {currentDoc && (
              <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-light-error-container text-light-on-error-container flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      {currentDoc.file_type === 'pdf' ? 'picture_as_pdf' : 'image'}
                    </span>
                  </div>
                  <span className="font-title text-sm font-semibold text-light-on-surface truncate max-w-[260px] sm:max-w-[380px]">
                    {currentDoc.filename}
                  </span>
                  <span className="text-xs text-light-on-surface-variant tabular-nums">
                    {currentDoc.page_count} {currentDoc.page_count === 1 ? 'page' : 'pages'}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-light-success-container text-light-on-success-container text-[11px] font-semibold">
                    <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                      check_circle
                    </span>
                    Analyzed
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Link
                    to="/upload"
                    className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg border border-light-outline-variant bg-light-surface text-xs font-semibold text-light-on-surface hover:bg-light-surface-container-low"
                  >
                    Change document
                  </Link>
                  <Link
                    to={`/workspace/${currentDoc.doc_id}`}
                    className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg bg-light-primary text-light-on-primary text-xs font-semibold hover:opacity-95"
                  >
                    Open document
                  </Link>
                </div>
              </section>
            )}

            {/* Mobile Assistant / Document Tabs (Assistant default) */}
            <div
              className="lg:hidden inline-flex items-center gap-1 p-1 rounded-lg bg-light-surface-container-low border border-light-outline-variant self-start"
              role="tablist"
              aria-label="Mobile view switcher"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mobilePane === 'assistant'}
                onClick={() => setMobilePane('assistant')}
                className={`px-4 py-2 min-h-[40px] rounded-md text-xs font-semibold transition-colors ${
                  mobilePane === 'assistant'
                    ? 'bg-light-primary text-light-on-primary'
                    : 'text-light-on-surface-variant'
                }`}
              >
                Assistant
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mobilePane === 'reader'}
                onClick={() => setMobilePane('reader')}
                className={`px-4 py-2 min-h-[40px] rounded-md text-xs font-semibold transition-colors ${
                  mobilePane === 'reader'
                    ? 'bg-light-primary text-light-on-primary'
                    : 'text-light-on-surface-variant'
                }`}
              >
                Document
              </button>
            </div>

            {/* Stitch 55% Assistant / 45% Document Reader Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-[55fr_45fr] gap-5 items-start">
              <div className={mobilePane === 'assistant' ? 'min-w-0 block' : 'min-w-0 hidden lg:block'}>
                <VoiceAssistantPanel analysis={analysis} />
              </div>
              <div className={mobilePane === 'reader' ? 'min-w-0 block' : 'min-w-0 hidden lg:block'}>
                <DocumentViewer />
              </div>
            </div>
          </div>
        ) : null
      }
    </ActiveDocBar>
  );
};
