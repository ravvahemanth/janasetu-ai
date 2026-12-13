import React, { useEffect, useState } from 'react';
import { documentService } from '../../services/documentService';
import { browserTTS, isContinueCommand } from '../../services/voiceService';
import { useConversationStore } from '../../stores/conversationStore';
import { useDocumentStore } from '../../stores/documentStore';
import { useVoiceStore } from '../../stores/voiceStore';
import type { FullDocumentAnalysis } from '../../types';
import { TextReadingPanel } from './TextReadingPanel';
import { VoiceControls } from './VoiceControls';
import { VoiceConversationTranscript } from './VoiceConversationTranscript';
import { VoiceVisualization } from './VoiceVisualization';

interface Props {
  analysis: FullDocumentAnalysis;
}

const DEFAULT_SUGGESTIONS = [
  'What is the application deadline?',
  'How much financial assistance is available?',
  'What documents are required?',
  'Who is eligible for this scheme?',
];

const LANG_DISPLAY: Record<string, string> = {
  en: 'English',
  te: 'Telugu (తెలుగు)',
  hi: 'Hindi (हिन्दी)',
  gu: 'Gujarati (ગુજરાતી)',
  bhb: 'Bhili (भीली / ભીલી)',
  gon: 'Gondi',
  lmn: 'Lambadi',
};

