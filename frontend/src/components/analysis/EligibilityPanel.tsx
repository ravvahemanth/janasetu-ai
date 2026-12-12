import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { documentService } from '../../services/documentService';
import { useDocumentStore } from '../../stores/documentStore';
import type { EligibilityCheckResponse, FullDocumentAnalysis } from '../../types';

interface Props {
  analysis: FullDocumentAnalysis;
}

export const EligibilityPanel: React.FC<Props> = ({ analysis }) => {
  const navigate = useNavigate();
  const { currentDoc, selectedLanguage, setHighlightTarget } = useDocumentStore();

  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [docReadyMap, setDocReadyMap] = useState<Record<number, boolean>>({});
  const [result, setResult] = useState<EligibilityCheckResponse | null>(null);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const docId = currentDoc?.doc_id || '';
  const criteria = analysis.eligibility_criteria || [];
  const requiredDocs = analysis.required_documents || [];
  const primaryBenefit = analysis.important_amounts?.[0];
  const primaryDeadline = analysis.important_dates?.[0];

  const handleCheck = async (overrideAnswers?: Record<string, string>) => {
    if (!currentDoc || criteria.length === 0) return;
    setChecking(true);
    setError(null);
    try {
      const res = await documentService.checkEligibility(
        currentDoc.doc_id,
        selectedLanguage,
        overrideAnswers || answers
      );
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Eligibility check failed.');
    } finally {
      setChecking(false);
    }
  };

  const jumpToPage = (pageRef?: string | null, excerpt?: string | null) => {
    if (!pageRef || !docId) return;
    const match = pageRef.match(/\d+/);
    if (match) {
      setHighlightTarget({
        pageNumber: parseInt(match[0], 10),
        excerpt: excerpt || '',
      });
      navigate(`/workspace/${docId}`);
    }
  };

  // Derive honest overall status strictly from real counts
  const metCount = result ? result.met_count : 0;
  const unmetCount = result ? result.unmet_count : 0;
  const unknownCount = result ? result.unknown_count : criteria.length;

  const overallHeading = !result
    ? 'Requires Manual Verification'
    : unmetCount > 0
      ? 'Not Eligible Based on Available Information'
      : unknownCount === 0 && metCount > 0
        ? 'Likely Eligible'
        : metCount > 0
          ? 'Potentially Eligible'
          : 'Insufficient Information';

  const statusTone = !result
    ? 'neutral'
    : unmetCount > 0
      ? 'error'
      : unknownCount === 0 && metCount > 0
        ? 'success'
        : 'warning';

  const resultById = new Map(
    (result?.results || []).map((r) => [r.criterion_id, r])
  );

  if (criteria.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-light-outline-variant p-8 text-center space-y-2">
        <span
          className="material-symbols-outlined text-[36px] text-light-on-surface-variant"
          aria-hidden="true"
        >
          verified_user
        </span>
        <h2 className="font-display text-[20px] text-light-primary">
          No explicit eligibility criteria extracted
        </h2>
        <p className="text-[14px] text-light-on-surface-variant max-w-md mx-auto">
          This document does not appear to list applicant eligibility rules. Ask AI to inspect specific conditions.
        </p>
        <div className="pt-2">
          <Link
            to="/ask-ai"
            className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-lg bg-light-secondary text-white text-sm font-semibold"
          >
            Ask AI About This Document
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1040px] space-y-6">
      {/* Overall Eligibility Status Banner (exact Stitch design) */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-start gap-4 min-w-0">
          <div
            className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${
              statusTone === 'success'
                ? 'bg-light-success-container text-light-on-success-container'
                : statusTone === 'error'
                  ? 'bg-light-error-container text-light-on-error-container'
                  : 'bg-light-warning-container text-light-on-warning-container'
            }`}
          >
            <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
              {statusTone === 'success'
                ? 'verified_user'
                : statusTone === 'error'
                  ? 'cancel'
                  : 'help'}
            </span>
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-headline text-[24px] md:text-[28px] leading-[34px] text-light-on-surface">
                {overallHeading}
              </h2>
              <span
                className={`px-3 py-0.5 rounded-full text-[12px] font-medium tabular-nums ${
                  statusTone === 'success'
                    ? 'bg-light-success-container text-light-on-success-container'
                    : statusTone === 'error'
                      ? 'bg-light-error-container text-light-on-error-container'
                      : 'bg-light-warning-container text-light-on-warning-container'
                }`}
              >
                {metCount} Met · {unknownCount} Unknown · {unmetCount} Action Needed
              </span>
            </div>
            <p className="text-[14px] leading-[22px] text-light-on-surface-variant mt-1">
              {result?.overall_summary ||
                `Based on ${currentDoc?.filename || analysis.title}. Enter your details below and click Check Eligibility to evaluate each requirement.`}
            </p>
          </div>
        </div>

        <div className="bg-light-surface-container-low border border-light-outline-variant rounded-lg px-5 py-3 shrink-0">
          <span className="text-[12px] font-medium text-light-on-surface-variant block">
            {primaryBenefit ? primaryBenefit.label : 'Stated Benefit'}
          </span>
          <p className="font-headline text-[20px] text-light-secondary tabular-nums mt-0.5">
            {primaryBenefit ? primaryBenefit.value : 'Not stated'}
          </p>
        </div>
      </section>

      {/* Criteria Checklist (exact Stitch divided card) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-headline text-[22px] text-light-on-surface">
              Criteria Checklist
            </h3>
            <p className="text-[12px] text-light-on-surface-variant">
              User-provided inputs are marked clearly and are not independently verified official records.
            </p>
          </div>
          <button
            type="button"
            disabled={checking}
            onClick={() => void handleCheck()}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-lg bg-light-secondary hover:opacity-95 text-white text-[14px] font-semibold disabled:opacity-50"
          >
            {checking ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Evaluating…
              </>
            ) : (
              <>
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  fact_check
                </span>
                {result ? 'Recalculate Eligibility' : 'Check My Eligibility'}
              </>
            )}
          </button>
        </div>

        {error && (
          <div className="rounded-lg bg-light-error-container border border-light-error/40 px-4 py-3 text-[13px] text-light-on-error-container">
            {error}
          </div>
        )}

        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl divide-y divide-light-outline-variant overflow-hidden">
          {criteria.map((c) => {
            const evaluated = resultById.get(c.id);
            const status = evaluated?.status || 'unknown';
            const userVal = answers[c.field_key] || '';

            return (
              <div
                key={c.id}
                className={`p-4 md:p-5 flex flex-col gap-3 ${
                  status === 'unknown' ? 'bg-light-warning-container/20' : ''
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <span
                      className={`material-symbols-outlined text-[22px] mt-0.5 shrink-0 ${
                        status === 'met'
                          ? 'text-light-success'
                          : status === 'unmet'
                            ? 'text-light-error'
                            : 'text-light-warning'
                      }`}
                      aria-hidden="true"
                    >
                      {status === 'met'
                        ? 'check_circle'
                        : status === 'unmet'
                          ? 'cancel'
                          : 'help'}
                    </span>

                    <div className="min-w-0">
                      <h4 className="font-title text-[16px] font-semibold text-light-on-surface">
                        {c.label}
                      </h4>
                      <p className="text-[14px] text-light-on-surface-variant mt-0.5">
                        {evaluated?.explanation || c.requirement}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[11px] font-mono text-light-on-surface-variant">
                        {c.page_reference && (
                          <button
                            type="button"
                            onClick={() => jumpToPage(c.page_reference, c.requirement)}
                            className="text-light-primary hover:underline font-semibold"
                          >
                            Source: {c.page_reference}
                          </button>
                        )}
                        {userVal && (
                          <span className="px-2 py-0.5 rounded bg-light-surface-container-low text-light-primary">
                            User-provided: {userVal}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <span
                    className={`px-3 py-1 rounded-full text-[12px] font-medium shrink-0 self-start ${
                      status === 'met'
                        ? 'bg-light-success-container text-light-on-success-container'
                        : status === 'unmet'
                          ? 'bg-light-error-container text-light-on-error-container'
                          : 'bg-light-warning-container text-light-on-warning-container'
                    }`}
                  >
                    {status === 'met' ? 'Met' : status === 'unmet' ? 'Unmet' : 'Unknown'}
                  </span>
                </div>

                {/* Interactive input for collecting/updating applicant details */}
                <div className="pl-0 sm:pl-9 flex flex-wrap items-center gap-2">
                  {c.input_type === 'boolean' ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const next = { ...answers, [c.field_key]: 'Yes' };
                          setAnswers(next);
                        }}
                        className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                          userVal === 'Yes'
                            ? 'bg-light-secondary text-white border-light-secondary'
                            : 'bg-white text-light-primary border-light-outline-variant hover:bg-light-surface-container-low'
                        }`}
                      >
                        Yes (User Confirmed)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const next = { ...answers, [c.field_key]: 'No' };
                          setAnswers(next);
                        }}
                        className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                          userVal === 'No'
                            ? 'bg-light-error text-white border-light-error'
                            : 'bg-white text-light-primary border-light-outline-variant hover:bg-light-surface-container-low'
                        }`}
                      >
                        No
                      </button>
                    </div>
                  ) : c.input_type === 'select' && c.options?.length > 0 ? (
                    <select
                      aria-label={c.label}
                      value={userVal}
                      onChange={(e) => setAnswers({ ...answers, [c.field_key]: e.target.value })}
                      className="min-h-[40px] rounded-lg border border-light-outline-variant bg-white px-3 py-1.5 text-sm text-light-on-surface focus:border-light-primary focus:outline-none"
                    >
                      <option value="">Not provided yet…</option>
                      {c.options.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type={c.input_type === 'number' ? 'number' : 'text'}
                      aria-label={c.label}
                      value={userVal}
                      onChange={(e) => setAnswers({ ...answers, [c.field_key]: e.target.value })}
                      placeholder={`Enter your ${c.label.toLowerCase()}…`}
                      className="min-h-[40px] w-full sm:w-72 rounded-lg border border-light-outline-variant bg-white px-3 py-1.5 text-sm text-light-on-surface focus:border-light-primary focus:outline-none"
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Required Documents & Clear Next Steps (2-Column Stitch Grid) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-headline text-[20px] text-light-on-surface">
              Required Documents
            </h3>
            <Link
              to="/upload"
              className="text-[12px] font-semibold text-light-secondary hover:underline"
            >
              Upload →
            </Link>
          </div>

          {requiredDocs.length === 0 ? (
            <p className="text-[14px] text-light-on-surface-variant">
              No specific certificate checklist was extracted from this document.
            </p>
          ) : (
            <ul className="flex flex-col gap-3 text-[14px]">
              {requiredDocs.map((docName, idx) => {
                const isReady = Boolean(docReadyMap[idx]);
                return (
                  <li key={`${docName}-${idx}`} className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        setDocReadyMap((prev) => ({ ...prev, [idx]: !prev[idx] }))
                      }
                      className="flex items-start gap-2 text-left text-light-on-surface hover:text-light-primary"
                    >
                      <span
                        className={`material-symbols-outlined text-[20px] shrink-0 mt-0.5 ${
                          isReady ? 'text-light-success' : 'text-light-outline'
                        }`}
                        aria-hidden="true"
                      >
                        {isReady ? 'check_box' : 'check_box_outline_blank'}
                      </span>
                      <span>{docName}</span>
                    </button>
                    <span
                      className={`text-[12px] font-medium shrink-0 ${
                        isReady ? 'text-light-success' : 'text-light-warning'
                      }`}
                    >
                      {isReady ? 'Ready' : 'Check'}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
          <p className="text-[11px] text-light-on-surface-variant">
            Tap any item to track readiness (self-check only — not officially verified).
          </p>
        </section>

        <section className="bg-light-surface-container-low border border-light-outline-variant rounded-xl p-6 flex flex-col justify-between gap-5">
          <div className="space-y-3">
            <h3 className="font-headline text-[20px] text-light-on-surface">
              Clear Next Steps
            </h3>
            {analysis.action_plan.length > 0 ? (
              <ol className="space-y-2 text-[14px] leading-[22px] text-light-on-surface-variant list-decimal pl-5">
                {analysis.action_plan.slice(0, 3).map((step) => (
                  <li key={step.id}>
                    <strong className="text-light-on-surface">{step.title}</strong>
                    {step.deadline ? ` (Due: ${step.deadline})` : ''}
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-[14px] text-light-on-surface-variant">
                Review the criteria above and confirm any unknown details with the issuing office.
              </p>
            )}
            <p className="text-[12px] font-mono text-light-primary">
              {primaryDeadline
                ? `Key Date: ${primaryDeadline.label} — ${primaryDeadline.value}`
                : 'Deadline not found in the available document.'}
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              to="/action-planner"
              className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-lg bg-light-secondary text-white text-[13px] font-semibold hover:opacity-95"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                event_available
              </span>
              Open Action Planner
            </Link>
            <Link
              to="/risk-analysis"
              className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-lg border border-light-outline-variant bg-white text-light-primary text-[13px] font-semibold hover:bg-light-surface"
            >
              Check Penalties &amp; Risks
            </Link>
            {docId && (
              <Link
                to={`/workspace/${docId}`}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-lg border border-light-outline-variant bg-white text-light-primary text-[13px] font-semibold hover:bg-light-surface"
              >
                View Original Document
              </Link>
            )}
          </div>
        </section>
      </div>

      {/* Honest Informational Disclaimer */}
      <p className="text-[12px] text-light-on-surface-variant bg-white border border-light-outline-variant rounded-lg px-4 py-3">
        {result?.disclaimer ||
          'This is an informational estimate based only on the uploaded document and your entered details. It does not confirm official eligibility or guarantee any benefit. Please verify with the issuing authority.'}
      </p>
    </div>
  );
};
