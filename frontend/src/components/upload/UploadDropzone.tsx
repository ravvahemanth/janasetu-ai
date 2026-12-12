import React, { useRef, useState } from 'react';
import {
  Camera,
  FileUp,
  Loader2,
  Shield,
  Sparkles,
  UploadCloud,
} from 'lucide-react';
import { useDocumentStore } from '../../stores/documentStore';
import type { DocumentSummaryItem } from '../../types';
import { CameraScannerModal } from './CameraScannerModal';

interface Props {
  onUploaded: (doc: DocumentSummaryItem) => void;
}

export const UploadDropzone: React.FC<Props> = ({ onUploaded }) => {
  const { uploadDocument, uploadScannedPages, loadSample } = useDocumentStore();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [dragActive, setDragActive] = useState(false);
  const [consent, setConsent] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [localError, setLocalError] = useState<string | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);

  const validateAndUpload = async (file: File) => {
    setLocalError(null);
    if (!consent) {
      setLocalError('Please check the privacy consent box before uploading your document.');
      return;
    }

    const validExt = /\.(pdf|jpg|jpeg|png)$/i.test(file.name);
    if (!validExt) {
      setLocalError('Only PDF, JPG, and PNG documents are supported.');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setLocalError('File size must be 15 MB or smaller.');
      return;
    }

    setUploading(true);
    setProgress(25);
    const timer = window.setInterval(() => {
      setProgress((p) => (p < 85 ? p + 12 : p));
    }, 280);

    try {
      const doc = await uploadDocument(file, true);
      setProgress(100);
      window.setTimeout(() => onUploaded(doc), 250);
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      window.clearInterval(timer);
      setUploading(false);
    }
  };

  const handleSample = async (variant: 'v1' | 'v2') => {
    setLocalError(null);
    setUploading(true);
    setProgress(45);
    try {
      const doc = await loadSample(variant);
      setProgress(100);
      onUploaded(doc);
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Failed to load sample.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-sand-200 shadow-card p-6 sm:p-8">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          const file = e.dataTransfer.files?.[0];
          if (file) void validateAndUpload(file);
        }}
        className={`relative border-2 border-dashed rounded-2xl p-8 text-center transition-all ${
          dragActive
            ? 'border-teal-600 bg-teal-50/60 scale-[1.01]'
            : 'border-sand-200 bg-sand-50/70 hover:border-teal-400'
        }`}
      >
        <div className="w-14 h-14 mx-auto rounded-2xl bg-teal-100 text-teal-700 flex items-center justify-center mb-4">
          {uploading ? (
            <Loader2 className="w-7 h-7 animate-spin" />
          ) : (
            <UploadCloud className="w-7 h-7" />
          )}
        </div>

        <h3 className="text-lg font-bold text-navy-900">
          {uploading ? 'Extracting text & preparing document…' : 'Drop your official document here'}
        </h3>
        <p className="text-sm text-slate-600 mt-1 max-w-md mx-auto">
          Government notices, scholarship circulars, welfare schemes, bank notices, insurance policies, or legal papers. PDF, JPG, or PNG (max 15 MB).
        </p>

        {uploading && (
          <div className="mt-5 max-w-xs mx-auto">
            <div className="h-2 bg-sand-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-teal-600 to-emerald-500 transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="text-xs font-medium text-teal-700 mt-1.5">{progress}% complete</p>
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm shadow-sm transition-colors disabled:opacity-50"
          >
            <FileUp className="w-4 h-4" />
            Browse Files
          </button>

          <button
            type="button"
            disabled={uploading}
            onClick={() => setScannerOpen(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white hover:bg-sand-100 text-navy-900 border border-sand-200 font-semibold text-sm transition-colors disabled:opacity-50"
          >
            <Camera className="w-4 h-4 text-teal-700" />
            Scan with Camera
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void validateAndUpload(file);
            e.target.value = '';
          }}
        />
      </div>

      {/* Privacy Consent Checkbox */}
      <label className="mt-5 flex items-start gap-3 p-3.5 rounded-xl bg-sand-50 border border-sand-200 cursor-pointer hover:border-teal-300 transition-colors">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => {
            setConsent(e.target.checked);
            setLocalError(null);
          }}
          className="mt-0.5 w-4 h-4 rounded text-teal-600 focus:ring-teal-500"
        />
        <div className="text-xs text-slate-700 leading-relaxed">
          <span className="font-semibold text-navy-900 inline-flex items-center gap-1">
            <Shield className="w-3.5 h-3.5 text-emerald-600" />
            Temporary, privacy-first processing:
          </span>{' '}
          I consent to process this document temporarily in memory to generate explanations. Uploaded files are never stored permanently and can be deleted anytime.
        </div>
      </label>

      {localError && (
        <p className="mt-3 text-sm font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-4 py-2.5">
          {localError}
        </p>
      )}

      {/* Quick Demo Samples */}
      <div className="mt-5 pt-5 border-t border-sand-200 flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-teal-600" />
          No document handy? Try our real demo notifications:
        </span>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={uploading}
            onClick={() => handleSample('v1')}
            className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 transition-colors"
          >
            Load Sample Scholarship (v1)
          </button>
          <button
            type="button"
            disabled={uploading}
            onClick={() => handleSample('v2')}
            className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 transition-colors"
          >
            Load Revised Notice (v2)
          </button>
        </div>
      </div>

      {/* Live Camera Document Scanner Modal */}
      <CameraScannerModal
        open={scannerOpen}
        consent={consent}
        onConsentChange={(val) => {
          setConsent(val);
          setLocalError(null);
        }}
        onClose={() => setScannerOpen(false)}
        onUploadPages={async (files, givenConsent) => {
          setLocalError(null);
          setUploading(true);
          setProgress(35);
          try {
            const doc = await uploadScannedPages(files, givenConsent, 'Scanned_Document');
            setProgress(100);
            onUploaded(doc);
          } finally {
            setUploading(false);
          }
        }}
      />
    </div>
  );
};
