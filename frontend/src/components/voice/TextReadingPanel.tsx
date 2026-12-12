import React, { useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Copy,
  Loader2,
  Send,
} from 'lucide-react';
import { useConversationStore } from '../../stores/conversationStore';
import { useDocumentStore } from '../../stores/documentStore';
import { useVoiceStore } from '../../stores/voiceStore';
import type { FullDocumentAnalysis } from '../../types';

interface Props {
  analysis: FullDocumentAnalysis;
}

type ReaderScale = 'sm' | 'md' | 'lg';

export const TextReadingPanel: React.FC<Props> = ({ analysis }) => {
  const { currentDoc, selectedLanguage, selectedDialect, setHighlightTarget } =
    useDocumentStore();
  const { messagesByDoc, asking, lastError, askQuestion, followUpsByDoc } =
    useConversationStore();
  const { setInteractionMode } = useVoiceStore();

  const [readerScale, setReaderScale] = useState<ReaderScale>('md');
  const [activeSectionIdx, setActiveSectionIdx] = useState(0);
  const [expandedAll, setExpandedAll] = useState(true);
  const [collapsedMap, setCollapsedMap] = useState<Record<number, boolean>>({});
  const [copied, setCopied] = useState(false);
  const [questionInput, setQuestionInput] = useState('');

  const docId = currentDoc?.doc_id || '';
  const messages = docId ? messagesByDoc[docId] || [] : [];
  const suggested =
    followUpsByDoc[docId]?.length
      ? followUpsByDoc[docId].slice(0, 3)
      : [
          'What documents do I need?',
          'What is the main deadline?',
          'Are there any penalties or fees?',
        ];

  const sections = analysis.sections || [];
  const safeSectionIdx = sections.length
    ? Math.min(activeSectionIdx, sections.length - 1)
    : 0;
  const readingPct = sections.length
    ? Math.round(((safeSectionIdx + 1) / sections.length) * 100)
    : 100;

  const textSizeClass =
    readerScale === 'sm'
      ? 'text-[13px] leading-[21px]'
      : readerScale === 'lg'
        ? 'text-[17px] leading-[29px]'
        : 'text-[15px] leading-[25px]';

  const handleCopy = async () => {
    const parts = [
      analysis.title,
      '',
      analysis.one_line_summary,
      '',
      analysis.simple_summary,
      ...sections.flatMap((s) => ['', `${s.section_title} (${s.page_reference})`, s.simple_explanation]),
    ];
    try {
      await navigator.clipboard.writeText(parts.join('\n'));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard fallback ignored
    }
  };

  const toggleAllSections = () => {
    const next = !expandedAll;
    setExpandedAll(next);
    const map: Record<number, boolean> = {};
    sections.forEach((_, i) => {
      map[i] = !next;
    });
    setCollapsedMap(map);
  };

  const jumpToPage = (pageRef?: string | null, excerpt?: string | null) => {
    if (!pageRef) return;
    const match = pageRef.match(/\d+/);
    if (match) {
      setHighlightTarget({
        pageNumber: parseInt(match[0], 10),
        excerpt: excerpt || '',
      });
    }
  };

  const handleAsk = async (q: string) => {
    const cleaned = q.trim();
    if (!cleaned || !docId || asking) return;
    setQuestionInput('');
    const res = await askQuestion({
      docId,
      question: cleaned,
      language: selectedLanguage,
      dialect: selectedDialect || undefined,
      isVoice: false,
    });
    if (res?.citations?.length) {
      setHighlightTarget({
        pageNumber: res.citations[0].page_number,
        paragraphIndex: res.citations[0].paragraph_index,
        excerpt: res.citations[0].excerpt,
      });
    }
  };

  return (
    <div className="space-y-4">
      {/* Text Mode Header Card */}
      <div className="bg-white rounded-2xl border border-light-outline-variant p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-light-surface-container-low border border-light-surface-container-high text-light-secondary flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-[18px] text-light-primary leading-tight">
                  Text Reading Assistant
                </h2>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container">
                  Text Mode Active
                </span>
              </div>
              <p className="text-[12px] text-light-on-surface-variant mt-0.5">
                Ready to Read · {analysis.detected_language} document · Showing {analysis.language.toUpperCase()} explanation
              </p>
            </div>
          </div>

          {/* Clear Mode Switcher */}
          <div
            className="inline-flex items-center bg-light-surface-container-low border border-light-outline-variant rounded-lg p-1 text-xs"
            role="group"
            aria-label="Assistant mode"
          >
            <button
              type="button"
              onClick={() => setInteractionMode('voice')}
              className="px-3 py-1.5 rounded-md font-semibold text-light-on-surface-variant hover:text-light-primary transition-colors min-h-[34px]"
            >
              Voice Mode
            </button>
            <button
              type="button"
              aria-pressed="true"
              className="px-3 py-1.5 rounded-md font-semibold bg-light-primary text-white min-h-[34px]"
            >
              Text Mode
            </button>
          </div>
        </div>

        {/* Reading Controls Toolbar */}
        <div className="pt-3 border-t border-light-outline-variant/60 flex flex-wrap items-center justify-between gap-2.5">
          <div className="inline-flex items-center gap-1 bg-light-surface border border-light-outline-variant rounded-lg p-0.5">
            {(
              [
                { id: 'sm', label: 'A-', title: 'Smaller text' },
                { id: 'md', label: 'A', title: 'Default text' },
                { id: 'lg', label: 'A+', title: 'Larger text' },
              ] as const
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                title={btn.title}
                onClick={() => setReaderScale(btn.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold min-h-[32px] transition-colors ${
                  readerScale === btn.id
                    ? 'bg-light-primary text-white'
                    : 'text-light-on-surface-variant hover:bg-light-surface-container-low'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg border border-light-outline-variant bg-white hover:bg-light-surface-container-low text-xs font-semibold text-light-primary"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-light-secondary" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy Explanation'}
            </button>

            {sections.length > 0 && (
              <button
                type="button"
                onClick={toggleAllSections}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg border border-light-outline-variant bg-white hover:bg-light-surface-container-low text-xs font-semibold text-light-primary"
              >
                {expandedAll ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
                {expandedAll ? 'Collapse All' : 'Expand All'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Readable Explanation Card */}
      <article className="bg-white rounded-2xl border border-light-outline-variant p-5 sm:p-6 space-y-4">
        <div className="space-y-2">
          <h3 className="font-display text-[20px] text-light-primary leading-snug">
            {analysis.title}
          </h3>
          {analysis.one_line_summary && (
            <p className="rounded-xl bg-light-surface-container-low border border-light-surface-container-high px-4 py-3 text-light-primary font-medium text-[14px] leading-[22px]">
              {analysis.one_line_summary}
            </p>
          )}
        </div>

        <p className={`text-light-on-surface whitespace-pre-wrap ${textSizeClass}`}>
          {analysis.simple_summary}
        </p>

        {/* Key Extracted Dates & Amounts */}
        {(analysis.important_dates.length > 0 || analysis.important_amounts.length > 0) && (
          <div className="pt-3 border-t border-light-outline-variant/60 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {analysis.important_dates.slice(0, 4).map((d, i) => (
              <div
                key={`d-${i}`}
                className="rounded-lg bg-light-surface border border-light-outline-variant px-3 py-2 flex items-start justify-between gap-2 text-xs"
              >
                <div>
                  <span className="font-semibold text-light-primary block">{d.label}</span>
                  <span className="font-mono text-light-on-surface-variant">{d.value}</span>
                </div>
                {d.page_reference && (
                  <button
                    type="button"
                    onClick={() => jumpToPage(d.page_reference, d.value)}
                    className="font-mono text-[11px] text-light-secondary hover:underline shrink-0"
                  >
                    {d.page_reference}
                  </button>
                )}
              </div>
            ))}
            {analysis.important_amounts.slice(0, 4).map((a, i) => (
              <div
                key={`a-${i}`}
                className="rounded-lg bg-light-surface border border-light-outline-variant px-3 py-2 flex items-start justify-between gap-2 text-xs"
              >
                <div>
                  <span className="font-semibold text-light-primary block">{a.label}</span>
                  <span className="font-mono text-light-secondary">{a.value}</span>
                </div>
                {a.page_reference && (
                  <button
                    type="button"
                    onClick={() => jumpToPage(a.page_reference, a.value)}
                    className="font-mono text-[11px] text-light-secondary hover:underline shrink-0"
                  >
                    {a.page_reference}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </article>

      {/* Section-by-Section Reader with Navigation & Progress */}
      {sections.length > 0 && (
        <div className="bg-white rounded-2xl border border-light-outline-variant p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-semibold text-[15px] text-light-primary">
                Section Navigation
              </h3>
              <p className="text-[12px] font-mono text-light-on-surface-variant">
                Section {safeSectionIdx + 1} of {sections.length} · {readingPct}% viewed
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safeSectionIdx <= 0}
                onClick={() => {
                  const next = Math.max(0, safeSectionIdx - 1);
                  setActiveSectionIdx(next);
                  setCollapsedMap((m) => ({ ...m, [next]: false }));
                  jumpToPage(sections[next].page_reference, sections[next].original_excerpt);
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[36px] rounded-lg border border-light-outline-variant bg-white hover:bg-light-surface-container-low text-xs font-semibold text-light-primary disabled:opacity-40"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Previous
              </button>
              <button
                type="button"
                disabled={safeSectionIdx >= sections.length - 1}
                onClick={() => {
                  const next = Math.min(sections.length - 1, safeSectionIdx + 1);
                  setActiveSectionIdx(next);
                  setCollapsedMap((m) => ({ ...m, [next]: false }));
                  jumpToPage(sections[next].page_reference, sections[next].original_excerpt);
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[36px] rounded-lg border border-light-outline-variant bg-white hover:bg-light-surface-container-low text-xs font-semibold text-light-primary disabled:opacity-40"
              >
                Next
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="h-1.5 bg-light-surface-container-low rounded-full overflow-hidden">
            <div
              className="h-full bg-light-secondary transition-all duration-200"
              style={{ width: `${readingPct}%` }}
            />
          </div>

          <div className="space-y-3">
            {sections.map((sec, idx) => {
              const isSelected = idx === safeSectionIdx;
              const isCollapsed = Boolean(collapsedMap[idx]);
              return (
                <div
                  key={`${sec.section_title}-${idx}`}
                  className={`rounded-xl border transition-colors ${
                    isSelected
                      ? 'border-light-secondary bg-light-surface-container-low/50'
                      : 'border-light-outline-variant bg-light-surface/40'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSectionIdx(idx);
                      setCollapsedMap((m) => ({ ...m, [idx]: !m[idx] }));
                    }}
                    className="w-full px-4 py-3 flex items-center justify-between gap-2 text-left"
                  >
                    <span className="font-semibold text-[14px] text-light-primary">
                      {idx + 1}. {sec.section_title}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        onClick={(e) => {
                          e.stopPropagation();
                          jumpToPage(sec.page_reference, sec.original_excerpt);
                        }}
                        className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white border border-light-outline-variant text-light-secondary hover:border-light-secondary"
                      >
                        {sec.page_reference}
                      </span>
                      {isCollapsed ? (
                        <ChevronDown className="w-4 h-4 text-light-on-surface-variant" />
                      ) : (
                        <ChevronUp className="w-4 h-4 text-light-on-surface-variant" />
                      )}
                    </div>
                  </button>

                  {!isCollapsed && (
                    <div className="px-4 pb-4 space-y-2">
                      <p className={`text-light-on-surface ${textSizeClass}`}>
                        {sec.simple_explanation}
                      </p>
                      {sec.key_points.length > 0 && (
                        <ul className="list-disc pl-5 space-y-1 text-[13px] text-light-on-surface-variant">
                          {sec.key_points.map((pt, j) => (
                            <li key={j}>{pt}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Typed Question Interaction (No microphone button in Text Mode) */}
      <div className="bg-white rounded-2xl border border-light-outline-variant p-5 space-y-4">
        <div>
          <h3 className="font-semibold text-[15px] text-light-primary">
            Ask a Typed Question
          </h3>
          <p className="text-[12px] text-light-on-surface-variant mt-0.5">
            Answers are grounded strictly in this document with exact page references.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {suggested.map((q) => (
            <button
              key={q}
              type="button"
              disabled={asking}
              onClick={() => void handleAsk(q)}
              className="px-3.5 py-2 min-h-[38px] rounded-full border border-light-outline-variant bg-light-surface hover:bg-light-surface-container-low text-xs font-semibold text-light-primary disabled:opacity-50"
            >
              {q}
            </button>
          ))}
        </div>

        {messages.length > 0 && (
          <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
            {messages.map((m) => (
              <div
                key={m.id}
                className={
                  m.role === 'user'
                    ? 'ml-8 rounded-lg bg-light-primary text-white px-4 py-3 text-[14px]'
                    : !m.found_in_document
                      ? 'mr-4 rounded-lg bg-light-warning-container border border-light-warning px-4 py-3 text-[14px] text-light-on-warning-container'
                      : 'mr-4 rounded-lg bg-light-surface border border-light-outline-variant px-4 py-3 text-[14px] text-light-on-surface'
                }
              >
                <p className="text-[10px] font-semibold uppercase opacity-75 mb-1">
                  {m.role === 'user'
                    ? 'You'
                    : !m.found_in_document
                      ? 'Not Mentioned in This Document'
                      : 'Janasetu AI · Evidence Answer'}
                </p>
                <p className="leading-relaxed whitespace-pre-wrap">{m.content}</p>
                {m.role === 'assistant' && m.citations?.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-light-outline-variant/50 flex flex-wrap gap-1.5">
                    {m.citations.slice(0, 3).map((cit, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() =>
                          setHighlightTarget({
                            pageNumber: cit.page_number,
                            paragraphIndex: cit.paragraph_index,
                            excerpt: cit.excerpt,
                          })
                        }
                        className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white border border-light-outline-variant text-light-primary hover:border-light-secondary"
                      >
                        Source: Page {cit.page_number}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {lastError && (
          <p className="text-xs font-medium text-light-error bg-light-error-container/60 border border-light-error/30 rounded-lg px-3.5 py-2.5">
            {lastError}
          </p>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleAsk(questionInput);
          }}
          className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
        >
          <input
            type="text"
            value={questionInput}
            disabled={asking}
            onChange={(e) => setQuestionInput(e.target.value)}
            placeholder="Type your question about this document…"
            className="flex-1 min-h-[44px] rounded-lg border border-light-outline-variant bg-light-surface px-4 py-2 text-[14px] text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
          />
          <button
            type="submit"
            disabled={asking || !questionInput.trim()}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2 rounded-lg bg-light-secondary hover:opacity-95 text-white font-semibold text-sm disabled:opacity-50"
          >
            {asking ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            <span>Ask</span>
          </button>
        </form>
      </div>
    </div>
  );
};
