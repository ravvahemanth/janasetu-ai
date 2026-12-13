import React from 'react';
import type { VoiceAssistantState } from '../../types';

interface Props {
  assistantState: VoiceAssistantState;
  languageLabel: string;
  speechRate: number;
  interimTranscript: string;
  voiceError: string | null;
  documentName?: string;
  onPrimaryMicClick: () => void;
  onRetry?: () => void;
  disabled?: boolean;
}

export const VoiceVisualization: React.FC<Props> = ({
  assistantState,
  languageLabel,
  speechRate,
  interimTranscript,
  voiceError,
  documentName,
  onPrimaryMicClick,
  onRetry,
  disabled = false,
}) => {
  const isListening = assistantState === 'LISTENING';
  const isSpeaking = assistantState === 'EXPLAINING' || assistantState === 'ANSWERING';
  const isThinking = assistantState === 'THINKING';
  const isPaused = assistantState === 'PAUSED';
  const showWaveform = isListening || isSpeaking;

  const micButtonClass = isListening
    ? 'bg-light-error text-light-on-error'
    : isSpeaking
      ? 'bg-light-primary text-light-on-primary'
      : 'bg-light-secondary text-light-on-secondary';

  const micIcon = isListening ? 'stop' : isThinking ? 'hourglass_top' : isSpeaking ? 'graphic_eq' : 'mic';

  let heading = "I'm ready to listen";
  let subtext = `Ask me anything about ${documentName || 'your document'}.`;

  if (isListening) {
    heading = 'Listening...';
    subtext = interimTranscript
      ? `“${interimTranscript}”`
      : `Speak your question in ${languageLabel}. Tap Stop when done.`;
  } else if (isThinking) {
    heading = 'Understanding your question...';
    subtext = `Searching ${documentName || 'the uploaded document'} for exact page citations.`;
  } else if (isSpeaking) {
    heading = 'Janasetu is speaking...';
    subtext = `Playing at ${speechRate}x speed · Tap Pause or Interrupt & Ask anytime.`;
  } else if (isPaused) {
    heading = 'Narration paused';
    subtext = 'Resume from your saved position or ask a follow-up question.';
  } else if (voiceError) {
    heading = 'Voice playback paused';
    subtext = voiceError;
  }

  return (
    <div className="flex flex-col items-center text-center gap-3">
      <button
        type="button"
        onClick={onPrimaryMicClick}
        disabled={disabled || isThinking}
        aria-label={isListening ? 'Stop listening' : isSpeaking ? 'Interrupt and ask a question' : 'Start listening'}
        className={`w-20 h-20 rounded-full flex items-center justify-center transition-all hover:opacity-95 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-light-secondary disabled:opacity-50 ${micButtonClass}`}
      >
        <span className="material-symbols-outlined text-[34px]" aria-hidden="true">
          {micIcon}
        </span>
      </button>

      {showWaveform && (
        <div className="flex items-center justify-center gap-1.5 h-10" aria-hidden="true">
          <span className="voice-bar w-1.5 h-4 rounded-full bg-light-secondary" />
          <span className="voice-bar w-1.5 h-8 rounded-full bg-light-secondary" />
          <span className="voice-bar w-1.5 h-10 rounded-full bg-light-primary" />
          <span className="voice-bar w-1.5 h-6 rounded-full bg-light-secondary" />
          <span className="voice-bar w-1.5 h-9 rounded-full bg-light-primary" />
          <span className="voice-bar w-1.5 h-5 rounded-full bg-light-secondary" />
          <span className="voice-bar w-1.5 h-8 rounded-full bg-light-secondary" />
        </div>
      )}

      <div className="max-w-md">
        <h3 className="font-headline text-xl text-light-on-surface">{heading}</h3>
        <p className="text-sm text-light-on-surface-variant mt-0.5 break-words">{subtext}</p>
      </div>

      {voiceError && onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 py-1 rounded-lg bg-light-error-container text-light-on-error-container border border-light-error/40 text-xs font-semibold"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            refresh
          </span>
          Dismiss
        </button>
      )}
    </div>
  );
};
