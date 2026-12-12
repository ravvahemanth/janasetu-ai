import React, { useState } from 'react';
import {
  Calendar,
  ChevronDown,
  ChevronUp,
  FileCheck2,
  IndianRupee,
  HelpCircle,
  Sparkles,
  Volume2,
  AlertCircle,
} from 'lucide-react';
import { useDocumentStore } from '../../stores/documentStore';
import { useVoiceStore } from '../../stores/voiceStore';
import type { FullDocumentAnalysis } from '../../types';

interface Props {
  analysis: FullDocumentAnalysis;
}

export const OverviewPanel: React.FC<Props> = ({ analysis }) => {
  const { selectedLanguage, setHighlightTarget } = useDocumentStore();
  const { speakAnswer } = useVoiceStore();
  const [openFaq, setOpenFaq] = useState<number | null>(0);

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

  return (
    <div className="space-y-4">
      {analysis.limitations_note && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-900 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
          <span>{analysis.limitations_note}</span>
        </div>
      )}

      {/* Simple Summary Card */}
      <div className="bg-white rounded-2xl border border-sand-200 p-5 shadow-card">
        <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
          <div>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 bg-teal-50 px-2.5 py-0.5 rounded-full mb-1.5">
              <Sparkles className="w-3 h-3" />
              {analysis.document_type} • {analysis.detected_language}
            </span>
            <h3 className="text-lg font-bold text-navy-900">{analysis.title}</h3>
          </div>
          <button
            onClick={() => speakAnswer(analysis.simple_summary, selectedLanguage)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800 text-xs font-semibold border border-teal-200"
          >
            <Volume2 className="w-3.5 h-3.5" />
            Read Summary
          </button>
        </div>

        <p className="text-sm font-medium text-teal-900 bg-teal-50/50 border border-teal-100 rounded-xl p-3 mb-3">
          {analysis.one_line_summary}
        </p>
        <p className="text-sm text-slate-700 leading-relaxed">{analysis.simple_summary}</p>

        {analysis.important_topics.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {analysis.important_topics.map((topic, i) => (
              <span
                key={i}
                className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-sand-100 text-slate-700"
              >
                {topic}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Key Dates & Amounts */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-sand-200 p-4">
          <h4 className="text-sm font-bold text-navy-900 flex items-center gap-1.5 mb-3">
            <Calendar className="w-4 h-4 text-teal-600" />
            Important Dates
          </h4>
          {analysis.important_dates.length === 0 ? (
            <p className="text-xs text-slate-500">No specific dates found.</p>
          ) : (
            <ul className="space-y-2">
              {analysis.important_dates.map((d, i) => (
                <li key={i} className="flex items-start justify-between gap-2 text-xs">
                  <div>
                    <p className="font-semibold text-navy-900">{d.label}</p>
                    <p className="text-slate-600">{d.value}</p>
                  </div>
                  {d.page_reference && (
                    <button
                      onClick={() => jumpToPage(d.page_reference, d.value)}
                      className="text-[10px] font-semibold text-teal-700 hover:underline shrink-0"
                    >
                      {d.page_reference}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-sand-200 p-4">
          <h4 className="text-sm font-bold text-navy-900 flex items-center gap-1.5 mb-3">
            <IndianRupee className="w-4 h-4 text-emerald-600" />
            Amounts & Benefits
          </h4>
          {analysis.important_amounts.length === 0 ? (
            <p className="text-xs text-slate-500">No monetary amounts stated.</p>
          ) : (
            <ul className="space-y-2">
              {analysis.important_amounts.map((a, i) => (
                <li key={i} className="flex items-start justify-between gap-2 text-xs">
                  <div>
                    <p className="font-semibold text-navy-900">{a.label}</p>
                    <p className="text-slate-600">{a.value}</p>
                  </div>
                  {a.page_reference && (
                    <button
                      onClick={() => jumpToPage(a.page_reference, a.value)}
                      className="text-[10px] font-semibold text-emerald-700 hover:underline shrink-0"
                    >
                      {a.page_reference}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Required Documents */}
      {analysis.required_documents.length > 0 && (
        <div className="bg-white rounded-2xl border border-sand-200 p-4">
          <h4 className="text-sm font-bold text-navy-900 flex items-center gap-1.5 mb-3">
            <FileCheck2 className="w-4 h-4 text-teal-600" />
            Required Certificates & Documents
          </h4>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {analysis.required_documents.map((item, i) => (
              <li
                key={i}
                className="text-xs text-slate-700 bg-sand-50 border border-sand-200 rounded-xl px-3 py-2 flex items-start gap-2"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-teal-600 mt-1.5 shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Section-by-Section Explanations */}
      {analysis.sections.length > 0 && (
        <div className="bg-white rounded-2xl border border-sand-200 p-5 space-y-4">
          <h4 className="text-sm font-bold text-navy-900">Section-by-Section Simple Explanation</h4>
          {analysis.sections.map((sec, i) => (
            <div key={i} className="p-3.5 rounded-xl bg-sand-50/80 border border-sand-200">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <h5 className="font-bold text-sm text-navy-900">{sec.section_title}</h5>
                <button
                  onClick={() => jumpToPage(sec.page_reference, sec.original_excerpt)}
                  className="text-[11px] font-semibold text-teal-700 bg-white border border-teal-200 px-2 py-0.5 rounded-full hover:bg-teal-50 shrink-0"
                >
                  {sec.page_reference}
                </button>
              </div>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                {sec.simple_explanation}
              </p>
              {sec.key_points.length > 0 && (
                <ul className="mt-2 space-y-1 text-xs text-slate-600 list-disc pl-4">
                  {sec.key_points.map((pt, j) => (
                    <li key={j}>{pt}</li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      )}

      {/* FAQs */}
      {analysis.faqs.length > 0 && (
        <div className="bg-white rounded-2xl border border-sand-200 p-5">
          <h4 className="text-sm font-bold text-navy-900 flex items-center gap-1.5 mb-3">
            <HelpCircle className="w-4 h-4 text-teal-600" />
            Frequently Asked Questions
          </h4>
          <div className="space-y-2">
            {analysis.faqs.map((faq, i) => (
              <div key={i} className="border border-sand-200 rounded-xl overflow-hidden">
                <button
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  className="w-full px-4 py-3 text-left flex items-center justify-between gap-2 bg-sand-50/60 hover:bg-sand-100 text-xs sm:text-sm font-semibold text-navy-900"
                >
                  <span>{faq.question}</span>
                  {openFaq === i ? (
                    <ChevronUp className="w-4 h-4 shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 shrink-0" />
                  )}
                </button>
                {openFaq === i && (
                  <div className="px-4 py-3 text-xs sm:text-sm text-slate-700 bg-white leading-relaxed">
                    {faq.answer}
                    {faq.page_reference && (
                      <button
                        onClick={() => jumpToPage(faq.page_reference)}
                        className="ml-2 text-[11px] font-semibold text-teal-700 hover:underline"
                      >
                        ({faq.page_reference})
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <p className="text-[11px] text-slate-500 text-center px-4">{analysis.disclaimer}</p>
    </div>
  );
};
