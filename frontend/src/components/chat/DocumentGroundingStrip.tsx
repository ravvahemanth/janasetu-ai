import React from 'react';
import { Link } from 'react-router-dom';
import type { DocumentDetail, DocumentSummaryItem } from '../../types';

interface Props {
  documents: DocumentSummaryItem[];
  currentDoc: DocumentDetail | null;
  onSelectDoc: (docId: string) => void;
}

export const DocumentGroundingStrip: React.FC<Props> = ({
  documents,
  currentDoc,
  onSelectDoc,
}) => {
  if (!currentDoc) {
    return (
      <section className="bg-light-surface-container-low border border-light-outline-variant rounded-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 text-[13px] font-semibold text-light-on-surface">
          <span className="material-symbols-outlined text-light-warning text-[20px]" aria-hidden="true">
            info
          </span>
          <span>No document selected. Upload a PDF or scanned image to ask grounded questions.</span>
        </div>
        <Link
          to="/upload"
          className="text-[12px] font-semibold text-light-secondary hover:underline shrink-0"
        >
          Upload Document →
        </Link>
      </section>
    );
  }

  return (
    <section className="bg-light-surface-container-low border border-light-outline-variant rounded-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2.5 min-w-0 flex-1">
        <span className="material-symbols-outlined text-light-secondary text-[20px] shrink-0" aria-hidden="true">
          fact_check
        </span>
        <span className="text-[13px] text-light-on-surface min-w-0">
          Grounded in{' '}
          <strong className="font-semibold break-all">{currentDoc.filename}</strong>{' '}
          <span className="font-mono text-[12px] text-light-on-surface-variant">
            ({currentDoc.doc_id.slice(0, 8)})
          </span>{' '}
          · {currentDoc.page_count} page{currentDoc.page_count === 1 ? '' : 's'} indexed
        </span>

        {documents.length > 1 && (
          <select
            aria-label="Switch active document"
            value={currentDoc.doc_id}
            onChange={(e) => {
              if (e.target.value) onSelectDoc(e.target.value);
            }}
            className="text-[12px] font-medium rounded-md border border-light-outline-variant bg-white px-2.5 py-1 text-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary max-w-[220px]"
          >
            {documents.map((d) => (
              <option key={d.doc_id} value={d.doc_id}>
                {d.filename}
              </option>
            ))}
          </select>
        )}
      </div>

      <Link
        to={`/workspace/${currentDoc.doc_id}`}
        className="text-[12px] font-semibold text-light-primary hover:underline shrink-0"
      >
        View Original PDF →
      </Link>
    </section>
  );
};