export const VoiceAssistantPanel: React.FC<Props> = ({ analysis }) => {
  const { currentDoc, selectedLanguage, selectedDialect, setHighlightTarget } =
    useDocumentStore();
  const { messagesByDoc, asking, askQuestion, followUpsByDoc } = useConversationStore();
  const {
    assistantState,
    segments,
    savedResumeIndex,
    lastSpokenAnswer,
    interimTranscript,
    voiceError,
    synthesizing,
    previewing,
    speechRate,
    selectedVoiceURI,
    interactionMode,
    capabilities,
    activeTtsLabel,
    lastCacheHit,
    fetchCapabilities,
    getSpeakersForLang,
    getActiveSpeakerId,
    setSelectedSpeaker,
    previewSelectedVoice,
    setSegments,
    setSpeechRate,
    setSelectedVoiceURI,
    setInteractionMode,
    setAssistantState,
    setVoiceError,
    startNarrationFrom,
    pauseNarration,
    resumeNarration,
    speakAnswer,
    replayLastAnswer,
    stopAll,
    startListening,
    stopListening,
  } = useVoiceStore();

  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [textInput, setTextInput] = useState('');

  const docId = currentDoc?.doc_id || '';
  const messages = messagesByDoc[docId] || [];
  const followUps = followUpsByDoc[docId] || [];
  const suggestions = followUps.length > 0 ? followUps.slice(0, 4) : DEFAULT_SUGGESTIONS;

  const voiceUnsupported =
    selectedLanguage === 'gon' || selectedLanguage === 'lmn' || selectedLanguage === 'bhb';
  const voiceBrowserDependent = selectedLanguage === 'gu';
  const langLabel = LANG_DISPLAY[selectedLanguage] || selectedLanguage;

  const neuralSpeakers = getSpeakersForLang(selectedLanguage);
  const activeSpeakerId = getActiveSpeakerId(selectedLanguage);

  useEffect(() => {
    if (!capabilities) void fetchCapabilities();
  }, [capabilities, fetchCapabilities]);

  useEffect(() => {
    const loadVoices = () => setVoices(browserTTS.getVoices());
    loadVoices();
    if (browserTTS.isSupported()) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
    return () => {
      if (browserTTS.isSupported()) {
        window.speechSynthesis.onvoiceschanged = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!docId || !analysis) return;
    let active = true;
    documentService
      .getNarrationScript(docId, analysis.language)
      .then((res) => {
        if (active) setSegments(res.segments);
      })
      .catch(() => {
        if (active && analysis.narration_script) {
          setSegments([
            {
              index: 0,
              text: analysis.narration_script,
              section_title: 'Summary',
              page_reference: 'Page 1',
            },
          ]);
        }
      });
    return () => {
      active = false;
    };
  }, [docId, analysis, setSegments]);

  const handleSubmitQuestion = async (rawQuestion: string, isVoice = false) => {
    const q = rawQuestion.trim();
    if (!q || !docId || asking) return;
    setTextInput('');

    if (isContinueCommand(q)) {
      if (savedResumeIndex !== null) {
        resumeNarration(selectedLanguage);
      } else {
        startNarrationFrom(0, selectedLanguage);
      }
      return;
    }

    setAssistantState('THINKING');
    setVoiceError(null);
    const res = await askQuestion({
      docId,
      question: q,
      language: selectedLanguage,
      dialect: selectedDialect || undefined,
      isVoice,
    });

    if (res && !voiceUnsupported) {
      speakAnswer(res.spoken_answer || res.answer, selectedLanguage);
    } else {
      setAssistantState('WAITING');
    }
  };

  const handleMicClick = () => {
    if (voiceUnsupported) return;
    if (assistantState === 'LISTENING') {
      stopListening();
      return;
    }
    if (assistantState === 'EXPLAINING' || assistantState === 'ANSWERING') {
      pauseNarration();
    }
    startListening(selectedLanguage, (finalTranscript) => {
      void handleSubmitQuestion(finalTranscript, true);
    });
  };

  const handleExplainOrResume = () => {
    if (assistantState === 'PAUSED' || savedResumeIndex !== null) {
      resumeNarration(selectedLanguage);
    } else {
      startNarrationFrom(0, selectedLanguage);
    }
  };

  const statusLine =
    assistantState === 'LISTENING'
      ? `Listening · ${langLabel}`
      : assistantState === 'THINKING'
        ? 'Searching document…'
        : assistantState === 'EXPLAINING' || assistantState === 'ANSWERING'
          ? `Speaking · ${langLabel}`
          : voiceUnsupported
            ? `Text explanation · ${langLabel}`
            : `Ready to explain · ${langLabel}`;

  return (
    <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-5 flex flex-col gap-5">
      {/* Assistant Header & Voice / Text Mode Switch */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-light-outline-variant pb-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-full bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              {interactionMode === 'text' ? 'menu_book' : 'graphic_eq'}
            </span>
          </div>
          <div className="min-w-0">
            <h2 className="font-title text-base font-semibold text-light-on-surface truncate">
              {interactionMode === 'text' ? 'Text Reading Assistant' : 'Janasetu Voice Assistant'}
            </h2>
            <p className="text-xs font-medium text-light-secondary truncate">{statusLine}</p>
          </div>
        </div>

        <div
          className="inline-flex items-center gap-1 p-1 rounded-lg bg-light-surface-container-low border border-light-outline-variant"
          role="group"
          aria-label="Interaction Mode"
        >
          <button
            type="button"
            onClick={() => setInteractionMode('voice')}
            aria-pressed={interactionMode === 'voice'}
            className={`px-3 py-1.5 min-h-[36px] rounded-md text-xs font-semibold transition-colors ${
              interactionMode === 'voice'
                ? 'bg-light-secondary text-light-on-secondary'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            Voice Mode
          </button>
          <button
            type="button"
            onClick={() => setInteractionMode('text')}
            aria-pressed={interactionMode === 'text'}
            className={`px-3 py-1.5 min-h-[36px] rounded-md text-xs font-semibold transition-colors ${
              interactionMode === 'text'
                ? 'bg-light-secondary text-light-on-secondary'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            Text Mode
          </button>
        </div>
      </div>

      {/* TEXT MODE — reuses existing dedicated TextReadingPanel */}
      {interactionMode === 'text' ? (
        <TextReadingPanel analysis={analysis} />
      ) : (
        <>
          {/* Central Calm Voice Stage */}
          <div className="bg-light-surface-container-low border border-light-outline-variant rounded-xl p-6 flex flex-col items-center gap-4">
            <VoiceVisualization
              assistantState={assistantState}
              languageLabel={langLabel}
              speechRate={speechRate}
              interimTranscript={interimTranscript}
              voiceError={voiceError}
              documentName={currentDoc?.filename}
              onPrimaryMicClick={handleMicClick}
              onRetry={() => setVoiceError(null)}
              disabled={voiceUnsupported}
            />

            <VoiceControls
              assistantState={assistantState}
              synthesizing={synthesizing}
              previewing={previewing}
              hasSegments={segments.length > 0}
              hasLastAnswer={Boolean(lastSpokenAnswer)}
              hasResumePosition={savedResumeIndex !== null}
              speechRate={speechRate}
              selectedLanguage={selectedLanguage}
              neuralSpeakers={neuralSpeakers}
              activeSpeakerId={activeSpeakerId}
              browserVoices={voices}
              selectedVoiceURI={selectedVoiceURI}
              voiceUnsupported={voiceUnsupported}
              voiceBrowserDependent={voiceBrowserDependent}
              activeTtsLabel={activeTtsLabel}
              lastCacheHit={Boolean(lastCacheHit)}
              onMicClick={handleMicClick}
              onExplainOrResume={handleExplainOrResume}
              onReplay={() => replayLastAnswer(selectedLanguage)}
              onPause={pauseNarration}
              onStop={stopAll}
              onRateChange={setSpeechRate}
              onSpeakerChange={(sp) => setSelectedSpeaker(selectedLanguage, sp)}
              onBrowserVoiceChange={setSelectedVoiceURI}
              onPreviewVoice={() => void previewSelectedVoice(selectedLanguage)}
            />
          </div>

          {/* Conversation Transcript */}
          <VoiceConversationTranscript
            messages={messages}
            languageLabel={langLabel}
            savedResumeIndex={savedResumeIndex}
            totalSegments={segments.length}
            voiceUnsupported={voiceUnsupported}
            onResumeFromSaved={() => resumeNarration(selectedLanguage)}
            onJumpToPage={(pageNumber, excerpt) =>
              setHighlightTarget({ pageNumber, excerpt: excerpt || '' })
            }
            onReplayText={(text) => speakAnswer(text, selectedLanguage)}
          />

          {/* Suggested Questions & Bottom Input */}
          <div className="flex flex-col gap-3 pt-3 border-t border-light-outline-variant">
            <span className="text-xs font-medium text-light-on-surface-variant">
              Ask anything about this document
            </span>
            <div className="flex flex-wrap gap-2">
              {suggestions.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={asking}
                  onClick={() => void handleSubmitQuestion(q, false)}
                  className="px-3 py-1.5 min-h-[36px] rounded-full border border-light-outline-variant bg-light-surface text-xs font-medium text-light-primary hover:bg-light-surface-container-low disabled:opacity-50 text-left"
                >
                  {q}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleSubmitQuestion(textInput, false);
              }}
              className="flex items-center gap-2"
            >
              <label htmlFor="voice-chat-input" className="sr-only">
                Ask anything about this document
              </label>
              <input
                id="voice-chat-input"
                type="text"
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder="Type your question or tap the mic..."
                className="min-w-0 min-h-[44px] flex-1 rounded-lg border border-light-outline-variant bg-light-surface px-3.5 py-2 text-sm text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              />
              {!voiceUnsupported && (
                <button
                  type="button"
                  onClick={handleMicClick}
                  aria-label="Voice input shortcut"
                  className="w-11 h-11 inline-flex items-center justify-center rounded-lg border border-light-outline-variant bg-light-surface-container-low text-light-primary hover:bg-light-surface-container shrink-0"
                >
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    {assistantState === 'LISTENING' ? 'stop' : 'mic'}
                  </span>
                </button>
              )}
              <button
                type="submit"
                disabled={!textInput.trim() || asking}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-lg bg-light-secondary text-light-on-secondary text-sm font-semibold hover:opacity-95 disabled:opacity-50 shrink-0"
              >
                <span>{asking ? 'Asking…' : 'Send'}</span>
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  send
                </span>
              </button>
            </form>
          </div>
        </>
      )}
    </section>
  );
};
