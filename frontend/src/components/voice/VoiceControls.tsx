import React from 'react';
import type { VoiceAssistantState, VoiceSpeakerOption } from '../../types';

interface Props {
  assistantState: VoiceAssistantState;
  synthesizing: boolean;
  previewing: boolean;
  hasSegments: boolean;
  hasLastAnswer: boolean;
  hasResumePosition: boolean;
  speechRate: number;
  selectedLanguage: string;
  neuralSpeakers: VoiceSpeakerOption[];
  activeSpeakerId: string;
  browserVoices: SpeechSynthesisVoice[];
  selectedVoiceURI: string;
  voiceUnsupported: boolean;
  voiceBrowserDependent: boolean;
  activeTtsLabel: string | null;
  lastCacheHit: boolean;
  onMicClick: () => void;
  onExplainOrResume: () => void;
  onReplay: () => void;
  onPause: () => void;
  onStop: () => void;
  onRateChange: (rate: number) => void;
  onSpeakerChange: (speakerId: string) => void;
  onBrowserVoiceChange: (uri: string) => void;
  onPreviewVoice: () => void;
}

export const VoiceControls: React.FC<Props> = ({
  assistantState,
  synthesizing,
  previewing,
  hasSegments,
  hasLastAnswer,
  hasResumePosition,
  speechRate,
  selectedLanguage,
  neuralSpeakers,
  activeSpeakerId,
  browserVoices,
  selectedVoiceURI,
  voiceUnsupported,
  voiceBrowserDependent,
  activeTtsLabel,
  lastCacheHit,
  onMicClick,
  onExplainOrResume,
  onReplay,
  onPause,
  onStop,
  onRateChange,
  onSpeakerChange,
  onBrowserVoiceChange,
  onPreviewVoice,
}) => {
  const isListening = assistantState === 'LISTENING';
  const isSpeaking = assistantState === 'EXPLAINING' || assistantState === 'ANSWERING';
  const isPaused = assistantState === 'PAUSED';

  const micLabel = isListening
    ? 'Stop Listening'
    : isSpeaking
      ? 'Interrupt & Ask'
      : 'Start Listening';

  return (
    <div className="flex flex-col gap-3 w-full">
      {/* Primary & Secondary Control Bar */}
      <div className="flex flex-wrap items-center justify-center gap-2 pt-3 border-t border-light-outline-variant w-full">
        <button
          type="button"
          onClick={onMicClick}
          disabled={voiceUnsupported}
          className={`inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-opacity hover:opacity-95 disabled:opacity-50 ${
            isListening
              ? 'bg-light-error text-light-on-error'
              : 'bg-light-secondary text-light-on-secondary'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            {isListening ? 'mic_off' : 'mic'}
          </span>
          <span>{micLabel}</span>
        </button>

        {hasSegments && !isSpeaking && (
          <button
            type="button"
            onClick={onExplainOrResume}
            disabled={voiceUnsupported || synthesizing}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-lg bg-light-primary text-light-on-primary text-sm font-semibold hover:opacity-95 disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              {isPaused || hasResumePosition ? 'play_arrow' : 'volume_up'}
            </span>
            <span>
              {synthesizing
                ? 'Preparing…'
                : isPaused || hasResumePosition
                  ? 'Resume'
                  : 'Explain Aloud'}
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={onReplay}
          disabled={!hasLastAnswer || voiceUnsupported}
          className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest text-xs font-semibold text-light-on-surface hover:bg-light-surface-container-low disabled:opacity-50"
        >
          <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
            replay
          </span>
          <span>Replay Answer</span>
        </button>

        <button
          type="button"
          onClick={onPause}
          disabled={!isSpeaking}
          className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest text-xs font-semibold text-light-on-surface hover:bg-light-surface-container-low disabled:opacity-50"
        >
          <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
            pause
          </span>
          <span>Pause</span>
        </button>

        <button
          type="button"
          onClick={onStop}
          disabled={assistantState === 'IDLE'}
          className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest text-xs font-semibold text-light-error hover:bg-light-error-container disabled:opacity-50"
        >
          <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
            stop
          </span>
          <span>Stop</span>
        </button>

        <select
          aria-label="Playback speed"
          value={speechRate}
          onChange={(e) => onRateChange(parseFloat(e.target.value))}
          className="min-h-[40px] rounded-lg border border-light-outline-variant bg-light-surface-container-lowest px-2.5 text-xs font-semibold text-light-on-surface tabular-nums"
        >
          {[0.75, 1, 1.25, 1.5, 2].map((rate) => (
            <option key={rate} value={rate}>
              {rate}x
            </option>
          ))}
        </select>
      </div>

      {/* Speaker Picker & Preview (when neural or browser voice available) */}
      {!voiceUnsupported && (neuralSpeakers.length > 0 || browserVoices.length > 0) && (
        <div className="flex flex-wrap items-center justify-between gap-2 w-full pt-1 text-left">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="text-xs font-medium text-light-on-surface-variant">Speaker:</span>
            {neuralSpeakers.length > 0 ? (
              <select
                aria-label="Neural speaker voice"
                value={activeSpeakerId}
                onChange={(e) => onSpeakerChange(e.target.value)}
                className="min-h-[36px] rounded-lg border border-light-outline-variant bg-light-surface-container-lowest py-1 px-2.5 text-xs font-medium text-light-on-surface"
              >
                {neuralSpeakers.map((sp) => (
                  <option key={sp.id} value={sp.id}>
                    {sp.label} ({sp.gender})
                  </option>
                ))}
              </select>
            ) : (
              <select
                aria-label="Browser voice"
                value={selectedVoiceURI}
                onChange={(e) => onBrowserVoiceChange(e.target.value)}
                className="min-h-[36px] max-w-[240px] rounded-lg border border-light-outline-variant bg-light-surface-container-lowest py-1 px-2.5 text-xs font-medium text-light-on-surface"
              >
                <option value="">Browser default ({selectedLanguage})</option>
                {browserVoices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name} ({v.lang})
                  </option>
                ))}
              </select>
            )}
            {activeTtsLabel && (
              <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface-variant">
                {activeTtsLabel}
                {lastCacheHit ? ' · cached' : ''}
              </span>
            )}
          </div>

          {neuralSpeakers.length > 0 && (
            <button
              type="button"
              onClick={onPreviewVoice}
              disabled={previewing}
              className="inline-flex items-center gap-1 min-h-[36px] text-xs font-semibold text-light-secondary hover:underline disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                volume_up
              </span>
              <span>{previewing ? 'Playing…' : 'Preview Voice'}</span>
            </button>
          )}
        </div>
      )}

      {/* Honest Capability Notice */}
      {voiceUnsupported && (
        <div className="disclaimer-banner w-full rounded-lg border px-3.5 py-2 text-xs flex items-center gap-2 text-left">
          <span className="material-symbols-outlined text-[16px] disclaimer-banner-heading shrink-0" aria-hidden="true">
            info
          </span>
          <span className="disclaimer-banner-desc">
            Voice playback is not yet available for this language. Clear text explanations remain available.
          </span>
        </div>
      )}
      {!voiceUnsupported && voiceBrowserDependent && neuralSpeakers.length === 0 && (
        <div className="disclaimer-banner w-full rounded-lg border px-3.5 py-2 text-xs flex items-center gap-2 text-left">
          <span className="material-symbols-outlined text-[16px] disclaimer-banner-heading shrink-0" aria-hidden="true">
            info
          </span>
          <span className="disclaimer-banner-desc">
            Neural TTS is not yet verified for this language. Using browser speech only when a matching native voice is installed.
          </span>
        </div>
      )}
    </div>
  );
};
