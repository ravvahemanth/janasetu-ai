import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  FileImage,
  FileText,
  Loader2,
  Search,
  AlertTriangle,
} from 'lucide-react';
import { documentService } from '../../services/documentService';
import { useDocumentStore } from '../../stores/documentStore';
import type { DocumentSearchResult } from '../../types';

export const DocumentViewer: React.FC = () => {
  const {
    currentDoc,
    activePage,
    setActivePage,
    highlightTarget,
    setHighlightTarget,
  } = useDocumentStore();

  const [viewMode, setViewMode] = useState<'text' | 'preview'>('text');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<DocumentSearchResult[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (!currentDoc || viewMode !== 'preview') return;
    let active = true;
    setPreviewLoading(true);
    documentService
      .getPreview(currentDoc.doc_id, activePage)
      .then((res) => {
        if (active) setPreviewUrl(res.data_url);
      })
      .catch(() => {
        if (active) setPreviewUrl(null);
      })
      .finally(() => {
        if (active) setPreviewLoading(false);
      });
    return () => {
      active = false;
    };
  }, [currentDoc?.doc_id, activePage, viewMode]);

  if (!currentDoc) return null;

  const pageData =
    currentDoc.pages.find((p) => p.page_number === activePage) || currentDoc.pages[0];

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }
    setSearching(true);
    try {
      const hits = await documentService.searchDocument(currentDoc.doc_id, searchQuery.trim(), 5);
      setSearchResults(hits);
      if (hits.length > 0) {
        setHighlightTarget({
          pageNumber: hits[0].page_number,
          paragraphIndex: hits[0].paragraph_index,
          excerpt: hits[0].text,
        });
      }
    } finally {
      setSearching(false);
    }
  };

  const isHighlighted = (para: string, idx: number): boolean => {
    if (!highlightTarget || highlightTarget.pageNumber !== activePage) return false;
    if (highlightTarget.paragraphIndex !== undefined && highlightTarget.paragraphIndex === idx) {
      return true;
    }
    const snippet = highlightTarget.excerpt.slice(0, 60).toLowerCase().trim();
    return snippet.length > 10 && para.toLowerCase().includes(snippet);
  };

  return (
    <div className="bg-white rounded-2xl border border-sand-200 shadow-card flex flex-col h-full min-h-[520px] max-h-[calc(100vh-150px)] overflow-hidden">
      {/* Toolbar */}
      <div className="px-4 py-3 border-b border-sand-200 bg-sand-50/70 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1 bg-white border border-sand-200 rounded-lg p-0.5">
          <button
            onClick={() => setViewMode('text')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
              viewMode === 'text' ? 'bg-teal-600 text-white' : 'text-slate-600 hover:bg-sand-100'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            Extracted Text
          </button>
          <button
            onClick={() => setViewMode('preview')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
              viewMode === 'preview' ? 'bg-teal-600 text-white' : 'text-slate-600 hover:bg-sand-100'
            }`}
          >
            <FileImage className="w-3.5 h-3.5" />
            Original Page
          </button>
        </div>

        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
          <button
            onClick={() => setActivePage(Math.max(1, activePage - 1))}
            disabled={activePage <= 1}
            className="p-1.5 rounded-lg border border-sand-200 bg-white hover:bg-sand-100 disabled:opacity-40"
            aria-label="Previous page"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <span className="px-2 tabular-nums">
            Page {activePage} / {currentDoc.page_count}
          </span>
          <button
            onClick={() => setActivePage(Math.min(currentDoc.page_count, activePage + 1))}
            disabled={activePage >= currentDoc.page_count}
            className="p-1.5 rounded-lg border border-sand-200 bg-white hover:bg-sand-100 disabled:opacity-40"
            aria-label="Next page"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Smart Document Search */}
      <form
        onSubmit={handleSearch}
        className="px-4 py-2.5 border-b border-light-outline-variant/70 flex items-center gap-2 bg-white shrink-0"
      >
        <Search className="w-4 h-4 text-light-on-surface-variant shrink-0" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search document (deadline, income, penalty…)"
          className="flex-1 min-w-0 text-xs sm:text-sm bg-transparent focus:outline-none text-light-on-surface placeholder:text-light-outline"
        />
        <button
          type="submit"
          disabled={searching}
          className="shrink-0 text-xs font-semibold px-3 py-1.5 rounded-lg bg-light-surface-container-low hover:bg-light-surface-container text-light-primary border border-light-outline-variant/60 transition-colors"
        >
          {searching ? 'Searching…' : 'Find'}
        </button>
      </form>

      {searchResults.length > 0 && (
        <div className="px-4 py-2 bg-teal-50/70 border-b border-teal-100 flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="font-semibold text-teal-800 mr-1">Matches:</span>
          {searchResults.map((hit) => (
            <button
              key={hit.chunk_id}
              onClick={() =>
                setHighlightTarget({
                  pageNumber: hit.page_number,
                  paragraphIndex: hit.paragraph_index,
                  excerpt: hit.text,
                })
              }
              className="px-2 py-0.5 rounded-full bg-white border border-teal-200 text-teal-800 hover:bg-teal-100 font-medium"
            >
              P.{hit.page_number} ({Math.round(hit.score * 100)}%)
            </button>
          ))}
          <button
            onClick={() => {
              setSearchResults([]);
              setHighlightTarget(null);
            }}
            className="ml-auto text-slate-500 hover:text-navy-900 underline"
          >
            Clear
          </button>
        </div>
      )}

      {/* Extraction warnings */}
      {currentDoc.extraction_warnings.length > 0 && (
        <div className="px-4 py-2 bg-amber-50 border-b border-amber-200 text-xs text-amber-900 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
          <div>{currentDoc.extraction_warnings.join(' ')}</div>
        </div>
      )}

      {/* Page-by-page Processing Status Strip (clean wrap, no stray scrollbar) */}
      {currentDoc.pages.length > 0 && (
        <div className="px-4 py-2 bg-light-surface-container-low/70 border-b border-light-outline-variant/70 flex flex-wrap items-center gap-1.5 shrink-0">
          <span className="text-[11px] font-semibold text-light-on-surface-variant uppercase tracking-wide shrink-0 mr-1">
            Pages
          </span>
          {currentDoc.pages.map((pg) => {
            const isActive = pg.page_number === activePage;
            const isOcr = pg.extraction_method === 'ocr';
            const needsReview = pg.status === 'needs_review' || pg.extraction_method === 'none';
            return (
              <button
                key={pg.page_number}
                onClick={() => setActivePage(pg.page_number)}
                title={`Page ${pg.page_number} — ${isOcr ? `Tesseract OCR (${pg.ocr_language || 'eng'})` : pg.extraction_method === 'pdf_text' ? 'Native text' : 'No text'} — ${needsReview ? 'Needs Review' : 'Completed'}`}
                className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors ${
                  isActive
                    ? 'bg-light-secondary text-white border-light-secondary'
                    : needsReview
                      ? 'bg-light-warning-container text-light-warning border-light-warning/40'
                      : isOcr
                        ? 'bg-light-surface-container text-light-primary border-light-outline-variant'
                        : 'bg-white text-light-on-surface border-light-outline-variant hover:border-light-primary'
                }`}
              >
                Page {pg.page_number} · {isOcr ? 'OCR' : pg.extraction_method === 'pdf_text' ? 'Text' : 'Empty'}
              </button>
            );
          })}
        </div>
      )}

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-5">
        {viewMode === 'preview' ? (
          <div className="flex flex-col items-center justify-center min-h-[300px]">
            {previewLoading ? (
              <div className="flex items-center gap-2 text-sm text-slate-500">
                <Loader2 className="w-5 h-5 animate-spin text-teal-600" />
                Rendering page preview…
              </div>
            ) : previewUrl ? (
              <img
                src={previewUrl}
                alt={`Page ${activePage} of ${currentDoc.filename}`}
                className="max-w-full rounded-xl border border-sand-200 shadow-sm"
              />
            ) : (
              <p className="text-sm text-slate-500">Preview unavailable for this page.</p>
            )}
          </div>
        ) : pageData && pageData.paragraphs.length > 0 ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium text-slate-500 pb-2 border-b border-sand-100">
              <span>
                Page {pageData.page_number} –{' '}
                {pageData.extraction_method === 'ocr'
                  ? `Tesseract OCR (${pageData.ocr_language || 'eng'})`
                  : pageData.extraction_method === 'pdf_text'
                    ? 'Native text extraction'
                    : 'No text detected'}{' '}
                –{' '}
                <strong
                  className={
                    pageData.status === 'needs_review' ? 'text-amber-700' : 'text-emerald-700'
                  }
                >
                  {pageData.status === 'needs_review' ? 'Needs Review' : 'Completed'}
                </strong>
              </span>
              {pageData.ocr_confidence != null && (
                <span>OCR Confidence: {pageData.ocr_confidence}%</span>
              )}
            </div>
            {pageData.paragraphs.map((para, idx) => {
              const hit = isHighlighted(para, idx);
              return (
                <p
                  key={idx}
                  className={`text-sm leading-relaxed rounded-xl px-3.5 py-2.5 transition-all ${
                    hit
                      ? 'bg-amber-100/90 border border-amber-300 text-navy-950 font-medium shadow-sm ring-2 ring-amber-200/70'
                      : 'text-slate-700 hover:bg-sand-50 border border-transparent'
                  }`}
                >
                  {hit && (
                    <span className="inline-block text-[10px] font-bold uppercase tracking-wider bg-amber-500 text-white px-1.5 py-0.5 rounded mr-2 align-middle">
                      Cited Evidence
                    </span>
                  )}
                  {para}
                </p>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-12 text-sm text-slate-500">
            No readable text extracted on this page. Switch to <strong>Original Page</strong> to inspect it.
          </div>
        )}
      </div>
    </div>
  );
};
