import React from 'react';
import { AlertTriangle, ShieldAlert, Volume2 } from 'lucide-react';
import { useDocumentStore } from '../../stores/documentStore';
import { useVoiceStore } from '../../stores/voiceStore';
import type { FullDocumentAnalysis } from '../../types';

interface Props {
  analysis: FullDocumentAnalysis;
}

export const RisksPanel: React.FC<Props> = ({ analysis }) => {
  const { selectedLanguage, setHighlightTarget } = useDocumentStore();
  const { speakAnswer } = useVoiceStore();

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
        <div className="text-xs text-amber-900 leading-relaxed">
          <p className="font-bold mb-0.5">Important Legal, Financial & Medical Disclaimer</p>
          <p>{analysis.disclaimer}</p>
        </div>
      </div>

      {analysis.risks.length === 0 ? (
        <div className="bg-white rounded-2xl border border-sand-200 p-8 text-center text-sm text-slate-500">
          No explicit penalties, restrictions, or high-risk clauses were detected in this document.
        </div>
      ) : (
        <div className="space-y-3">
          {analysis.risks.map((risk) => {
            const severityStyle =
              risk.severity === 'high'
                ? 'border-rose-200 bg-rose-50/60'
                : risk.severity === 'medium'
                  ? 'border-amber-200 bg-amber-50/50'
                  : 'border-slate-200 bg-white';
            const badgeStyle =
              risk.severity === 'high'
                ? 'bg-rose-600 text-white'
                : risk.severity === 'medium'
                  ? 'bg-amber-500 text-white'
                  : 'bg-slate-600 text-white';

            return (
              <div key={risk.id} className={`rounded-2xl border p-4 shadow-card ${severityStyle}`}>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                    <h4 className="font-bold text-sm text-navy-900">{risk.title}</h4>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-white border border-sand-200 text-slate-600">
                      {risk.category.replace('_', ' ')}
                    </span>
                    <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${badgeStyle}`}>
                      {risk.severity} risk
                    </span>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-slate-800 leading-relaxed">
                  {risk.explanation}
                </p>
                <p className="text-xs text-rose-900 font-medium mt-2">
                  <strong>Possible consequence:</strong> {risk.potential_consequence}
                </p>

                {risk.source_excerpt && (
                  <blockquote className="mt-2.5 text-[11px] italic text-slate-600 border-l-2 border-slate-400 pl-3">
                    "{risk.source_excerpt}"
                  </blockquote>
                )}

                <div className="mt-3 flex items-center justify-between text-xs">
                  {risk.page_reference && (
                    <button
                      onClick={() => {
                        const m = risk.page_reference?.match(/\d+/);
                        if (m)
                          setHighlightTarget({
                            pageNumber: parseInt(m[0], 10),
                            excerpt: risk.source_excerpt || risk.title,
                          });
                      }}
                      className="font-semibold text-teal-700 hover:underline"
                    >
                      Inspect {risk.page_reference}
                    </button>
                  )}
                  <button
                    onClick={() =>
                      speakAnswer(
                        `${risk.title}. ${risk.explanation} Possible consequence: ${risk.potential_consequence}`,
                        selectedLanguage
                      )
                    }
                    className="inline-flex items-center gap-1 text-teal-700 font-semibold hover:underline ml-auto"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    Listen
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
