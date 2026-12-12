import React, { useState } from 'react';
import { useVoiceStore } from '../../stores/voiceStore';

interface Props {
  disabled?: boolean;
  asking?: boolean;
  answerLanguage: 'en' | 'te' | 'hi';
  onSubmit: (question: string, isVoice?: boolean) => void;
}

export const AskQuestionInput: React.FC<Props> = ({
  disabled = false,
  asking = false,
  answerLanguage,
  onSubmit,
}) => {
  const [value, setValue] = useState('');
  const { startListening, stopListening, assistantState, interimTranscript, voiceError } =
    useVoiceStore();

  const isListening = assistantState === 'LISTENING';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = value.trim();
    if (!cleaned || disabled || asking) return;
    setValue('');
    onSubmit(cleaned, false);
  };

  const handleSpeakToggle = () => {
    if (disabled || asking) return;
    if (isListening) {
      stopListening();
      return;
    }
    startListening(answerLanguage, (transcript) => {
      if (transcript.trim()) {
        onSubmit(transcript.trim(), true);
      }
    });
  };

  return (
    <div className="space-y-2 mt-auto">
      {isListening && (
        <div className="rounded-lg bg-light-surface-container-low border border-light-secondary px-4 py-2 text-[12px] text-light-primary flex items-center gap-2">
          <span className="material-symbols-outlined text-light-secondary animate-pulse text-[18px]" aria-hidden="true">
            mic
          </span>
          <span>
            Listening… {interimTranscript ? `"${interimTranscript}"` : 'Speak your question clearly.'}
          </span>
        </div>
      )}

      {voiceError && (
        <div className="rounded-lg bg-light-warning-container border border-light-warning/40 px-4 py-2 text-[12px] text-light-on-warning-container">
          {voiceError}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-3 flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
      >
        <div className="flex-1 flex items-center gap-2">
          <label htmlFor="ask-input" className="sr-only">
            Type your question
          </label>
          <input
            id="ask-input"
            type="text"
            value={value}
            disabled={disabled || asking}
            onChange={(e) => setValue(e.target.value)}
            placeholder="Type a question or tap Speak..."
            className="min-h-[44px] w-full rounded-lg border border-light-outline-variant bg-light-surface px-4 py-2 text-[14px] text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary disabled:opacity-60"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!isListening && (disabled || asking)}
            onClick={handleSpeakToggle}
            className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-lg border text-[13px] font-semibold transition-colors disabled:opacity-50 ${
              isListening
                ? 'bg-light-error text-white border-light-error'
                : 'border-light-outline-variant bg-light-surface-container-low text-light-primary hover:bg-light-surface-container'
            }`}
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              {isListening ? 'mic_off' : 'mic'}
            </span>
            <span>{isListening ? 'Stop' : 'Speak'}</span>
          </button>

          <button
            type="submit"
            disabled={disabled || asking || !value.trim()}
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2 rounded-lg bg-light-secondary text-light-on-secondary text-[14px] font-semibold hover:opacity-95 disabled:opacity-50"
          >
            <span>Ask</span>
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              send
            </span>
          </button>
        </div>
      </form>
    </div>
  );
};
