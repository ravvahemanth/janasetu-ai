import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Loader2,
  Plus,
  RefreshCw,
  RotateCcw,
  Shield,
  SwitchCamera,
  Trash2,
  Upload,
  X,
  AlertTriangle,
  ImagePlus,
} from 'lucide-react';

interface CapturedPage {
  id: string;
  file: File;
  previewUrl: string;
}

interface Props {
  open: boolean;
  consent: boolean;
  onConsentChange: (val: boolean) => void;
  onClose: () => void;
  onUploadPages: (files: File[], consent: boolean) => Promise<void>;
}

export const CameraScannerModal: React.FC<Props> = ({
  open,
  consent,
  onConsentChange,
  onClose,
  onUploadPages,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fallbackInputRef = useRef<HTMLInputElement | null>(null);

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [startingCamera, setStartingCamera] = useState(false);
  const [streamReady, setStreamReady] = useState(false);
  const [hasMultipleCameras, setHasMultipleCameras] = useState(false);

  const [pages, setPages] = useState<CapturedPage[]>([]);
  const [mode, setMode] = useState<'live' | 'preview'>('live');
  const [selectedPageIdx, setSelectedPageIdx] = useState<number>(0);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setStreamReady(false);
  }, []);

  const startCamera = useCallback(
    async (preferredFacing: 'environment' | 'user') => {
      setCameraError(null);
      setStreamReady(false);

      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        setCameraError(
          'Live camera access (getUserMedia) is unavailable in this browser or context. Note: browsers require HTTPS or localhost for live camera access.'
        );
        return;
      }

      setStartingCamera(true);
      stopStream();

      try {
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: { ideal: preferredFacing },
              width: { ideal: 1920 },
              height: { ideal: 1080 },
            },
            audio: false,
          });
        } catch {
          // Desktop webcams often reject strict constraints — retry basic video constraint
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setStreamReady(true);

        // Detect if multiple cameras are available for switching
        try {
          const devices = await navigator.mediaDevices.enumerateDevices();
          const videoInputs = devices.filter((d) => d.kind === 'videoinput');
          setHasMultipleCameras(videoInputs.length > 1);
        } catch {
          setHasMultipleCameras(false);
        }
      } catch (err: any) {
        const name = err?.name || '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setCameraError(
            'Camera permission was denied. Please allow camera access in your browser address bar, or use the manual Take Photo / Choose Image fallback below.'
          );
        } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
          setCameraError(
            'No camera was detected on this device. Connect a webcam or use the manual Choose Image fallback below.'
          );
        } else if (name === 'NotReadableError' || name === 'TrackStartError') {
          setCameraError(
            'Your camera is currently in use by another app. Close other video apps and tap Retry.'
          );
        } else {
          setCameraError(
            err instanceof Error
              ? `Could not start camera: ${err.message}`
              : 'Could not start live camera preview.'
          );
        }
      } finally {
        setStartingCamera(false);
      }
    },
    [stopStream]
  );

  // Start/stop camera cleanly with modal lifecycle
  useEffect(() => {
    if (!open) {
      stopStream();
      return;
    }
    if (mode === 'live') {
      void startCamera(facingMode);
    } else {
      stopStream();
    }
    return () => {
      stopStream();
    };
  }, [open, mode, facingMode, startCamera, stopStream]);

  // Revoke object URLs on unmount
  useEffect(() => {
    return () => {
      pages.forEach((p) => URL.revokeObjectURL(p.previewUrl));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!open) return null;

  const handleClose = () => {
    stopStream();
    pages.forEach((p) => URL.revokeObjectURL(p.previewUrl));
    setPages([]);
    setMode('live');
    setSelectedPageIdx(0);
    setCameraError(null);
    setUploadError(null);
    onClose();
  };

  const handleCaptureFrame = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setCameraError('Could not capture photo from camera frame.');
          return;
        }
        const pageNum = pages.length + 1;
        const file = new File([blob], `scanned_page_${pageNum}.jpg`, {
          type: 'image/jpeg',
        });
        const previewUrl = URL.createObjectURL(blob);
        const newPage: CapturedPage = {
          id: `${Date.now()}-${pageNum}`,
          file,
          previewUrl,
        };
        const updated = [...pages, newPage];
        setPages(updated);
        setSelectedPageIdx(updated.length - 1);
        setMode('preview');
        setUploadError(null);
      },
      'image/jpeg',
      0.9
    );
  };

  const handleFallbackFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const additions: CapturedPage[] = [];
    Array.from(fileList).forEach((file, idx) => {
      if (!file.type.startsWith('image/')) return;
      additions.push({
        id: `${Date.now()}-fb-${idx}`,
        file,
        previewUrl: URL.createObjectURL(file),
      });
    });
    if (additions.length === 0) {
      setUploadError('Please choose a valid JPG or PNG image.');
      return;
    }
    const updated = [...pages, ...additions];
    setPages(updated);
    setSelectedPageIdx(updated.length - 1);
    setMode('preview');
    setUploadError(null);
  };

  const handleRetakeSelected = () => {
    const target = pages[selectedPageIdx];
    if (target) {
      URL.revokeObjectURL(target.previewUrl);
      const next = pages.filter((_, idx) => idx !== selectedPageIdx);
      setPages(next);
      setSelectedPageIdx(Math.max(0, next.length - 1));
    }
    setMode('live');
  };

  const handleRemovePage = (idx: number) => {
    const target = pages[idx];
    if (target) URL.revokeObjectURL(target.previewUrl);
    const next = pages.filter((_, i) => i !== idx);
    setPages(next);
    if (next.length === 0) {
      setSelectedPageIdx(0);
      setMode('live');
    } else {
      setSelectedPageIdx(Math.min(selectedPageIdx, next.length - 1));
    }
  };

  const handleUpload = async () => {
    setUploadError(null);
    if (!consent) {
      setUploadError('Please confirm temporary processing consent below before uploading.');
      return;
    }
    if (pages.length === 0) {
      setUploadError('Capture at least one page first.');
      return;
    }
    setUploading(true);
    try {
      await onUploadPages(
        pages.map((p) => p.file),
        true
      );
      handleClose();
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Failed to upload scanned pages.');
    } finally {
      setUploading(false);
    }
  };

  const currentPage = pages[selectedPageIdx];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/75 backdrop-blur-sm p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Document Camera Scanner"
    >
      <div className="bg-white rounded-2xl border border-sand-200 shadow-2xl w-full max-w-3xl max-h-[95vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-sand-200 flex items-center justify-between gap-3 bg-sand-50">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-teal-600 text-white flex items-center justify-center">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-navy-900 leading-tight">
                Document Scanner
              </h2>
              <p className="text-xs text-slate-500">
                {pages.length === 0
                  ? 'Align your document in the frame and capture'
                  : `${pages.length} page${pages.length > 1 ? 's' : ''} captured (order preserved)`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="p-2 rounded-xl text-slate-500 hover:bg-sand-200 hover:text-navy-900 transition-colors"
            aria-label="Close scanner"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Viewport / Preview Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          <div className="relative bg-navy-950 rounded-2xl overflow-hidden aspect-[4/3] sm:aspect-[16/10] flex items-center justify-center">
            {mode === 'live' ? (
              <>
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className={`w-full h-full object-contain ${
                    streamReady ? 'opacity-100' : 'opacity-0'
                  } transition-opacity`}
                />

                {/* Subtle document frame corner guides */}
                {streamReady && (
                  <div className="pointer-events-none absolute inset-6 sm:inset-8 border-2 border-dashed border-teal-300/60 rounded-xl" />
                )}

                {startingCamera && !cameraError && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-white gap-2 p-6 text-center">
                    <Loader2 className="w-8 h-8 animate-spin text-teal-400" />
                    <p className="text-sm font-medium">Requesting camera permission…</p>
                  </div>
                )}

                {cameraError && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-white p-6 text-center bg-navy-900/95 space-y-3">
                    <AlertTriangle className="w-9 h-9 text-amber-400" />
                    <p className="text-sm font-semibold max-w-md leading-relaxed">
                      {cameraError}
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => void startCamera(facingMode)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-semibold"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        Retry Camera
                      </button>
                      <button
                        type="button"
                        onClick={() => fallbackInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-navy-900 hover:bg-sand-100 text-xs font-semibold"
                      >
                        <ImagePlus className="w-3.5 h-3.5" />
                        Take Photo / Choose Image (Fallback)
                      </button>
                    </div>
                  </div>
                )}
              </>
            ) : currentPage ? (
              <div className="relative w-full h-full flex items-center justify-center p-2">
                <img
                  src={currentPage.previewUrl}
                  alt={`Scanned page ${selectedPageIdx + 1}`}
                  className="max-w-full max-h-full object-contain rounded-lg"
                />
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-navy-900/85 text-white text-xs font-bold">
                  Page {selectedPageIdx + 1} of {pages.length}
                </span>
              </div>
            ) : null}
          </div>

          {/* Primary Scanner Controls */}
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {mode === 'live' ? (
              <>
                <button
                  type="button"
                  disabled={!streamReady || startingCamera}
                  onClick={handleCaptureFrame}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm shadow-sm disabled:opacity-40 transition-colors"
                >
                  <Camera className="w-4 h-4" />
                  Capture Photo
                </button>

                {hasMultipleCameras && (
                  <button
                    type="button"
                    disabled={startingCamera}
                    onClick={() =>
                      setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl bg-sand-100 hover:bg-sand-200 text-navy-900 font-semibold text-sm transition-colors"
                  >
                    <SwitchCamera className="w-4 h-4" />
                    Switch Camera
                  </button>
                )}

                {pages.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setMode('preview')}
                    className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl bg-white border border-sand-200 hover:bg-sand-50 text-navy-900 font-semibold text-sm"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    Review {pages.length} Page{pages.length > 1 ? 's' : ''}
                  </button>
                )}
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setMode('live')}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-sand-100 hover:bg-sand-200 text-navy-900 font-semibold text-sm"
                >
                  <Plus className="w-4 h-4 text-teal-700" />
                  Add Another Page
                </button>
                <button
                  type="button"
                  onClick={handleRetakeSelected}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 font-semibold text-sm"
                >
                  <RotateCcw className="w-4 h-4" />
                  Retake Page {selectedPageIdx + 1}
                </button>
                <button
                  type="button"
                  onClick={() => handleRemovePage(selectedPageIdx)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-semibold text-sm"
                >
                  <Trash2 className="w-4 h-4" />
                  Remove
                </button>
              </>
            )}
          </div>

          {/* Multi-Page Filmstrip */}
          {pages.length > 0 && (
            <div className="bg-sand-50 rounded-xl border border-sand-200 p-3">
              <div className="flex items-center justify-between mb-2 text-xs font-semibold text-slate-600">
                <span>Captured Pages ({pages.length})</span>
                <span className="text-[11px] font-normal">Tap any page to inspect or remove</span>
              </div>
              <div className="flex gap-2.5 overflow-x-auto pb-1">
                {pages.map((pg, idx) => (
                  <div
                    key={pg.id}
                    onClick={() => {
                      setSelectedPageIdx(idx);
                      setMode('preview');
                    }}
                    className={`relative shrink-0 w-20 h-24 rounded-lg overflow-hidden border-2 cursor-pointer transition-all ${
                      idx === selectedPageIdx && mode === 'preview'
                        ? 'border-teal-600 ring-2 ring-teal-200'
                        : 'border-sand-200 hover:border-teal-400'
                    }`}
                  >
                    <img
                      src={pg.previewUrl}
                      alt={`Page ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-navy-900/80 text-white text-[10px] font-bold">
                      P.{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemovePage(idx);
                      }}
                      className="absolute top-1 right-1 p-0.5 rounded-full bg-rose-600 text-white hover:bg-rose-700"
                      aria-label={`Remove page ${idx + 1}`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Privacy Consent (mirrored so user can confirm right inside modal) */}
          <label className="flex items-start gap-2.5 p-3 rounded-xl bg-sand-50 border border-sand-200 cursor-pointer text-xs text-slate-700">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => {
                onConsentChange(e.target.checked);
                setUploadError(null);
              }}
              className="mt-0.5 w-4 h-4 rounded text-teal-600 focus:ring-teal-500"
            />
            <span>
              <strong className="text-navy-900 inline-flex items-center gap-1">
                <Shield className="w-3.5 h-3.5 text-emerald-600" />
                Consent:
              </strong>{' '}
              Process these scanned pages temporarily in memory (never stored permanently).
            </span>
          </label>

          {uploadError && (
            <p className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
              {uploadError}
            </p>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3.5 border-t border-sand-200 bg-sand-50 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleClose}
            className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-sand-200 transition-colors"
          >
            Cancel
          </button>

          <button
            type="button"
            disabled={pages.length === 0 || uploading}
            onClick={() => void handleUpload()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-sm disabled:opacity-40 transition-colors"
          >
            {uploading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Uploading & Running OCR…
              </>
            ) : (
              <>
                <Upload className="w-4 h-4" />
                Upload Scanned Document{pages.length > 0 ? ` (${pages.length})` : ''}
              </>
            )}
          </button>
        </div>

        {/* Explicit fallback input — ONLY opened when user explicitly clicks the fallback button */}
        <input
          ref={fallbackInputRef}
          type="file"
          accept="image/*"
          multiple
          capture="environment"
          className="hidden"
          onChange={(e) => {
            handleFallbackFiles(e.target.files);
            e.target.value = '';
          }}
        />
      </div>
    </div>
  );
};
