import React from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Info, KeyRound, X } from 'lucide-react';

interface StatusBannerProps {
  variant?: 'error' | 'warning' | 'info' | 'success';
  title?: string;
  message: string;
  onDismiss?: () => void;
  actionLink?: { label: string; to: string };
}

export const StatusBanner: React.FC<StatusBannerProps> = ({
  variant = 'info',
  title,
  message,
  onDismiss,
  actionLink,
}) => {
  const styles = {
    error: 'bg-rose-50 border-rose-200 text-rose-900',
    warning: 'bg-amber-50 border-amber-200 text-amber-900',
    info: 'bg-teal-50 border-teal-200 text-teal-900',
    success: 'bg-emerald-50 border-emerald-200 text-emerald-900',
  };

  const Icon =
    variant === 'error' || variant === 'warning'
      ? AlertTriangle
      : variant === 'success'
        ? CheckCircle2
        : Info;

  const isKeyError = message.toLowerCase().includes('gemini_api_key');

  return (
    <div
      className={`rounded-xl border p-4 flex items-start gap-3 ${styles[variant]}`}
      role="alert"
    >
      {isKeyError ? (
        <KeyRound className="w-5 h-5 shrink-0 mt-0.5 text-amber-700" />
      ) : (
        <Icon className="w-5 h-5 shrink-0 mt-0.5" />
      )}
      <div className="flex-1 text-sm">
        {title && <p className="font-semibold mb-0.5">{title}</p>}
        <p className="leading-relaxed">{message}</p>
        {(actionLink || isKeyError) && (
          <Link
            to={actionLink?.to || '/settings'}
            className="inline-block mt-2 font-semibold underline underline-offset-2 hover:opacity-80"
          >
            {actionLink?.label || 'View Gemini setup instructions →'}
          </Link>
        )}
      </div>
      {onDismiss && (
        <button
          onClick={onDismiss}
          className="p-1 rounded-lg hover:bg-black/5 transition-colors"
          aria-label="Dismiss"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};
