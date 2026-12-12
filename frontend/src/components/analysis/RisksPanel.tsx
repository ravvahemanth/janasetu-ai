import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDocumentStore } from '../../stores/documentStore';
import { useVoiceStore } from '../../stores/voiceStore';
import { useActionPlanStore } from '../../stores/actionPlanStore';
import type { FullDocumentAnalysis, RiskItem } from '../../types';

interface Props {
  analysis: FullDocumentAnalysis;
}

type SeverityFilter = 'all' | 'high' | 'medium' | 'low';

const SEVERITY_RANK: Record<RiskItem['severity'], number> = {
  high: 0,
  medium: 1,
  low: 2,
};

const LANGUAGE_LABELS: Record<string, string> = {
  en: 'English',
  te: 'Telugu',
  hi: 'Hindi',
};

function parsePageNumber(ref?: string | null): number | null {
  if (!ref) return null;
  const match = ref.match(/\d+/);
  return match ? parseInt(match[0], 10) : null;
}

function getSeverityMeta(severity: RiskItem['severity']) {
  switch (severity) {
    case 'high':
      return {
        label: 'High Risk',
        meaning: 'Important issue requiring attention',
        icon: 'warning',
        cardBorder: 'border-light-error',
        headerColor: 'text-light-error',
        badgeClass: 'bg-light-error-container text-light-on-error-container',
      };
    case 'medium':
      return {
        label: 'Medium Warning',
        meaning: 'Issue that should be reviewed',
        icon: 'schedule',
        cardBorder: 'border-light-outline-variant',
        headerColor: 'text-light-warning',
        badgeClass: 'bg-light-warning-container text-light-on-warning-container',
      };
    default:
      return {
        label: 'Low / Obligation',
        meaning: 'Issue that may require monitoring',
        icon: 'assignment_turned_in',
        cardBorder: 'border-light-outline-variant',
        headerColor: 'text-light-primary',
        badgeClass: 'bg-light-surface-container-low text-light-primary',
      };
  }
}

