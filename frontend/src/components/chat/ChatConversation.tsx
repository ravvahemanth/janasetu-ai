import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useActionPlanStore } from '../../stores/actionPlanStore';
import { useDocumentStore } from '../../stores/documentStore';
import { useVoiceStore } from '../../stores/voiceStore';
import type { ChatMessage } from '../../types';

interface Props {
  docId: string;
  pageCount: number;
  messages: ChatMessage[];
  asking: boolean;
  error: string | null;
  answerLanguage: 'en' | 'te' | 'hi';
}

export const ChatConversation: React.FC<Props> = ({
  docId,
  pageCount,
  messages,
  asking,
  error,
  answerLanguage,
}) => {
  const navigate = useNavigate();
  const { currentDoc, setHighlightTarget } = useDocumentStore();
  const { speakAnswer, stopAll, assistantState, synthesizing } = useVoiceStore();
  const { addTask } = useActionPlanStore();
  const [addedIds, setAddedIds] = useState<Record<string, boolean>>({});
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, asking]);

  const handleOpenCitation = (pageNumber: number, paragraphIndex: number, excerpt: string) => {
    setHighlightTarget({ pageNumber, paragraphIndex, excerpt });
    navigate(`/workspace/${docId}`);
  };

  const readLabel =
    answerLanguage === 'te'
      ? 'Read aloud in Telugu'
      : answerLanguage === 'hi'
        ? 'Read aloud in Hindi'
        : 'Read aloud';

  if (messages.length === 0 && !asking && !error) {
    return (
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-8 text-center space-y-2">
        <span
          className="material-symbols-outlined text-[32px] text-light-secondary"
          aria-hidden="true"
        >
          forum
        </span>
        <h2 className="font-title text-[16px] font-semibold text-light-primary">
          Ask anything about this document
        </h2>
        <p className="text-[13px] text-light-on-surface-variant max-w-md mx-auto">
          Tap a suggested question above, type below, or use Speak. Janasetu AI answers strictly from the uploaded document with exact page proof.
        </p>
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-5" aria-live="polite">
      {messages.map((m) => {
        if (m.role === 'user') {
          return (
            <div key={m.id} className="flex justify-end">
              <div className="max-w-xl bg-light-primary text-light-on-primary rounded-lg px-5 py-3.5">
                {m.is_voice && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-light-secondary-container mb-1">
                    <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                      mic
                    </span>
                    Spoken Question
                  </span>
                )}
                <p className="text-[14px] leading-[22px] whitespace-pre-wrap">{m.content}</p>
              </div>
            </div>
          );
        }

        // Not Mentioned Warning Card (exact Stitch design)
        if (!m.found_in_document) {
          return (
            <article
              key={m.id}
              className="bg-light-warning-container border border-light-warning rounded-lg p-6 flex flex-col gap-3 max-w-2xl"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-light-on-warning-container">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    info
                  </span>
                  <span className="text-[15px] font-semibold">
                    Not Mentioned in This Document
                  </span>
                </div>
                <span className="font-mono text-[12px]">
                  {pageCount} / {pageCount} pages checked
                </span>
              </div>
              <p className="text-[14px] leading-[22px] text-light-on-warning-container whitespace-pre-wrap">
                {m.content}
              </p>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => speakAnswer(m.content, m.language || answerLanguage)}
                  className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-light-on-warning-container hover:underline min-h-[36px]"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    volume_up
                  </span>
                  <span>{readLabel}</span>
                </button>
              </div>
            </article>
          );
        }

        const primaryCitation = m.citations?.[0];

        return (
          <article
            key={m.id}
            className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 flex flex-col gap-4 max-w-2xl"
          >
            {/* Header Row */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className="material-symbols-outlined text-light-secondary text-[20px]"
                  aria-hidden="true"
                >
                  verified
                </span>
                <span className="text-[13px] font-semibold text-light-on-surface">
                  Janasetu AI · Verified Answer
                </span>
              </div>

              {primaryCitation && (
                <button
                  type="button"
                  onClick={() =>
                    handleOpenCitation(
                      primaryCitation.page_number,
                      primaryCitation.paragraph_index,
                      primaryCitation.excerpt
                    )
                  }
                  className="px-2.5 py-0.5 rounded-full bg-light-surface-container-low border border-light-outline-variant font-mono text-[12px] text-light-primary hover:border-light-primary transition-colors"
                >
                  Source: Page {primaryCitation.page_number}
                </button>
              )}
            </div>

            {/* Answer Text */}
            <p className="text-[16px] leading-[26px] text-light-on-surface whitespace-pre-wrap">
              {m.content}
            </p>

            {/* Evidence Box (real quotation only — never invented) */}
            {primaryCitation && primaryCitation.excerpt && (
              <div className="bg-light-surface-container-low border border-light-outline-variant rounded-lg p-3.5 flex flex-col gap-1.5">
                <span className="text-[12px] font-medium text-light-on-surface-variant">
                  Original Document Evidence (Page {primaryCitation.page_number}, Para{' '}
                  {primaryCitation.paragraph_index + 1}):
                </span>
                <p className="font-mono text-[13px] leading-[20px] text-light-on-surface">
                  “{primaryCitation.excerpt}”
                </p>
              </div>
            )}

            {/* Additional citations pills if more than 1 */}
            {m.citations && m.citations.length > 1 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-medium text-light-on-surface-variant mr-1">
                  Also referenced:
                </span>
                {m.citations.slice(1, 4).map((cit, idx) => (
                  <button
                    key={`${m.id}-cit-${idx}`}
                    type="button"
                    onClick={() =>
                      handleOpenCitation(cit.page_number, cit.paragraph_index, cit.excerpt)
                    }
                    className="px-2 py-0.5 rounded-full bg-white border border-light-outline-variant font-mono text-[11px] text-light-primary hover:border-light-primary"
                  >
                    Page {cit.page_number}
                  </button>
                ))}
              </div>
            )}

            {/* Action Links */}
            <div className="flex flex-wrap items-center gap-4 pt-1">
              {assistantState === 'ANSWERING' || synthesizing ? (
                <button
                  type="button"
                  onClick={stopAll}
                  className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-light-error hover:underline min-h-[36px]"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    stop_circle
                  </span>
                  <span>Stop audio</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => speakAnswer(m.content, m.language || answerLanguage)}
                  className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-light-secondary hover:underline min-h-[36px]"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    volume_up
                  </span>
                  <span>{readLabel}</span>
                </button>
              )}

              {addedIds[m.id] ? (
                <Link
                  to="/action-planner"
                  className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-light-success hover:underline min-h-[36px]"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    check_circle
                  </span>
                  <span>Added to Action Plan →</span>
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    const snippet = m.content.trim().slice(0, 80);
                    addTask({
                      title: snippet.length < m.content.trim().length ? `${snippet}…` : snippet,
                      description: m.content.trim(),
                      dueDate: '',
                      priority: 'medium',
                      category: 'application',
                      docId: currentDoc?.doc_id,
                      docName: currentDoc?.filename,
                      sourcePage: primaryCitation ? `Page ${primaryCitation.page_number}` : undefined,
                      origin: 'ai_chat',
                    });
                    setAddedIds((prev) => ({ ...prev, [m.id]: true }));
                  }}
                  className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-light-primary hover:underline min-h-[36px]"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    checklist
                  </span>
                  <span>Add to Action Plan</span>
                </button>
              )}
            </div>
          </article>
        );
      })}

      {asking && (
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg px-5 py-4 max-w-md flex items-center gap-3 text-[13px] font-medium text-light-primary">
          <span className="material-symbols-outlined text-light-secondary animate-spin text-[20px]" aria-hidden="true">
            progress_activity
          </span>
          <span>Searching document pages and checking evidence…</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="bg-light-error-container border border-light-error/40 rounded-lg px-5 py-4 max-w-2xl text-[13px] text-light-on-error-container flex items-start gap-2.5"
        >
          <span className="material-symbols-outlined text-[20px] shrink-0" aria-hidden="true">
            error
          </span>
          <span>{error}</span>
        </div>
      )}

      <div ref={endRef} />
    </section>
  );
};
