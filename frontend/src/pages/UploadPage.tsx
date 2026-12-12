import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, CheckCircle2, FileText, ScanLine, ShieldCheck } from 'lucide-react';
import { UploadDropzone } from '../components/upload/UploadDropzone';
import { documentService } from '../services/documentService';

export const UploadPage: React.FC = () => {
  const navigate = useNavigate();
  const [ocrStatus, setOcrStatus] = useState<{
    ocr_available: boolean;
    tesseract_version?: string | null;
    active_languages?: string | null;
    status_message?: string;
  } | null>(null);

  useEffect(() => {
    fetch('/api/v1/documents/ocr-status')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setOcrStatus(d);
      })
      .catch(() => {});
  }, []);

  return (
    <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl text-primary tracking-tight">
          Upload or Scan a Document
        </h1>
        <p className="text-sm text-on-surface-variant mt-1">
          Upload PDF, JPG, or PNG notices — or use the live camera scanner for multi-page paper documents.
        </p>
      </div>

      {/* Real OCR Capabilities Strip */}
      {ocrStatus && (
        <div
          className={`rounded-xl border px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs ${
            ocrStatus.ocr_available
              ? 'bg-secondary-container/30 border-secondary/30 text-primary'
              : 'bg-caution-container border-caution/30 text-caution-on-container'
          }`}
        >
          <span className="flex items-center gap-2 font-semibold">
            <ScanLine className="w-4 h-4 text-secondary shrink-0" />
            {ocrStatus.ocr_available
              ? `Tesseract OCR Ready (${ocrStatus.tesseract_version || 'detected'}) — Languages: ${ocrStatus.active_languages || 'eng'}`
              : ocrStatus.status_message || 'Tesseract OCR unavailable'}
          </span>
          <span className="font-mono text-[11px] opacity-80">
            Max 15 MB • Up to 40 pages
          </span>
        </div>
      )}

      <UploadDropzone
        onUploaded={(doc) => navigate(`/workspace/${doc.doc_id}`)}
      />

      {/* Guidance Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          {
            icon: FileText,
            title: 'Supported Documents',
            desc: 'Government notices, scholarship circulars, welfare schemes, bank letters, insurance policies, and legal notices.',
          },
          {
            icon: Camera,
            title: 'Multi-Page Camera Scan',
            desc: 'Capture clear photos page by page with Retake, Remove, and order preservation — automatically OCR-extracted.',
          },
          {
            icon: ShieldCheck,
            title: 'Temporary & Private',
            desc: 'Files stay only in server memory for your session, are never logged, and can be deleted anytime.',
          },
        ].map(({ icon: Icon, title, desc }) => (
          <div key={title} className="stitch-card p-5 space-y-2">
            <div className="w-10 h-10 rounded-lg bg-surface-low text-secondary flex items-center justify-center">
              <Icon className="w-5 h-5" />
            </div>
            <h2 className="font-semibold text-sm text-primary">{title}</h2>
            <p className="text-xs text-on-surface-variant leading-relaxed">{desc}</p>
          </div>
        ))}
      </div>

      <div className="stitch-inset p-4 flex items-center gap-2.5 text-xs text-primary">
        <CheckCircle2 className="w-4 h-4 text-secondary shrink-0" />
        <span>
          Mixed PDFs with both selectable text and scanned pages are automatically detected page-by-page, preserving original page references.
        </span>
      </div>
    </div>
  );
};