export const RisksPanel: React.FC<Props> = ({ analysis }) => {
  const navigate = useNavigate();
  const { currentDoc, selectedLanguage, setHighlightTarget } = useDocumentStore();
  const { speakAnswer } = useVoiceStore();
  const { addTask, customTasks } = useActionPlanStore();

  const [filter, setFilter] = useState<SeverityFilter>('all');
  const [addedNotice, setAddedNotice] = useState<Record<string, 'added' | 'exists'>>({});

  const counts = useMemo(() => {
    const high = analysis.risks.filter((r) => r.severity === 'high').length;
    const medium = analysis.risks.filter((r) => r.severity === 'medium').length;
    const low = analysis.risks.filter((r) => r.severity === 'low').length;
    return { total: analysis.risks.length, high, medium, low };
  }, [analysis.risks]);

  const filteredRisks = useMemo(() => {
    const list =
      filter === 'all'
        ? [...analysis.risks]
        : analysis.risks.filter((r) => r.severity === filter);
    return list.sort((a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity]);
  }, [analysis.risks, filter]);

  const langLabel = LANGUAGE_LABELS[selectedLanguage] || 'Selected Language';

  const handleHearWarnings = () => {
    if (filteredRisks.length === 0) {
      speakAnswer('No risks or penalty clauses match the current view.', selectedLanguage);
      return;
    }
    const top = filteredRisks.slice(0, 5);
    const summary = top
      .map(
        (r, i) =>
          `${i + 1}. ${r.severity.toUpperCase()} risk: ${r.title}. ${r.explanation}${
            r.potential_consequence ? ` Possible consequence: ${r.potential_consequence}.` : ''
          }`
      )
      .join(' ');
    const lead = `Found ${counts.total} risks in ${currentDoc?.filename || 'this document'}: ${counts.high} high, ${counts.medium} medium, and ${counts.low} low. `;
    speakAnswer(lead + summary, selectedLanguage);
  };

  const handleOpenSource = (risk: RiskItem) => {
    const pageNum = parsePageNumber(risk.page_reference);
    if (pageNum) {
      setHighlightTarget({
        pageNumber: pageNum,
        excerpt: risk.source_excerpt || risk.title,
      });
    }
    if (currentDoc?.doc_id) {
      navigate(`/workspace/${currentDoc.doc_id}`);
    }
  };

  const handleAddToActionPlan = (risk: RiskItem) => {
    const title = `Review risk: ${risk.title}`;
    const result = addTask({
      title,
      description: [
        risk.explanation,
        risk.potential_consequence ? `Possible consequence: ${risk.potential_consequence}` : '',
        risk.source_excerpt ? `Document quote: "${risk.source_excerpt}"` : '',
      ]
        .filter(Boolean)
        .join('\n\n'),
      dueDate: '',
      priority: risk.severity,
      category: `Risk: ${risk.category.replace('_', ' ')}`,
      docId: currentDoc?.doc_id,
      docName: currentDoc?.filename,
      sourcePage: risk.page_reference || undefined,
      origin: 'ai_chat',
    });
    setAddedNotice((prev) => ({
      ...prev,
      [risk.id]: result.added ? 'added' : 'exists',
    }));
  };

  const isRiskInActionPlan = (risk: RiskItem) => {
    if (addedNotice[risk.id]) return true;
    const expected = `review risk: ${risk.title}`.trim().toLowerCase();
    return customTasks.some(
      (t) =>
        t.title.trim().toLowerCase() === expected &&
        (t.docId || '') === (currentDoc?.doc_id || '')
    );
  };

  const filterOptions: Array<{ id: SeverityFilter; label: string; count: number }> = [
    { id: 'all', label: 'All', count: counts.total },
    { id: 'high', label: 'High', count: counts.high },
    { id: 'medium', label: 'Medium', count: counts.medium },
    { id: 'low', label: 'Low', count: counts.low },
  ];

  return (
    <div className="max-w-[1040px] flex flex-col gap-6">
      {/* Stitch Header */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-[26px] md:text-[28px] leading-tight text-light-on-surface">
            Risk &amp; Penalty Analysis
          </h1>
          <p className="text-sm text-light-on-surface-variant mt-1">
            Important rules, financial risks, and conditions identified in{' '}
            <span className="font-medium text-light-on-surface">
              {currentDoc?.filename || 'this document'}
            </span>
            .
          </p>
        </div>
        <button
          type="button"
          onClick={handleHearWarnings}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-lg bg-light-secondary text-light-on-secondary text-sm font-semibold hover:opacity-90 transition-opacity self-start sm:self-auto"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            volume_up
          </span>
          <span>Hear Warnings in {langLabel}</span>
        </button>
      </header>

      {/* Disclaimer */}
      <div className="disclaimer-banner rounded-xl border p-4 flex items-start gap-3">
        <span
          className="material-symbols-outlined text-[20px] disclaimer-banner-heading shrink-0 mt-0.5"
          aria-hidden="true"
        >
          policy
        </span>
        <div className="text-xs leading-relaxed">
          <p className="font-semibold mb-0.5 disclaimer-banner-heading">
            Important Legal, Financial &amp; Medical Disclaimer
          </p>
          <p className="disclaimer-banner-desc">{analysis.disclaimer}</p>
        </div>
      </div>

      {/* Dynamic 3-Column Summary Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4" aria-label="Risk summary">
        <button
          type="button"
          onClick={() => setFilter(filter === 'high' ? 'all' : 'high')}
          className={`risk-summary-high text-left border rounded-xl p-4 transition-all ${
            filter === 'high' ? 'ring-2 ring-light-error/40' : 'hover:brightness-105'
          }`}
        >
          <span className="text-xs font-semibold risk-summary-high-title">
            High Severity
          </span>
          <p className="font-headline text-2xl risk-summary-high-title tabular-nums mt-1">
            {counts.high} {counts.high === 1 ? 'Risk' : 'Risks'}
          </p>
          <p className="text-[12px] risk-summary-high-desc mt-1">
            Requires immediate attention
          </p>
        </button>

        <button
          type="button"
          onClick={() => setFilter(filter === 'medium' ? 'all' : 'medium')}
          className={`risk-summary-medium text-left border rounded-xl p-4 transition-all ${
            filter === 'medium' ? 'ring-2 ring-light-warning/40' : 'hover:brightness-105'
          }`}
        >
          <span className="text-xs font-semibold risk-summary-medium-title">
            Medium Severity
          </span>
          <p className="font-headline text-2xl risk-summary-medium-title tabular-nums mt-1">
            {counts.medium} {counts.medium === 1 ? 'Warning' : 'Warnings'}
          </p>
          <p className="text-[12px] risk-summary-medium-desc mt-1">
            Should be carefully reviewed
          </p>
        </button>

        <button
          type="button"
          onClick={() => setFilter(filter === 'low' ? 'all' : 'low')}
          className={`risk-summary-low text-left border rounded-xl p-4 transition-all ${
            filter === 'low' ? 'ring-2 ring-light-primary/35' : 'hover:brightness-105'
          }`}
        >
          <span className="text-xs font-semibold risk-summary-low-title">
            Low / Obligations
          </span>
          <p className="font-headline text-2xl risk-summary-low-title tabular-nums mt-1">
            {counts.low} {counts.low === 1 ? 'Requirement' : 'Requirements'}
          </p>
          <p className="text-[12px] risk-summary-low-desc mt-1">
            Ongoing monitoring advised
          </p>
        </button>
      </section>

      {/* Severity Filter Pills */}
      {counts.total > 0 && (
        <div
          className="flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Filter risks by severity"
        >
          {filterOptions.map((opt) => {
            const active = filter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(opt.id)}
                className={`inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-full text-sm font-medium border transition-colors ${
                  active
                    ? 'bg-light-primary text-light-on-primary border-light-primary'
                    : 'bg-light-surface-container-lowest text-light-on-surface-variant border-light-outline-variant hover:bg-light-surface-container-low hover:text-light-on-surface'
                }`}
              >
                <span>{opt.label}</span>
                <span
                  className={`font-mono text-xs px-1.5 py-0.5 rounded-full tabular-nums ${
                    active
                      ? 'bg-white/20 text-light-on-primary'
                      : 'bg-light-surface-container-low text-light-on-surface-variant'
                  }`}
                >
                  {opt.count}
                </span>
              </button>
            );
          })}
          {filter !== 'all' && (
            <button
              type="button"
              onClick={() => setFilter('all')}
              className="text-xs font-semibold text-light-secondary hover:underline px-2 min-h-[40px]"
            >
              Show all ({counts.total})
            </button>
          )}
        </div>
      )}

      {/* Detailed Risk Cards */}
      {counts.total === 0 ? (
        <div className="bg-light-surface-container-lowest rounded-xl border border-light-outline-variant p-8 text-center">
          <span
            className="material-symbols-outlined text-[36px] text-light-secondary mb-2"
            aria-hidden="true"
          >
            verified_user
          </span>
          <h2 className="font-title text-lg text-light-on-surface">
            No risks or penalties identified
          </h2>
          <p className="text-sm text-light-on-surface-variant mt-1 max-w-md mx-auto">
            No explicit penalties, restrictions, or high-risk clauses were detected in{' '}
            {currentDoc?.filename || 'this document'}. Always review the original PDF
            before making financial or legal decisions.
          </p>
        </div>
      ) : filteredRisks.length === 0 ? (
        <div className="bg-light-surface-container-lowest rounded-xl border border-light-outline-variant p-8 text-center">
          <p className="text-sm text-light-on-surface-variant">
            No <strong className="text-light-on-surface">{filter}</strong> severity risks
            in this document.
          </p>
          <button
            type="button"
            onClick={() => setFilter('all')}
            className="mt-3 inline-flex items-center justify-center min-h-[40px] px-4 rounded-lg bg-light-primary text-light-on-primary text-sm font-semibold hover:opacity-90"
          >
            Show all {counts.total} risks
          </button>
        </div>
      ) : (
        <section className="flex flex-col gap-4" aria-label="Detailed risk cards">
          {filteredRisks.map((risk) => {
            const meta = getSeverityMeta(risk.severity);
            const inPlan = isRiskInActionPlan(risk);
            const pageNum = parsePageNumber(risk.page_reference);
            const hasEvidence = Boolean(risk.source_excerpt && risk.source_excerpt.trim());

            return (
              <article
                key={risk.id}
                className={`bg-light-surface-container-lowest border ${meta.cardBorder} rounded-xl p-5 md:p-6 flex flex-col gap-4 shadow-sm`}
              >
                {/* Card Header */}
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className={`flex items-start gap-2.5 min-w-0 ${meta.headerColor}`}>
                    <span
                      className="material-symbols-outlined text-[22px] shrink-0 mt-0.5"
                      aria-hidden="true"
                    >
                      {meta.icon}
                    </span>
                    <div>
                      <h2 className="font-title text-lg leading-snug text-light-on-surface">
                        {risk.title}
                      </h2>
                      <p className="text-[11px] text-light-on-surface-variant mt-0.5">
                        {meta.meaning}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <span className="px-2.5 py-0.5 rounded-full bg-light-surface-container-low border border-light-outline-variant text-[11px] font-medium uppercase tracking-wide text-light-on-surface-variant">
                      {risk.category.replace('_', ' ')}
                    </span>
                    <span
                      className={`px-3 py-0.5 rounded-full text-xs font-semibold ${meta.badgeClass}`}
                    >
                      {meta.label}
                      {risk.page_reference ? ` · ${risk.page_reference}` : ''}
                    </span>
                  </div>
                </div>

                {/* Fact vs AI Interpretation */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                  {/* A. Document Fact */}
                  <div className="evidence-fact-box rounded-lg border p-3.5 flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-light-primary">
                        <span
                          className="material-symbols-outlined text-[15px]"
                          aria-hidden="true"
                        >
                          fact_check
                        </span>
                        Document Fact
                      </span>
                      {risk.page_reference && (
                        <button
                          type="button"
                          onClick={() => handleOpenSource(risk)}
                          className="font-mono text-[11px] font-semibold text-light-secondary hover:underline"
                        >
                          {risk.page_reference}
                        </button>
                      )}
                    </div>
                    {hasEvidence ? (
                      <blockquote className="font-mono text-xs text-light-on-surface leading-relaxed border-l-2 border-light-secondary pl-2.5">
                        “{risk.source_excerpt}”
                      </blockquote>
                    ) : (
                      <p className="text-xs italic text-light-on-surface-variant">
                        Direct quote unavailable in analysis output. Treat the
                        explanation on the right as an AI interpretation and inspect the
                        original PDF.
                      </p>
                    )}
                    <p className="text-[11px] text-light-on-surface-variant mt-auto pt-1 truncate">
                      Source: {currentDoc?.filename || 'Uploaded document'}
                      {pageNum ? ` (Page ${pageNum})` : ' (Page unverified)'}
                    </p>
                  </div>

                  {/* B. AI Interpretation */}
                  <div className="evidence-ai-box rounded-lg border p-3.5 flex flex-col gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-light-secondary">
                      <span
                        className="material-symbols-outlined text-[15px]"
                        aria-hidden="true"
                      >
                        psychology
                      </span>
                      AI Interpretation
                    </span>
                    <p className="text-sm text-light-on-surface leading-relaxed">
                      {risk.explanation}
                    </p>
                    {risk.potential_consequence && (
                      <div className="rounded-md bg-light-surface-container-low p-2.5 text-xs text-light-primary leading-relaxed mt-auto">
                        <strong>Possible consequence:</strong>{' '}
                        {risk.potential_consequence}
                      </div>
                    )}
                  </div>
                </div>

                {/* Action Row */}
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-light-outline-variant/60">
                  {inPlan ? (
                    <Link
                      to="/action-planner"
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-lg bg-light-secondary/10 border border-light-secondary/40 text-light-secondary text-xs font-semibold hover:bg-light-secondary/20 transition-colors"
                    >
                      <span
                        className="material-symbols-outlined text-[16px]"
                        aria-hidden="true"
                      >
                        check_circle
                      </span>
                      <span>
                        {addedNotice[risk.id] === 'exists'
                          ? 'Already in Action Plan →'
                          : 'Added to Action Plan →'}
                      </span>
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleAddToActionPlan(risk)}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-lg bg-light-primary text-light-on-primary text-xs font-semibold hover:opacity-90 transition-opacity"
                    >
                      <span
                        className="material-symbols-outlined text-[16px]"
                        aria-hidden="true"
                      >
                        add_task
                      </span>
                      <span>Add to Action Plan</span>
                    </button>
                  )}

                  {currentDoc?.doc_id && (
                    <button
                      type="button"
                      onClick={() => handleOpenSource(risk)}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-lg border border-light-outline-variant text-light-on-surface text-xs font-medium hover:bg-light-surface-container-low transition-colors"
                    >
                      <span
                        className="material-symbols-outlined text-[16px]"
                        aria-hidden="true"
                      >
                        description
                      </span>
                      <span>
                        {pageNum ? `Open Page ${pageNum}` : 'Open Source Document'}
                      </span>
                    </button>
                  )}

                  <Link
                    to="/ask-ai"
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-lg border border-light-outline-variant text-light-on-surface text-xs font-medium hover:bg-light-surface-container-low transition-colors"
                  >
                    <span
                      className="material-symbols-outlined text-[16px]"
                      aria-hidden="true"
                    >
                      forum
                    </span>
                    <span>Ask AI</span>
                  </Link>

                  <button
                    type="button"
                    onClick={() =>
                      speakAnswer(
                        `${risk.title}. ${risk.explanation}${
                          risk.potential_consequence
                            ? ` Possible consequence: ${risk.potential_consequence}`
                            : ''
                        }`,
                        selectedLanguage
                      )
                    }
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-lg text-light-secondary text-xs font-semibold hover:bg-light-surface-container-low transition-colors sm:ml-auto"
                  >
                    <span
                      className="material-symbols-outlined text-[16px]"
                      aria-hidden="true"
                    >
                      volume_up
                    </span>
                    <span>Listen</span>
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
};

