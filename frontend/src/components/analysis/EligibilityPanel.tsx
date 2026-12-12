import React, { useState } from 'react';
import {
  CheckCircle2,
  HelpCircle,
  Loader2,
  ShieldAlert,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { documentService } from '../../services/documentService';
import { useDocumentStore } from '../../stores/documentStore';
import type { EligibilityCheckResponse, FullDocumentAnalysis } from '../../types';

interface Props {
  analysis: FullDocumentAnalysis;
}

export const EligibilityPanel: React.FC<Props> = ({ analysis }) => {
  const { currentDoc, selectedLanguage } = useDocumentStore();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<EligibilityCheckResponse | null>(null);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!analysis.eligibility_criteria.length) {
    return (
      <div className="bg-white rounded-2xl border border-sand-200 p-8 text-center">
        <UserCheck className="w-8 h-8 text-slate-400 mx-auto mb-2" />
        <h4 className="font-bold text-navy-900">No explicit eligibility criteria extracted</h4>
        <p className="text-xs text-slate-500 mt-1">
          This document may not define applicant eligibility rules. Ask the AI Assistant to check specific conditions.
        </p>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentDoc) return;
    setChecking(true);
    setError(null);
    try {
      const res = await documentService.checkEligibility(
        currentDoc.doc_id,
        selectedLanguage,
        answers
      );
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Eligibility check failed.');
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-sand-200 p-5 shadow-card">
        <h3 className="text-base font-bold text-navy-900 flex items-center gap-2 mb-1">
          <UserCheck className="w-5 h-5 text-teal-600" />
          Interactive Eligibility Checker
        </h3>
        <p className="text-xs text-slate-600 mb-4">
          Enter your details below to compare against the requirements stated in this document. Leave any field blank if you are unsure.
        </p>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {analysis.eligibility_criteria.map((c) => (
            <div key={c.id} className="p-3.5 rounded-xl bg-sand-50/70 border border-sand-200">
              <div className="flex items-start justify-between gap-2 mb-1">
                <label className="text-xs sm:text-sm font-semibold text-navy-900">
                  {c.label}
                </label>
                {c.page_reference && (
                  <span className="text-[10px] font-semibold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-full shrink-0">
                    {c.page_reference}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-600 mb-2">{c.requirement}</p>

              {c.input_type === 'boolean' ? (
                <select
                  value={answers[c.field_key] || ''}
                  onChange={(e) => setAnswers({ ...answers, [c.field_key]: e.target.value })}
                  className="w-full rounded-lg border border-sand-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  <option value="">Not sure / Prefer not to say</option>
                  <option value="Yes">Yes</option>
                  <option value="No">No</option>
                </select>
              ) : c.input_type === 'select' && c.options?.length > 0 ? (
                <select
                  value={answers[c.field_key] || ''}
                  onChange={(e) => setAnswers({ ...answers, [c.field_key]: e.target.value })}
                  className="w-full rounded-lg border border-sand-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  <option value="">Select an option…</option>
                  {c.options.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type={c.input_type === 'number' ? 'number' : 'text'}
                  value={answers[c.field_key] || ''}
                  onChange={(e) => setAnswers({ ...answers, [c.field_key]: e.target.value })}
                  placeholder={`Enter your ${c.label.toLowerCase()}…`}
                  className="w-full rounded-lg border border-sand-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              )}
            </div>
          ))}

          <button
            type="submit"
            disabled={checking}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm disabled:opacity-50"
          >
            {checking ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Comparing with Document…
              </>
            ) : (
              'Check My Match'
            )}
          </button>
        </form>

        {error && (
          <div className="mt-3 rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800">
            {error}
          </div>
        )}
      </div>

      {result && (
        <div className="bg-white rounded-2xl border border-sand-200 p-5 shadow-card space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {result.met_count} Met
            </span>
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800">
              <XCircle className="w-3.5 h-3.5" />
              {result.unmet_count} Unmet
            </span>
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
              <HelpCircle className="w-3.5 h-3.5" />
              {result.unknown_count} Unknown
            </span>
          </div>

          <p className="text-sm text-navy-900 font-medium leading-relaxed">
            {result.overall_summary}
          </p>

          <div className="space-y-2.5">
            {result.results.map((item, i) => (
              <div
                key={i}
                className={`rounded-xl p-3.5 border text-xs sm:text-sm ${
                  item.status === 'met'
                    ? 'bg-emerald-50/70 border-emerald-200'
                    : item.status === 'unmet'
                      ? 'bg-rose-50/70 border-rose-200'
                      : 'bg-amber-50/70 border-amber-200'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-bold text-navy-900">{item.label}</span>
                  <span className="uppercase text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/80">
                    {item.status}
                  </span>
                </div>
                <p className="text-slate-700">{item.explanation}</p>
                <p className="text-[11px] text-slate-500 mt-1">
                  Your answer: <strong>{item.user_value}</strong>
                </p>
              </div>
            ))}
          </div>

          <div className="flex items-start gap-2 rounded-xl bg-sand-50 border border-sand-200 p-3 text-[11px] text-slate-600">
            <ShieldAlert className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
            <span>{result.disclaimer}</span>
          </div>
        </div>
      )}
    </div>
  );
};
