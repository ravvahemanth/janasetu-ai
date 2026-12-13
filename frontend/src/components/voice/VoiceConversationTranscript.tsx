import React from 'react';
import type { ChatMessage } from '../../types';

interface Props {
  messages: ChatMessage[];
  languageLabel: string;
  savedResumeIndex: number | null;
  totalSegments: number;
  voiceUnsupported: boolean;
  onResumeFromSaved: () => void;
  onJumpToPage: (pageNumber: number, excerpt?: string) => void;
  onReplayText: (text: string) => void;
}

export const VoiceConversationTranscript: React.FC<Props> = ({
  messages,
  languageLabel,
  savedResumeIndex,
  totalSegments,
  voiceUnsupported,
  onResumeFromSaved,
  onJumpToPage,
  onReplayText,
}) => {
  return (
    <div className="flex flex-col gap-3 flex-1">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold text-light-on-surface">
          Conversation Transcript
        </span>
        {savedResumeIndex !== null && totalSegments > 0 && (
          <button
            type="button"
            onClick={onResumeFromSaved}
            className="inline-flex items-center gap-1 text-xs font-semibold text-light-secondary hover:underline"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              play_circle
            </span>
            <span>
              Resume narration (section {savedResumeIndex + 1}/{totalSegments})
            </span>
          </button>
        )}
      </div>

      {messages.length === 0 ? (
        <div className="rounded-xl border border-dashed border-light-outline-variant bg-light-surface-container-low/50 p-5 text-center text-xs text-light-on-surface-variant">
          No questions asked yet. Tap the microphone, pick a suggested question below, or type your own question.
        </div>
      ) : (
        <div className="flex flex-col gap-3 max-h-[340px] overflow-y-auto pr-1">
          {messages.map((msg) => {
            const timeLabel = msg.timestamp
              ? new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
              : '';

            if (msg.role === 'user') {
              return (
                <div key={msg.id} className="flex justify-end">
                  <div className="max-w-[85%] bg-light-primary text-light-on-primary rounded-xl px-4 py-2.5">
                    <p className="text-sm break-words">{msg.content}</p>
                    {timeLabel && (
                      <span className="text-[11px] opacity-80 block mt-1">{timeLabel}</span>
                    )}
                  </div>
                </div>
              );
            }

            const firstCite = msg.citations?.[0];
            return (
              <div
                key={msg.id}
                className="bg-light-surface-container-low border border-light-outline-variant rounded-xl p-4 flex flex-col gap-2 max-w-[92%]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-light-secondary">
                    Janasetu AI · {languageLabel}
                  </span>
                  {firstCite && (
                    <button
                      type="button"
                      onClick={() => onJumpToPage(firstCite.page_number, firstCite.excerpt)}
                      className="px-2 py-0.5 rounded bg-light-surface-container-lowest border border-light-outline-variant font-mono text-[11px] text-light-primary hover:underline"
                    >
                      Page {firstCite.page_number}
                    </button>
                  )}
                </div>

                {!msg.found_in_document && (
                  <p className="text-[11px] font-semibold text-light-warning">
                    Not explicitly found in this document
                  </p>
                )}

                <p className="text-sm text-light-on-surface leading-relaxed break-words whitespace-pre-wrap">
                  {msg.content}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  {!voiceUnsupported ? (
                    <button
                      type="button"
                      onClick={() => onReplayText(msg.content)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-light-secondary hover:underline"
                    >
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        volume_up
                      </span>
                      <span>Replay audio</span>
                    </button>
                  ) : (
                    <span className="text-[11px] text-light-on-surface-variant">Text response</span>
                  )}
                  {timeLabel && (
                    <span className="text-[11px] text-light-on-surface-variant">{timeLabel}</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
