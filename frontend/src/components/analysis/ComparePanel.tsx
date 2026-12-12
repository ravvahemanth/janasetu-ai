import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { documentService } from '../../services/documentService';
import { useDocumentStore } from '../../stores/documentStore';
import type { DocumentCompareResponse, DocumentDiffItem } from '../../types';

type DiffKind = 'added' | 'removed' | 'changed';
type DiffFilter = 'all' | DiffKind;

const ABSENT_RE =
  /^(|none|n\/a|na|-|—|–|not mentioned|not specified|not included|not applicable|not required|absent|removed|no requirement)$/i;

function classifyDiff(item: DocumentDiffItem): DiffKind {
  const a = (item.value_in_a || '').trim();
  const b = (item.value_in_b || '').trim();
  const aEmpty = ABSENT_RE.test(a);
  const bEmpty = ABSENT_RE.test(b);
  if (aEmpty && !bEmpty) return 'added';
  if (!aEmpty && bEmpty) return 'removed';
  return 'changed';
}

function getDiffMeta(kind: DiffKind) {
  switch (kind) {
    case 'added':
      return {
        label: 'Added',
        icon: 'add_circle',
        containerClass: 'bg-light-success-container text-light-on-success-container border border-light-secondary/40',
        badgeClass: 'bg-light-success-container text-light-on-success-container',
      };
    case 'removed':
      return {
        label: 'Removed',
        icon: 'remove_circle',
        containerClass: 'bg-light-error-container text-light-on-error-container border border-light-error/40',
        badgeClass: 'bg-light-error-container text-light-on-error-container',
      };
    default:
      return {
        label: 'Changed',
        icon: 'change_circle',
        containerClass: 'bg-light-warning-container text-light-on-warning-container border border-light-warning/40',
        badgeClass: 'bg-light-warning-container text-light-on-warning-container',
      };
  }
}

function formatUploadDate(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' });
}

