import React, { useState } from 'react';
import { GitCompare, Loader2, Sparkles } from 'lucide-react';
import { documentService } from '../../services/documentService';
import { useDocumentStore } from '../../stores/documentStore';
import type { DocumentCompareResponse } from '../../types';

export const ComparePanel: React.FC = () => {
  const { currentDoc, documents, selectedLanguage, loadSample } = useDocumentStore();
  const [docBId, setDocBId] = useState<string>('');
  const [comparing, setComparing] = useState(false);
  const [result, setResult] = useState<DocumentCompareResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!currentDoc) return null;
  const otherDocs = documents.filter((d) => d.doc_id !== currentDoc.doc_id);

  const handleCompare = async () => {
    if (!docBId) return;
    setComparing(true);
    setError(null);
    try {
      const res = await documentService.compareDocuments(
        currentDoc.doc_id,
        docBId,
        selectedLanguage
      );
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Comparison failed.');
    } finally {
      setComparing(false);
    }
  };

  const handleLoadSecondSample = async () => {
    const v2 = await loadSample('v2');
    setDocBId(v2.doc_id);
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-sand-200 p-5 shadow-card">
        <h3 className="text-base font-bold text-navy-900 flex items-center gap-2 mb-1">
          <GitCompare className="w-5 h-5 text-teal-600" />
          Compare Two Documents
        </h3>
        <p className="text-xs text-slate-600 mb-4">
          Spot changed income limits, extended deadlines, updated amounts, and revised conditions between two notifications.
        </p>

        <div className="space-y-3">
          <div className="text-xs bg-sand-50 border border-sand-200 rounded-xl p-3">
            <span className="font-bold text-slate-500 uppercase text-[10px]">Document A (Current)</span>
            <p className="font-semibold text-navy-900 mt-0.5">{currentDoc.filename}</p>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
              Document B (Compare Against)
            </label>
            <div className="flex flex-wrap gap-2">
              <select
                value={docBId}
                onChange={(e) => setDocBId(e.target.value)}
                className="flex-1 min-w-[200px] rounded-xl border border-sand-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                <option value="">Select another uploaded document…</option>
                {otherDocs.map((d) => (
                  <option key={d.doc_id} value={d.doc_id}>
                    {d.filename} ({d.page_count}p)
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => void handleLoadSecondSample()}
                className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Load Revised Sample (v2)
              </button>
            </div>
          </div>

          <button
            onClick={() => void handleCompare()}
            disabled={!docBId || comparing}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm disabled:opacity-50"
          >
            {comparing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Comparing…
              </>
            ) : (
              'Compare Changes'
            )}
          </button>

          {error && (
            <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-3">
              {error}
            </p>
          )}
        </div>
      </div>

      {result && (
        <div className="bg-white rounded-2xl border border-sand-200 p-5 shadow-card space-y-4">
          <p className="text-sm font-medium text-navy-900 leading-relaxed">{result.summary}</p>

          {result.key_differences.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="bg-sand-100 text-slate-700">
                    <th className="p-2.5 rounded-tl-lg font-bold">Field</th>
                    <th className="p-2.5 font-bold">Document A</th>
                    <th className="p-2.5 font-bold">Document B</th>
                    <th className="p-2.5 rounded-tr-lg font-bold">Impact</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand-200">
                  {result.key_differences.map((d, i) => (
                    <tr key={i} className="hover:bg-sand-50">
                      <td className="p-2.5 font-semibold text-navy-900">{d.field}</td>
                      <td className="p-2.5 text-slate-600">{d.value_in_a}</td>
                      <td className="p-2.5 text-teal-800 font-semibold">{d.value_in_b}</td>
                      <td className="p-2.5 text-slate-700">{d.impact}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <p className="text-[11px] text-slate-500">{result.disclaimer}</p>
        </div>
      )}
    </div>
  );
};
