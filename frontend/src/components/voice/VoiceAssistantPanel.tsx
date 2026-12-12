import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  Headphones,
  Loader2,
  Mic,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  Send,
  Square,
  Volume2,
  AlertCircle,
} from 'lucide-react';
import { documentService } from '../../services/documentService';
import { browserTTS, isContinueCommand } from '../../services/voiceService';
import { useConversationStore } from '../../stores/conversationStore';
import { useDocumentStore } from '../../stores/documentStore';
import { useVoiceStore } from '../../stores/voiceStore';
import type { FullDocumentAnalysis } from '../../types';
import { TextReadingPanel } from './TextReadingPanel';

interface Props {
  analysis: FullDocumentAnalysis;
}

export const VoiceAssistantPanel: React.FC<Props> = ({ analysis }) => {
  const { currentDoc, selectedLanguage, selectedDialect, setHighlightTarget } =
    useDocumentStore();
  const { messagesByDoc, asking, askQuestion, followUpsByDoc } = useConversationStore();
  const {
    assistantState,
    segments,
    currentSegmentIndex,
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
  const [loadingScript, setLoadingScript] = useState(false);

  const docId = currentDoc?.doc_id || '';
  const messages = messagesByDoc[docId] || [];
  const followUps = followUpsByDoc[docId] || [];
  const isTribalLang = selectedLanguage === 'gon' || selectedLanguage === 'lmn';
  const neuralSpeakers = getSpeakersForLang(selectedLanguage);
  const activeSpeakerId = getActiveSpeakerId(selectedLanguage);

  useEffect(() => {
    if (!capabilities) void fetchCapabilities();
  }, [capabilities, fetchCapabilities]);

  // Load browser voices
  useEffect(() => {
    const loadVoices = () => {
      setVoices(browserTTS.getVoices());
    };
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

  // Load structured narration segments whenever analysis changes
  useEffect(() => {
    if (!docId || !analysis) return;
    let active = true;
    setLoadingScript(true);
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
      })
      .finally(() => {
        if (active) setLoadingScript(false);
      });
    return () => {
      active = false;
    };
  }, [docId, analysis.language, analysis.narration_script, setSegments]);

  const handleUserUtterance = async (utterance: string, fromVoice: boolean) => {
    const cleaned = utterance.trim();
    if (!cleaned || !docId) return;

    // Signature Feature: Saying "CONTINUE" resumes exact narration position!
    if (isContinueCommand(cleaned) && (savedResumeIndex !== null || segments.length > 0)) {
      const resumeIdx = savedResumeIndex !== null ? savedResumeIndex : currentSegmentIndex;
      resumeNarration(selectedLanguage);
      if (fromVoice) {
        setVoiceError(null);
      }
      return;
    }

    setAssistantState('THINKING');
    const res = await askQuestion({
      docId,
      question: cleaned,
      language: selectedLanguage,
      dialect: selectedDialect || undefined,
      isVoice: fromVoice,
    });

    if (res) {
      if (res.citations?.length > 0) {
        setHighlightTarget({
          pageNumber: res.citations[0].page_number,
          paragraphIndex: res.citations[0].paragraph_index,
          excerpt: res.citations[0].excerpt,
        });
      }
      speakAnswer(res.spoken_answer || res.answer, selectedLanguage);
    } else {
      setAssistantState('WAITING');
    }
  };

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!textInput.trim()) return;
    const q = textInput;
    setTextInput('');
    void handleUserUtterance(q, false);
  };

  const stateBadge = {
    IDLE: { label: 'Ready to Explain', color: 'bg-slate-100 text-slate-700' },
    EXPLAINING: { label: 'Speaking Explanation', color: 'bg-teal-100 text-teal-800' },
    PAUSED: { label: 'Paused — Position Saved', color: 'bg-amber-100 text-amber-800' },
    LISTENING: { label: 'Listening to Your Question…', color: 'bg-rose-100 text-rose-800' },
    THINKING: { label: 'Searching Document…', color: 'bg-indigo-100 text-indigo-800' },
    ANSWERING: { label: 'Speaking Answer', color: 'bg-emerald-100 text-emerald-800' },
    WAITING: { label: 'Waiting for Next Question', color: 'bg-sky-100 text-sky-800' },
  }[assistantState];

  const activeSegment = segments[currentSegmentIndex];
  const progressPct =
    segments.length > 0
      ? Math.round(((currentSegmentIndex + 1) / segments.length) * 100)
      : 0;

  // Genuine mode switch: Text Mode hides all voice-specific controls and shows TextReadingPanel
  if (interactionMode === 'text') {
    return <TextReadingPanel analysis={analysis} />;
  }

  return (
    <div className="space-y-4">
      {/* Voice Assistant Status Card (Stitch primary navy — flat, crisp, trustworthy) */}
      <div className="rounded-2xl bg-light-primary text-white p-5 border border-light-primary">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-teal-500/20 border border-teal-400/30 flex items-center justify-center">
              {assistantState === 'EXPLAINING' || assistantState === 'ANSWERING' ? (
                <div className="flex items-end gap-0.5 h-5">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <span
                      key={i}
                      className="voice-bar w-1 h-full bg-teal-300 rounded-full"
                    />
                  ))}
                </div>
              ) : assistantState === 'LISTENING' ? (
                <Mic className="w-5 h-5 text-rose-300 animate-pulse" />
              ) : (
                <Headphones className="w-5 h-5 text-teal-300" />
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-bold text-base leading-tight">Voice-First AI Assistant</h3>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-teal-400/20 text-teal-200 border border-teal-400/30">
                  {activeTtsLabel}
                </span>
                {lastCacheHit && (
                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-emerald-400/20 text-emerald-200">
                    Cached
                  </span>
                )}
              </div>
              <span
                className={`inline-block mt-1 text-[11px] font-semibold px-2 py-0.5 rounded-full ${stateBadge.color}`}
              >
                {synthesizing ? 'Generating Neural Voice…' : stateBadge.label}
              </span>
            </div>
          </div>

          {/* Mode Toggle */}
          <div
            className="flex items-center bg-white/10 rounded-lg p-1 text-xs"
            role="group"
            aria-label="Assistant mode"
          >
            <button
              type="button"
              aria-pressed="true"
              onClick={() => setInteractionMode('voice')}
              className="px-3 py-1.5 rounded-md font-semibold bg-light-secondary text-white min-h-[34px]"
            >
              Voice Mode
            </button>
            <button
              type="button"
              onClick={() => setInteractionMode('text')}
              className="px-3 py-1.5 rounded-md font-semibold text-slate-200 hover:bg-white/10 transition-colors min-h-[34px]"
            >
              Text Mode
            </button>
          </div>
        </div>

        {/* Saved Position Indicator */}
        {savedResumeIndex !== null && (
          <div className="mb-3 rounded-xl bg-amber-400/15 border border-amber-300/30 px-3 py-2 text-xs text-amber-100 flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 font-medium">
              <Bookmark className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              Saved exact position: Segment {savedResumeIndex + 1} of {segments.length}
              {segments[savedResumeIndex]?.section_title
                ? ` (${segments[savedResumeIndex].section_title})`
                : ''}
            </span>
            <button
              onClick={() => resumeNarration(selectedLanguage)}
              className="shrink-0 font-bold text-amber-200 hover:text-white underline underline-offset-2"
            >
              Continue Here
            </button>
          </div>
        )}

        {/* Active Narration Segment */}
        <div className="rounded-xl bg-white/10 border border-white/10 p-3.5 mb-4">
          <div className="flex items-center justify-between text-[11px] text-teal-200 mb-1.5">
            <span>
              {activeSegment?.section_title || 'Narration Ready'}
              {activeSegment?.page_reference ? ` • ${activeSegment.page_reference}` : ''}
            </span>
            <span className="tabular-nums">
              {segments.length > 0 ? `${currentSegmentIndex + 1} / ${segments.length}` : '0 / 0'}
            </span>
          </div>
          <p className="text-sm text-white/95 leading-relaxed min-h-[48px]">
            {loadingScript
              ? 'Preparing spoken walkthrough…'
              : activeSegment?.text || analysis.simple_summary}
          </p>
          <div className="mt-3 h-1.5 bg-white/15 rounded-full overflow-hidden">
            <div
              className="h-full bg-teal-400 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Primary Voice Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {assistantState === 'EXPLAINING' ? (
            <button
              onClick={pauseNarration}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-navy-950 font-bold text-sm transition-colors"
            >
              <Pause className="w-4 h-4" />
              Pause
            </button>
          ) : savedResumeIndex !== null ? (
            <button
              onClick={() => resumeNarration(selectedLanguage)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-sm transition-colors"
            >
              <Play className="w-4 h-4" />
              Continue Explanation
            </button>
          ) : (
            <button
              onClick={() => startNarrationFrom(currentSegmentIndex, selectedLanguage)}
              disabled={segments.length === 0 || loadingScript}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-navy-950 font-bold text-sm transition-colors disabled:opacity-50"
            >
              <Play className="w-4 h-4" />
              {currentSegmentIndex > 0 ? 'Play from Here' : 'Explain Aloud'}
            </button>
          )}

          {/* Interrupt & Ask by Voice */}
          {assistantState === 'LISTENING' ? (
            <button
              onClick={stopListening}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-600 text-white font-bold text-sm transition-colors animate-pulse"
            >
              <MicOff className="w-4 h-4" />
              Stop Listening
            </button>
          ) : (
            <button
              onClick={() =>
                startListening(selectedLanguage, (transcript) => {
                  void handleUserUtterance(transcript, true);
                })
              }
              disabled={asking}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white text-navy-900 hover:bg-sand-100 font-bold text-sm transition-colors"
            >
              <Mic className="w-4 h-4 text-rose-600" />
              {assistantState === 'EXPLAINING' ? 'Interrupt & Ask' : 'Ask by Voice'}
            </button>
          )}

          {lastSpokenAnswer && (
            <button
              onClick={() => replayLastAnswer(selectedLanguage)}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold transition-colors"
              title="Replay previous AI answer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Replay Answer
            </button>
          )}

          <button
            onClick={stopAll}
            className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 text-xs font-medium transition-colors"
            title="Stop audio"
          >
            <Square className="w-3.5 h-3.5" />
            Stop
          </button>
        </div>

        {/* Live Interim Speech Transcript */}
        {interimTranscript && (
          <div className="mt-3 rounded-lg bg-rose-500/20 border border-rose-300/40 px-3 py-2 text-xs text-white">
            <span className="font-semibold text-rose-200 mr-1.5">Hearing:</span>
            "{interimTranscript}"
          </div>
        )}

        {/* Honest Tribal Language / Browser Voice Warning */}
        {(voiceError || isTribalLang) && (
          <div className="mt-3 rounded-lg bg-amber-500/20 border border-amber-300/40 px-3 py-2 text-xs text-amber-100 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" />
            <span>
              {voiceError ||
                'Browser speech output/input is not natively available for this tribal language. Read the simplified text below, or switch to Telugu, Hindi, or English for voice playback.'}
            </span>
          </div>
        )}

        {/* Speed, Verified Neural Voice Picker & Preview */}
        <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap items-center gap-3 text-xs text-slate-200">
          <label className="flex items-center gap-1.5">
            <Volume2 className="w-3.5 h-3.5 text-teal-300" />
            <span>Speed:</span>
            <select
              value={speechRate}
              onChange={(e) => setSpeechRate(Number(e.target.value))}
              className="bg-white/15 border border-white/20 rounded-md px-2 py-1 text-white focus:outline-none"
            >
              {[0.75, 0.9, 1.0, 1.1, 1.25, 1.5].map((r) => (
                <option key={r} value={r} className="text-navy-900">
                  {r}x
                </option>
              ))}
            </select>
          </label>

          {capabilities?.sarvam_configured && neuralSpeakers.length > 0 ? (
            <>
              <label className="flex items-center gap-1.5 min-w-0">
                <span>Voice:</span>
                <select
                  aria-label="Select neural voice persona"
                  value={activeSpeakerId}
                  onChange={(e) => setSelectedSpeaker(selectedLanguage, e.target.value)}
                  className="bg-white/15 border border-white/20 rounded-md px-2 py-1 text-white max-w-[210px] truncate focus:outline-none"
                >
                  {neuralSpeakers.map((sp) => (
                    <option key={sp.id} value={sp.id} className="text-navy-900">
                      {sp.label} ({sp.id.split('_')[0]})
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                disabled={previewing}
                onClick={() => void previewSelectedVoice(selectedLanguage, activeSpeakerId)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-teal-500/25 hover:bg-teal-500/40 border border-teal-300/30 text-teal-100 font-semibold transition-colors disabled:opacity-50"
              >
                {previewing ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <Play className="w-3 h-3" />
                )}
                Preview Voice
              </button>
            </>
          ) : voices.length > 0 ? (
            <label className="flex items-center gap-1.5 min-w-0">
              <span>Browser Voice:</span>
              <select
                value={selectedVoiceURI}
                onChange={(e) => setSelectedVoiceURI(e.target.value)}
                className="bg-white/15 border border-white/20 rounded-md px-2 py-1 text-white max-w-[190px] truncate focus:outline-none"
              >
                <option value="" className="text-navy-900">
                  Auto-match language
                </option>
                {voices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI} className="text-navy-900">
                    {v.name} ({v.lang})
                  </option>
                ))}
              </select>
            </label>
          ) : null}
        </div>
      </div>

      {/* Follow-up / Voice Question Box */}
      <form onSubmit={handleTextSubmit} className="flex items-center gap-2">
        <input
          type="text"
          value={textInput}
          onChange={(e) => setTextInput(e.target.value)}
          placeholder='Ask a question, or type "CONTINUE" to resume narration…'
          className="flex-1 rounded-xl border border-sand-200 bg-white px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
        />
        <button
          type="submit"
          disabled={asking || !textInput.trim()}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm disabled:opacity-50 transition-colors"
        >
          {asking ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          <span className="hidden sm:inline">Send</span>
        </button>
      </form>

      {/* Quick Follow-up Chips */}
      {followUps.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {followUps.map((q, i) => (
            <button
              key={i}
              onClick={() => void handleUserUtterance(q, false)}
              className="text-xs px-3 py-1.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200 hover:bg-teal-100 transition-colors"
            >
              {q}
            </button>
          ))}
        </div>
      )}

      {/* Conversation Transcript */}
      <div className="bg-white rounded-2xl border border-sand-200 p-4">
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-sm font-bold text-navy-900">Voice Conversation Transcript</h4>
          <span className="text-[11px] text-slate-500">
            Say <strong>"CONTINUE"</strong> to resume narration
          </span>
        </div>

        {messages.length === 0 ? (
          <p className="text-xs text-slate-500 py-4 text-center">
            Start the explanation above, interrupt anytime with your question, and resume from the exact same sentence.
          </p>
        ) : (
          <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`rounded-xl p-3 text-sm ${
                  m.role === 'user'
                    ? 'bg-teal-600 text-white ml-8'
                    : 'bg-sand-50 text-navy-900 border border-sand-200 mr-8'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] opacity-75 mb-1">
                  <span className="font-semibold">
                    {m.role === 'user' ? (m.is_voice ? 'You (Voice)' : 'You') : 'Janasetu AI'}
                  </span>
                  {m.role === 'assistant' && !m.found_in_document && (
                    <span className="bg-amber-200 text-amber-900 px-1.5 py-0.5 rounded font-bold">
                      Not in document
                    </span>
                  )}
                </div>
                <p className="leading-relaxed whitespace-pre-wrap">{m.content}</p>
                {m.role === 'assistant' && m.citations?.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {m.citations.slice(0, 3).map((cit, idx) => (
                      <button
                        key={idx}
                        onClick={() =>
                          setHighlightTarget({
                            pageNumber: cit.page_number,
                            paragraphIndex: cit.paragraph_index,
                            excerpt: cit.excerpt,
                          })
                        }
                        className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white border border-teal-200 text-teal-800 hover:bg-teal-50"
                      >
                        View Page {cit.page_number}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Narration Script Outline (Jump to any sentence) */}
      {segments.length > 1 && (
        <div className="bg-white rounded-2xl border border-sand-200 p-4">
          <h4 className="text-sm font-bold text-navy-900 mb-2">Narration Sections (Click to Jump)</h4>
          <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
            {segments.map((seg) => {
              const isCurrent = seg.index === currentSegmentIndex;
              const isSaved = seg.index === savedResumeIndex;
              return (
                <button
                  key={seg.index}
                  onClick={() => startNarrationFrom(seg.index, selectedLanguage)}
                  className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-colors flex items-start gap-2 ${
                    isCurrent
                      ? 'bg-teal-50 border border-teal-300 text-navy-900 font-medium'
                      : isSaved
                        ? 'bg-amber-50 border border-amber-300 text-navy-900'
                        : 'hover:bg-sand-50 border border-transparent text-slate-600'
                  }`}
                >
                  <span className="text-[10px] font-bold text-teal-700 shrink-0 mt-0.5">
                    #{seg.index + 1}
                  </span>
                  <span className="flex-1 line-clamp-2">{seg.text}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