export const ComparePanel: React.FC = () => {
  const { currentDoc, documents, selectedLanguage, loadSample } = useDocumentStore();

  const [docAId, setDocAId] = useState<string>(currentDoc?.doc_id || '');
  const [docBId, setDocBId] = useState<string>('');
  const [comparing, setComparing] = useState(false);
  const [loadingSample, setLoadingSample] = useState(false);
  const [result, setResult] = useState<DocumentCompareResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<DiffFilter>('all');

  const resolvedDocAId = docAId || currentDoc?.doc_id || '';
  const docA = documents.find((d) => d.doc_id === resolvedDocAId) || (currentDoc?.doc_id === resolvedDocAId ? currentDoc : undefined);
  const docB = documents.find((d) => d.doc_id === docBId);

  const sameDocumentSelected = Boolean(resolvedDocAId && docBId && resolvedDocAId === docBId);

  const classifiedDiffs = useMemo(() => {
    if (!result) return [];
    return result.key_differences.map((item, idx) => ({
      id: `${idx}-${item.field}`,
      item,
      kind: classifyDiff(item),
    }));
  }, [result]);

  const counts = useMemo(() => {
    const added = classifiedDiffs.filter((d) => d.kind === 'added').length;
    const removed = classifiedDiffs.filter((d) => d.kind === 'removed').length;
    const changed = classifiedDiffs.filter((d) => d.kind === 'changed').length;
    return { total: classifiedDiffs.length, added, removed, changed };
  }, [classifiedDiffs]);

  const visibleDiffs = useMemo(() => {
    if (filter === 'all') return classifiedDiffs;
    return classifiedDiffs.filter((d) => d.kind === filter);
  }, [classifiedDiffs, filter]);

  const handleCompare = async () => {
    if (!resolvedDocAId || !docBId) {
      setError('Please select both an Original document (A) and an Updated document (B).');
      return;
    }
    if (resolvedDocAId === docBId) {
      setError('Please choose two different documents to compare.');
      return;
    }
    setComparing(true);
    setError(null);
    setFilter('all');
    try {
      const res = await documentService.compareDocuments(
        resolvedDocAId,
        docBId,
        selectedLanguage
      );
      setResult(res);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not compare these documents. Please try again.'
      );
    } finally {
      setComparing(false);
    }
  };

  const handleSwap = () => {
    if (!resolvedDocAId && !docBId) return;
    setDocAId(docBId);
    setDocBId(resolvedDocAId);
    setResult(null);
    setError(null);
  };

  const handleLoadSecondSample = async () => {
    setLoadingSample(true);
    setError(null);
    try {
      const v2 = await loadSample('v2');
      if (!resolvedDocAId) {
        setDocAId(v2.doc_id);
      } else {
        setDocBId(v2.doc_id);
      }
      setResult(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load revised sample document.'
      );
    } finally {
      setLoadingSample(false);
    }
  };

  const filterOptions: Array<{ id: DiffFilter; label: string; count: number }> = [
    { id: 'all', label: 'All Changes', count: counts.total },
    { id: 'added', label: 'Added', count: counts.added },
    { id: 'removed', label: 'Removed', count: counts.removed },
    { id: 'changed', label: 'Changed', count: counts.changed },
  ];

  return (
    <div className="max-w-[1080px] flex flex-col gap-6">
      {/* Stitch Header */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-[26px] md:text-[28px] leading-tight text-light-on-surface">
            Compare Two Official Documents
          </h1>
          <p className="text-sm text-light-on-surface-variant mt-1">
            Automatically highlights changed dates, benefit amounts, eligibility rules, and new obligations.
          </p>
        </div>
        <Link
          to="/upload"
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest text-light-primary text-sm font-semibold hover:bg-light-surface-container-low transition-colors self-start sm:self-auto"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            upload_file
          </span>
          <span>Upload New Files</span>
        </Link>
      </header>

      {/* Document Pair Selection Cards (Stitch Side-by-Side) */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4" aria-label="Select documents to compare">
        {/* Document A */}
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-light-on-surface-variant">
              Document A · Original / Previous
            </span>
            {docA && (
              <Link
                to={`/workspace/${docA.doc_id}`}
                className="text-xs font-semibold text-light-secondary hover:underline"
              >
                Open →
              </Link>
            )}
          </div>
          <select
            aria-label="Select original document A"
            value={resolvedDocAId}
            onChange={(e) => {
              setDocAId(e.target.value);
              setResult(null);
              setError(null);
            }}
            className="w-full min-h-[44px] rounded-lg border border-light-outline-variant bg-light-surface px-3 py-2 text-sm font-medium text-light-on-surface focus:outline-none focus:ring-2 focus:ring-light-secondary"
          >
            <option value="">Select original document…</option>
            {documents.map((d) => (
              <option key={d.doc_id} value={d.doc_id}>
                {d.filename} ({d.page_count}p · {d.file_type.toUpperCase()})
              </option>
            ))}
          </select>
          {docA ? (
            <p className="text-xs text-light-on-surface-variant font-mono break-words">
              {docA.file_type.toUpperCase()} · {docA.page_count} page(s)
              {formatUploadDate(docA.created_at) ? ` · Uploaded ${formatUploadDate(docA.created_at)}` : ''}
            </p>
          ) : (
            <p className="text-xs text-light-on-surface-variant">
              Choose the baseline or previous-year notice.
            </p>
          )}
        </div>

        {/* Document B */}
        <div className="bg-light-surface-container-lowest border border-light-secondary rounded-xl p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-light-secondary">
              Document B · Updated / New Notice
            </span>
            {docB && (
              <Link
                to={`/workspace/${docB.doc_id}`}
                className="text-xs font-semibold text-light-secondary hover:underline"
              >
                Open →
              </Link>
            )}
          </div>
          <select
            aria-label="Select updated document B"
            value={docBId}
            onChange={(e) => {
              setDocBId(e.target.value);
              setResult(null);
              setError(null);
            }}
            className="w-full min-h-[44px] rounded-lg border border-light-outline-variant bg-light-surface px-3 py-2 text-sm font-medium text-light-on-surface focus:outline-none focus:ring-2 focus:ring-light-secondary"
          >
            <option value="">Select updated document…</option>
            {documents.map((d) => (
              <option key={d.doc_id} value={d.doc_id}>
                {d.filename} ({d.page_count}p · {d.file_type.toUpperCase()})
              </option>
            ))}
          </select>
          {docB ? (
            <p className="text-xs text-light-on-surface-variant font-mono break-words">
              {docB.file_type.toUpperCase()} · {docB.page_count} page(s)
              {formatUploadDate(docB.created_at) ? ` · Uploaded ${formatUploadDate(docB.created_at)}` : ''}
            </p>
          ) : (
            <p className="text-xs text-light-on-surface-variant">
              Choose the newer or revised notification to compare.
            </p>
          )}
        </div>
      </section>

      {/* Action Bar */}
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => void handleCompare()}
          disabled={!resolvedDocAId || !docBId || sameDocumentSelected || comparing}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-lg bg-light-secondary text-light-on-secondary text-sm font-semibold hover:opacity-90 transition-opacity disabled:opacity-50"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            {comparing ? 'hourglass_top' : 'compare'}
          </span>
          <span>{comparing ? 'Comparing Documents…' : 'Compare Documents'}</span>
        </button>

        <button
          type="button"
          onClick={handleSwap}
          disabled={!resolvedDocAId && !docBId}
          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest text-light-primary text-sm font-semibold hover:bg-light-surface-container-low transition-colors"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            swap_horiz
          </span>
          <span>Swap A ↔ B</span>
        </button>

        <button
          type="button"
          onClick={() => void handleLoadSecondSample()}
          disabled={loadingSample}
          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-lg border border-light-secondary/40 bg-light-secondary/10 text-light-secondary text-sm font-semibold hover:bg-light-secondary/20 transition-colors"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            auto_awesome
          </span>
          <span>{loadingSample ? 'Loading Sample…' : 'Load Revised Sample (v2)'}</span>
        </button>
      </div>

      {/* Same-document / Error feedback */}
      {sameDocumentSelected && (
        <div className="disclaimer-banner rounded-xl border p-3.5 text-sm flex items-center gap-2.5">
          <span className="material-symbols-outlined text-[18px] disclaimer-banner-heading shrink-0" aria-hidden="true">
            warning
          </span>
          <span className="disclaimer-banner-desc">
            Document A and Document B are the same file. Choose a different second document to compare.
          </span>
        </div>
      )}

      {error && (
        <div className="risk-summary-high rounded-xl border p-3.5 text-sm flex items-center gap-2.5" role="alert">
          <span className="material-symbols-outlined text-[18px] risk-summary-high-title shrink-0" aria-hidden="true">
            error
          </span>
          <span className="risk-summary-high-desc">{error}</span>
        </div>
      )}

      {/* Empty State when fewer than 2 documents exist */}
      {documents.length === 0 && (
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-8 text-center">
          <span className="material-symbols-outlined text-[36px] text-light-secondary mb-2" aria-hidden="true">
            compare_arrows
          </span>
          <h2 className="font-title text-lg text-light-on-surface">
            No documents uploaded yet
          </h2>
          <p className="text-sm text-light-on-surface-variant mt-1 max-w-md mx-auto">
            Upload two versions of a government notice, scholarship rulebook, or bank letter to spot every changed date, amount, and condition.
          </p>
          <Link
            to="/upload"
            className="mt-4 inline-flex items-center gap-2 min-h-[44px] px-5 rounded-lg bg-light-secondary text-light-on-secondary text-sm font-semibold hover:opacity-90"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              upload_file
            </span>
            <span>Upload Document</span>
          </Link>
        </div>
      )}

      {/* Comparison Results */}
      {result && (
        <div className="flex flex-col gap-5">
          {/* Dynamic Summary Cards */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-3" aria-label="Comparison summary">
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-4">
              <span className="text-xs font-medium text-light-on-surface-variant">
                Total Changes
              </span>
              <p className="font-headline text-2xl text-light-on-surface tabular-nums mt-1">
                {counts.total}
              </p>
              <p className="text-[11px] text-light-on-surface-variant mt-0.5">
                {result.unchanged_highlights.length} unchanged noted
              </p>
            </div>

            <button
              type="button"
              onClick={() => setFilter(filter === 'added' ? 'all' : 'added')}
              className={`text-left bg-light-success-container border border-light-secondary/40 rounded-xl p-4 transition-all ${
                filter === 'added' ? 'ring-2 ring-light-secondary/50' : ''
              }`}
            >
              <span className="text-xs font-semibold text-light-on-success-container">
                Added
              </span>
              <p className="font-headline text-2xl text-light-on-success-container tabular-nums mt-1">
                {counts.added}
              </p>
              <p className="text-[11px] text-light-on-success-container mt-0.5">
                New in Document B
              </p>
            </button>

            <button
              type="button"
              onClick={() => setFilter(filter === 'removed' ? 'all' : 'removed')}
              className={`risk-summary-high text-left border rounded-xl p-4 transition-all ${
                filter === 'removed' ? 'ring-2 ring-light-error/40' : ''
              }`}
            >
              <span className="text-xs font-semibold risk-summary-high-title">
                Removed
              </span>
              <p className="font-headline text-2xl risk-summary-high-title tabular-nums mt-1">
                {counts.removed}
              </p>
              <p className="text-[11px] risk-summary-high-desc mt-0.5">
                Absent in Document B
              </p>
            </button>

            <button
              type="button"
              onClick={() => setFilter(filter === 'changed' ? 'all' : 'changed')}
              className={`risk-summary-medium text-left border rounded-xl p-4 transition-all ${
                filter === 'changed' ? 'ring-2 ring-light-warning/40' : ''
              }`}
            >
              <span className="text-xs font-semibold risk-summary-medium-title">
                Changed
              </span>
              <p className="font-headline text-2xl risk-summary-medium-title tabular-nums mt-1">
                {counts.changed}
              </p>
              <p className="text-[11px] risk-summary-medium-desc mt-0.5">
                Modified between A &amp; B
              </p>
            </button>
          </section>

          {/* Summary Banner */}
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-title text-base text-light-on-surface">
                Comparison Summary
              </h2>
              <span className="px-2.5 py-0.5 rounded-full bg-light-surface-container-low border border-light-outline-variant text-[11px] font-mono text-light-on-surface-variant">
                {result.ai_powered ? 'AI Comparison' : 'Text Diff'}
              </span>
            </div>
            <p className="text-sm text-light-on-surface leading-relaxed">
              {result.summary}
            </p>
          </div>

          {/* Filter Pills */}
          {counts.total > 0 && (
            <div
              className="flex flex-wrap items-center gap-2"
              role="group"
              aria-label="Filter comparison differences"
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

          {/* Stitch Highlighted Differences Table (Side-by-Side) */}
          <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl overflow-hidden">
            <div className="p-4 border-b border-light-outline-variant bg-light-surface-container-low flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-headline text-xl text-light-on-surface">
                {counts.total === 0
                  ? 'No Key Differences Found'
                  : `${visibleDiffs.length} of ${counts.total} Key ${counts.total === 1 ? 'Change' : 'Changes'}`}
              </h2>
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-light-on-surface-variant">
                <span>A: {result.doc_a_name}</span>
                <span>→</span>
                <span>B: {result.doc_b_name}</span>
              </div>
            </div>

            {counts.total === 0 ? (
              <div className="p-8 text-center text-sm text-light-on-surface-variant">
                No meaningful differences were detected between these two documents. Open either original document to double-check formatting or scanned pages.
              </div>
            ) : visibleDiffs.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-sm text-light-on-surface-variant">
                  No <strong className="text-light-on-surface">{filter}</strong> items in this comparison.
                </p>
                <button
                  type="button"
                  onClick={() => setFilter('all')}
                  className="mt-3 inline-flex items-center justify-center min-h-[40px] px-4 rounded-lg bg-light-primary text-light-on-primary text-sm font-semibold"
                >
                  Show all {counts.total} changes
                </button>
              </div>
            ) : (
              <div className="divide-y divide-light-outline-variant">
                {visibleDiffs.map(({ id, item, kind }) => {
                  const meta = getDiffMeta(kind);
                  return (
                    <article
                      key={id}
                      className="p-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch"
                    >
                      {/* Field & Category */}
                      <div className="md:col-span-3 flex flex-col justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${meta.badgeClass}`}
                            >
                              <span
                                className="material-symbols-outlined text-[13px]"
                                aria-hidden="true"
                              >
                                {meta.icon}
                              </span>
                              {meta.label}
                            </span>
                            {item.category && (
                              <span className="px-2 py-0.5 rounded-full bg-light-surface-container-low border border-light-outline-variant text-[10px] font-medium uppercase text-light-on-surface-variant">
                                {item.category.replace('_', ' ')}
                              </span>
                            )}
                          </div>
                          <h3 className="text-sm font-semibold text-light-primary break-words">
                            {item.field}
                          </h3>
                        </div>
                        {item.impact && (
                          <p className="text-xs text-light-on-surface-variant leading-relaxed">
                            {item.impact}
                          </p>
                        )}
                      </div>

                      {/* Original Document A */}
                      <div className="md:col-span-4 evidence-fact-box border rounded-lg p-3.5 flex flex-col gap-1.5">
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-light-on-surface-variant">
                          Original · {result.doc_a_name}
                        </span>
                        <p className="font-mono text-xs sm:text-sm text-light-on-surface break-words whitespace-pre-wrap leading-relaxed">
                          {item.value_in_a || 'Not specified'}
                        </p>
                      </div>

                      {/* Updated Document B */}
                      <div
                        className={`md:col-span-5 rounded-lg p-3.5 flex items-start justify-between gap-2.5 ${meta.containerClass}`}
                      >
                        <div className="min-w-0 flex flex-col gap-1.5">
                          <span className="text-[11px] font-semibold uppercase tracking-wide">
                            Updated ({meta.label}) · {result.doc_b_name}
                          </span>
                          <p className="font-mono text-xs sm:text-sm font-semibold break-words whitespace-pre-wrap leading-relaxed">
                            {item.value_in_b || 'Removed / not specified'}
                          </p>
                        </div>
                        <span
                          className="material-symbols-outlined text-[20px] shrink-0 mt-0.5"
                          aria-hidden="true"
                        >
                          {meta.icon}
                        </span>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {/* Honest source traceability footer */}
            <div className="px-4 py-3 border-t border-light-outline-variant bg-light-surface-container-low flex flex-wrap items-center justify-between gap-2 text-xs text-light-on-surface-variant">
              <span>
                Page-level citations are not returned by the comparison endpoint. Verify exact wording in each original document.
              </span>
              <div className="flex flex-wrap items-center gap-3">
                {docA && (
                  <Link
                    to={`/workspace/${docA.doc_id}`}
                    className="font-semibold text-light-secondary hover:underline"
                  >
                    Open Original (A)
                  </Link>
                )}
                {docB && (
                  <Link
                    to={`/workspace/${docB.doc_id}`}
                    className="font-semibold text-light-secondary hover:underline"
                  >
                    Open Updated (B)
                  </Link>
                )}
              </div>
            </div>
          </section>

          {/* Date, Amount & Unchanged Highlights */}
          {(result.date_changes.length > 0 ||
            result.amount_changes.length > 0 ||
            result.unchanged_highlights.length > 0) && (
            <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {result.date_changes.length > 0 && (
                <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-4 space-y-2">
                  <h3 className="font-title text-sm text-light-on-surface flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[18px] text-light-warning" aria-hidden="true">
                      schedule
                    </span>
                    Date Changes
                  </h3>
                  <ul className="space-y-1.5 text-xs text-light-on-surface-variant list-disc pl-4">
                    {result.date_changes.map((d, i) => (
                      <li key={i} className="break-words">{d}</li>
                    ))}
                  </ul>
                </div>
              )}

              {result.amount_changes.length > 0 && (
                <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-4 space-y-2">
                  <h3 className="font-title text-sm text-light-on-surface flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[18px] text-light-secondary" aria-hidden="true">
                      payments
                    </span>
                    Amount Changes
                  </h3>
                  <ul className="space-y-1.5 text-xs text-light-on-surface-variant list-disc pl-4">
                    {result.amount_changes.map((a, i) => (
                      <li key={i} className="break-words">{a}</li>
                    ))}
                  </ul>
                </div>
              )}

              {result.unchanged_highlights.length > 0 && (
                <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-4 space-y-2">
                  <h3 className="font-title text-sm text-light-on-surface flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[18px] text-light-primary" aria-hidden="true">
                      check_circle
                    </span>
                    Unchanged Highlights
                  </h3>
                  <ul className="space-y-1.5 text-xs text-light-on-surface-variant list-disc pl-4">
                    {result.unchanged_highlights.map((u, i) => (
                      <li key={i} className="break-words">{u}</li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}

          {/* Disclaimer */}
          <div className="disclaimer-banner rounded-xl border p-3.5 text-xs leading-relaxed flex items-start gap-2.5">
            <span className="material-symbols-outlined text-[18px] disclaimer-banner-heading shrink-0 mt-0.5" aria-hidden="true">
              policy
            </span>
            <p className="disclaimer-banner-desc">{result.disclaimer}</p>
          </div>
        </div>
      )}
    </div>
  );
};
