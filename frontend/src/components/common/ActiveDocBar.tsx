import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FileText, Loader2, Sparkles, Upload } from 'lucide-react';
import { useDocumentStore } from '../../stores/documentStore';
import { LanguageSelector } from './LanguageSelector';
import { StatusBanner } from './StatusBanner';

interface Props {
  title: string;
  subtitle: string;
  requireAnalysis?: boolean;
  children: (ctx: {
    docId: string;
    analysis: import('../../types').FullDocumentAnalysis | null;
  }) => React.ReactNode;
}

export const ActiveDocBar: React.FC<Props> = ({
  title,
  subtitle,
  requireAnalysis = false,
  children,
}) => {
  const {
    documents,
    currentDoc,
    analysisByKey,
    selectedLanguage,
    selectedDialect,
    analyzing,
    error,
    fetchDocuments,
    loadDocument,
    analyzeCurrent,
    clearError,
  } = useDocumentStore();

  useEffect(() => {
    void fetchDocuments();
  }, [fetchDocuments]);

  // Auto-select the most recent document if none is loaded yet
  useEffect(() => {
    if (!currentDoc && documents.length > 0) {
      void loadDocument(documents[0].doc_id);
    }
  }, [currentDoc, documents, loadDocument]);

  const docId = currentDoc?.doc_id || '';
  const cacheKey = `${docId}:${selectedLanguage}:${selectedDialect}`;
  const analysis = analysisByKey[cacheKey] || null;

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-6 space-y-5">
      {/* Page Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl text-primary tracking-tight">
            {title}
          </h1>
          <p className="text-sm text-on-surface-variant mt-1">{subtitle}</p>
        </div>
        <LanguageSelector showDialect />
      </div>

      {/* Document Switcher Bar */}
      <div className="stitch-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <FileText className="w-5 h-5 text-secondary shrink-0" />
          <select
            aria-label="Choose active document"
            value={docId}
            onChange={(e) => {
              if (e.target.value) void loadDocument(e.target.value);
            }}
            className="flex-1 w-full min-w-0 max-w-full sm:max-w-md rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm font-medium text-primary focus:outline-none focus:ring-2 focus:ring-secondary min-h-[44px]"
          >
            {documents.length === 0 ? (
              <option value="">No documents uploaded yet</option>
            ) : (
              documents.map((d) => (
                <option key={d.doc_id} value={d.doc_id}>
                  {d.filename} ({d.page_count}p)
                </option>
              ))
            )}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {currentDoc && (
            <>
              <button
                onClick={() => void analyzeCurrent()}
                disabled={analyzing}
                className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] rounded-lg bg-secondary hover:bg-teal-700 text-white text-sm font-semibold disabled:opacity-50"
              >
                {analyzing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
                {analysis ? 'Re-Analyze' : 'Analyze Document'}
              </button>
              <Link
                to={`/workspace/${currentDoc.doc_id}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] rounded-lg bg-surface-low hover:bg-surface-container text-primary text-sm font-semibold border border-outline-variant/60"
              >
                Open Workspace
              </Link>
            </>
          )}
          <Link
            to="/upload"
            className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] rounded-lg bg-white hover:bg-surface-low text-primary text-sm font-semibold border border-outline-variant"
          >
            <Upload className="w-4 h-4 text-secondary" />
            Upload New
          </Link>
        </div>
      </div>

      {error && <StatusBanner variant="error" message={error} onDismiss={clearError} />}

      {/* Empty State when no document exists */}
      {!currentDoc ? (
        <div className="stitch-card p-10 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-surface-low text-secondary flex items-center justify-center mx-auto">
            <Upload className="w-7 h-7" />
          </div>
          <div>
            <h2 className="font-display text-xl text-primary">No document selected yet</h2>
            <p className="text-sm text-on-surface-variant mt-1 max-w-md mx-auto">
              Upload an official PDF, photo, or scanned notice first to use this assistant with real citations.
            </p>
          </div>
          <Link
            to="/upload"
            className="inline-flex items-center gap-2 px-6 py-3 min-h-[44px] rounded-lg bg-secondary hover:bg-teal-700 text-white font-semibold text-sm"
          >
            <Upload className="w-4 h-4" />
            Upload Document
          </Link>
        </div>
      ) : requireAnalysis && !analysis ? (
        <div className="stitch-card p-10 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-secondary-container/50 text-secondary flex items-center justify-center mx-auto">
            {analyzing ? (
              <Loader2 className="w-7 h-7 animate-spin" />
            ) : (
              <Sparkles className="w-7 h-7" />
            )}
          </div>
          <div>
            <h2 className="font-display text-xl text-primary">
              {analyzing
                ? `Reading and analyzing ${currentDoc.filename}…`
                : 'Analyze this document to unlock insights'}
            </h2>
            <p className="text-sm text-on-surface-variant mt-1 max-w-md mx-auto">
              Generate simple-language explanations, voice narration script, eligibility criteria, deadlines, and risk warnings in your selected language.
            </p>
          </div>
          {!analyzing && (
            <button
              onClick={() => void analyzeCurrent()}
              className="inline-flex items-center gap-2 px-6 py-3 min-h-[44px] rounded-lg bg-secondary hover:bg-teal-700 text-white font-semibold text-sm"
            >
              <Sparkles className="w-4 h-4" />
              Analyze in Selected Language
            </button>
          )}
        </div>
      ) : (
        children({ docId, analysis })
      )}
    </div>
  );
};
