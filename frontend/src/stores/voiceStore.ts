import { create } from 'zustand';
import { documentService } from '../services/documentService';
import {
  browserSTT,
  browserTTS,
  getBcp47ForLanguage,
  hasTeluguUnicode,
  neuralAudioPlayer,
} from '../services/voiceService';
import type {
  NarrationSegment,
  VoiceAssistantState,
  VoiceCapabilitiesResponse,
  VoiceSpeakerOption,
} from '../types';

const SPEAKER_STORAGE_KEY = 'janasetu_speakers_by_lang';

function loadSavedSpeakers(): Record<string, string> {
  try {
    const raw = localStorage.getItem(SPEAKER_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function saveSpeakers(map: Record<string, string>): void {
  try {
    localStorage.setItem(SPEAKER_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

interface VoiceState {
  assistantState: VoiceAssistantState;
  segments: NarrationSegment[];
  currentSegmentIndex: number;
  savedResumeIndex: number | null;
  lastSpokenAnswer: string;
  interimTranscript: string;
  voiceError: string | null;
  synthesizing: boolean;
  previewing: boolean;
  speechRate: number;
  selectedVoiceURI: string;
  interactionMode: 'voice' | 'text';
  autoExplain: boolean;

  capabilities: VoiceCapabilitiesResponse | null;
  selectedSpeakerByLang: Record<string, string>;
  activeTtsLabel: string;
  lastCacheHit: boolean | null;

  fetchCapabilities: () => Promise<void>;
  getSpeakersForLang: (langCode: string) => VoiceSpeakerOption[];
  getActiveSpeakerId: (langCode: string) => string;
  setSelectedSpeaker: (langCode: string, speakerId: string) => void;
  previewSelectedVoice: (langCode: string, speakerId?: string) => Promise<void>;

  setSegments: (segments: NarrationSegment[]) => void;
  setSpeechRate: (rate: number) => void;
  setSelectedVoiceURI: (uri: string) => void;
  setInteractionMode: (mode: 'voice' | 'text') => void;
  setAutoExplain: (val: boolean) => void;
  setAssistantState: (state: VoiceAssistantState) => void;
  setInterimTranscript: (text: string) => void;
  setVoiceError: (err: string | null) => void;

  startNarrationFrom: (index: number, langCode: string) => void;
  pauseNarration: () => void;
  resumeNarration: (langCode: string) => void;
  interruptForQuestion: () => void;
  speakAnswer: (text: string, langCode: string, onDone?: () => void) => void;
  replayLastAnswer: (langCode: string) => void;
  stopAll: () => void;
  startListening: (
    langCode: string,
    onFinalTranscript: (text: string) => void
  ) => void;
  stopListening: () => void;
}

// Monotonic token so stale async synthesis responses never play after Stop/Pause/Switch
let playbackToken = 0;

export const useVoiceStore = create<VoiceState>((set, get) => ({
  assistantState: 'IDLE',
  segments: [],
  currentSegmentIndex: 0,
  savedResumeIndex: null,
  lastSpokenAnswer: '',
  interimTranscript: '',
  voiceError: null,
  synthesizing: false,
  previewing: false,
  speechRate: Number(localStorage.getItem('janasetu_rate')) || 1.0,
  selectedVoiceURI: '',
  interactionMode: 'voice',
  autoExplain: false,

  capabilities: null,
  selectedSpeakerByLang: loadSavedSpeakers(),
  activeTtsLabel: 'Checking voice engine…',
  lastCacheHit: null,

  fetchCapabilities: async () => {
    try {
      const caps = await documentService.getVoiceCapabilities();
      set({
        capabilities: caps,
        activeTtsLabel: caps.sarvam_configured
          ? `Sarvam ${caps.tts_model}`
          : 'Browser SpeechSynthesis (Fallback)',
      });
    } catch {
      set({
        capabilities: null,
        activeTtsLabel: 'Browser SpeechSynthesis (Offline)',
      });
    }
  },

  getSpeakersForLang: (langCode) => {
    if (langCode === 'bhb' || langCode === 'gon' || langCode === 'lmn') return [];
    const caps = get().capabilities;
    if (!caps?.speakers) return [];
    const bcp47 = getBcp47ForLanguage(langCode);
    if (!bcp47) return [];
    return caps.speakers[bcp47] || [];
  },

  getActiveSpeakerId: (langCode) => {
    const bcp47 = getBcp47ForLanguage(langCode);
    const saved = get().selectedSpeakerByLang[bcp47];
    const list = get().getSpeakersForLang(langCode);
    if (saved && list.some((s) => s.id === saved)) return saved;
    return list[0]?.id || '';
  },

  setSelectedSpeaker: (langCode, speakerId) => {
    // Changing voice never restarts narration unexpectedly.
    const bcp47 = getBcp47ForLanguage(langCode);
    const next = { ...get().selectedSpeakerByLang, [bcp47]: speakerId };
    saveSpeakers(next);
    set({ selectedSpeakerByLang: next, voiceError: null });
  },

  previewSelectedVoice: async (langCode, speakerId) => {
    const caps = get().capabilities;
    if (langCode === 'bhb' || langCode === 'gon' || langCode === 'lmn') {
      set({
        voiceError:
          'Native speech is not available for this experimental language. Please select Telugu, Hindi, Gujarati, or English.',
      });
      return;
    }

    // Stop any running narration cleanly before previewing
    playbackToken += 1;
    neuralAudioPlayer.stop();
    browserTTS.stop();

    const useSpeaker = speakerId || get().getActiveSpeakerId(langCode);
    const pace = get().speechRate;
    const bcp47 = getBcp47ForLanguage(langCode);
    const cacheKey = `preview|${bcp47}|${useSpeaker}|${pace.toFixed(2)}`;

    set({ previewing: true, voiceError: null });

    if (caps?.sarvam_configured) {
      try {
        let url = neuralAudioPlayer.getCachedUrl(cacheKey);
        let cacheHit = true;
        if (!url) {
          const res = await documentService.previewVoice({
            language: bcp47,
            speaker: useSpeaker || undefined,
            pace,
          });
          url = neuralAudioPlayer.cacheBlob(cacheKey, res.blob);
          cacheHit = res.cacheHit;
        }
        set({ previewing: false, lastCacheHit: cacheHit });
        neuralAudioPlayer.playUrl(url, {
          onError: (msg) => set({ voiceError: msg }),
        });
        return;
      } catch (err) {
        set({
          previewing: false,
          voiceError:
            err instanceof Error
              ? `${err.message} (No English voice fallback used for Telugu/Hindi.)`
              : 'Sarvam voice preview failed.',
        });
        return;
      }
    }

    set({ previewing: false });
    const sample =
      bcp47 === 'te-IN'
        ? 'నమస్కారం! జనసేతు AI కి స్వాగతం.'
        : bcp47 === 'hi-IN'
          ? 'नमस्ते! जनसेतु AI में आपका स्वागत है।'
          : 'Hello! Welcome to Janasetu AI.';
    browserTTS.speak(sample, {
      lang: bcp47,
      rate: pace,
      voiceURI: get().selectedVoiceURI || undefined,
      onError: (msg) => set({ voiceError: msg }),
    });
  },

  setSegments: (segments) => {
    // Loading new segments stops active audio cleanly.
    playbackToken += 1;
    neuralAudioPlayer.stop();
    browserTTS.stop();
    set({
      segments,
      currentSegmentIndex: 0,
      savedResumeIndex: null,
      assistantState: 'IDLE',
      synthesizing: false,
    });
  },

  setSpeechRate: (rate) => {
    localStorage.setItem('janasetu_rate', String(rate));
    set({ speechRate: rate });
  },

  setSelectedVoiceURI: (uri) => set({ selectedVoiceURI: uri }),
  setInteractionMode: (mode) => {
    const state = get();
    if (mode === 'text' && state.interactionMode !== 'text') {
      // Safely pause narration (preserving exact resume position) and stop mic when entering Text Mode
      browserSTT.stop();
      const pausedAudio = neuralAudioPlayer.pause();
      if (!pausedAudio) {
        playbackToken += 1;
        browserTTS.stop();
      }
      const keepIdx =
        state.assistantState === 'EXPLAINING' || state.assistantState === 'ANSWERING'
          ? state.currentSegmentIndex
          : state.savedResumeIndex;
      set({
        interactionMode: 'text',
        assistantState:
          state.assistantState === 'EXPLAINING' || state.assistantState === 'ANSWERING'
            ? 'PAUSED'
            : state.assistantState === 'LISTENING'
              ? 'WAITING'
              : state.assistantState,
        savedResumeIndex: keepIdx,
        interimTranscript: '',
        synthesizing: false,
      });
      return;
    }
    set({ interactionMode: mode });
  },
  setAutoExplain: (val) => set({ autoExplain: val }),
  setAssistantState: (assistantState) => set({ assistantState }),
  setInterimTranscript: (interimTranscript) => set({ interimTranscript }),
  setVoiceError: (voiceError) => set({ voiceError }),

  startNarrationFrom: (startIndex, langCode) => {
    const { segments, speechRate, capabilities } = get();
    if (!segments.length || startIndex >= segments.length) {
      set({ assistantState: 'WAITING', currentSegmentIndex: 0, savedResumeIndex: null, synthesizing: false });
      return;
    }

    if (langCode === 'gon' || langCode === 'lmn') {
      set({
        assistantState: 'PAUSED',
        savedResumeIndex: startIndex,
        currentSegmentIndex: startIndex,
        synthesizing: false,
        voiceError:
          'Native speech is not available for this tribal language yet. Read the simplified text below, or switch to Telugu, Hindi, or English for natural audio narration.',
      });
      return;
    }

    const token = ++playbackToken;
    neuralAudioPlayer.stop();
    browserTTS.stop();

    const seg = segments[startIndex];
    // Strict language check: never route Telugu Unicode text to English!
    const effectiveLang = hasTeluguUnicode(seg.text) ? 'te-IN' : getBcp47ForLanguage(langCode);
    const speakerId = get().getActiveSpeakerId(effectiveLang);

    set({
      assistantState: 'EXPLAINING',
      currentSegmentIndex: startIndex,
      savedResumeIndex: null,
      voiceError: null,
    });

    const onSegmentComplete = () => {
      if (token !== playbackToken) return;
      const latest = get();
      if (latest.assistantState !== 'EXPLAINING') return;
      const nextIdx = startIndex + 1;
      if (nextIdx < latest.segments.length) {
        latest.startNarrationFrom(nextIdx, langCode);
      } else {
        set({
          assistantState: 'WAITING',
          currentSegmentIndex: 0,
          savedResumeIndex: null,
          synthesizing: false,
        });
      }
    };

    const runBrowserFallback = (sarvamErrMsg?: string) => {
      if (token !== playbackToken) return;
      if (effectiveLang !== 'en-IN' && !browserTTS.hasMatchingVoice(effectiveLang)) {
        set({
          assistantState: 'PAUSED',
          savedResumeIndex: startIndex,
          synthesizing: false,
          voiceError:
            (sarvamErrMsg ? `${sarvamErrMsg} ` : '') +
            `No native ${effectiveLang === 'te-IN' ? 'Telugu' : 'Hindi'} browser voice is installed. Read the text below — Janasetu AI will not mispronounce it with an English voice.`,
        });
        return;
      }
      set({ synthesizing: false, activeTtsLabel: 'Browser SpeechSynthesis (Fallback)' });
      browserTTS.speak(seg.text, {
        lang: effectiveLang,
        rate: speechRate,
        voiceURI: get().selectedVoiceURI || undefined,
        onEnd: onSegmentComplete,
        onError: (msg) => {
          if (token !== playbackToken) return;
          set({
            assistantState: 'PAUSED',
            savedResumeIndex: startIndex,
            voiceError: sarvamErrMsg ? `${sarvamErrMsg} ${msg}` : msg,
          });
        },
      });
    };

    if (capabilities?.sarvam_configured) {
      const cacheKey = `${effectiveLang}|${speakerId}|${speechRate.toFixed(2)}|${seg.text}`;
      const cachedUrl = neuralAudioPlayer.getCachedUrl(cacheKey);
      if (cachedUrl) {
        set({
          synthesizing: false,
          lastCacheHit: true,
          activeTtsLabel: `Sarvam ${capabilities.tts_model}`,
        });
        neuralAudioPlayer.playUrl(cachedUrl, {
          onEnd: onSegmentComplete,
          onError: (msg) => {
            if (token !== playbackToken) return;
            set({ assistantState: 'PAUSED', savedResumeIndex: startIndex, voiceError: msg });
          },
        });
        return;
      }

      set({ synthesizing: true });
      void documentService
        .synthesizeSpeech({
          text: seg.text,
          language: effectiveLang,
          speaker: speakerId || undefined,
          pace: speechRate,
          output_format: 'mp3',
        })
        .then((res) => {
          if (token !== playbackToken) return;
          const url = neuralAudioPlayer.cacheBlob(cacheKey, res.blob);
          set({
            synthesizing: false,
            lastCacheHit: res.cacheHit,
            activeTtsLabel: `Sarvam ${res.model}`,
          });
          neuralAudioPlayer.playUrl(url, {
            onEnd: onSegmentComplete,
            onError: (msg) => {
              if (token !== playbackToken) return;
              set({ assistantState: 'PAUSED', savedResumeIndex: startIndex, voiceError: msg });
            },
          });
        })
        .catch((err) => {
          if (token !== playbackToken) return;
          runBrowserFallback(err instanceof Error ? err.message : 'Sarvam TTS unavailable.');
        });
      return;
    }

    runBrowserFallback();
  },

  pauseNarration: () => {
    const { currentSegmentIndex, assistantState } = get();
    // If HTML5 Audio is actively playing, pause at exact timestamp inside segment!
    const pausedAudio = neuralAudioPlayer.pause();
    if (!pausedAudio) {
      playbackToken += 1;
      browserTTS.stop();
    }
    if (assistantState === 'EXPLAINING' || assistantState === 'ANSWERING') {
      set({
        assistantState: 'PAUSED',
        savedResumeIndex: currentSegmentIndex,
        synthesizing: false,
      });
    }
  },

  resumeNarration: (langCode) => {
    // If the paused HTML5 Audio clip belongs to this narration, resume seamlessly!
    if (neuralAudioPlayer.isPaused()) {
      set({ assistantState: 'EXPLAINING', voiceError: null });
      neuralAudioPlayer.resume();
      return;
    }
    const { savedResumeIndex, currentSegmentIndex } = get();
    const resumeAt = savedResumeIndex !== null ? savedResumeIndex : currentSegmentIndex;
    get().startNarrationFrom(resumeAt, langCode);
  },

  interruptForQuestion: () => {
    const { assistantState, currentSegmentIndex, savedResumeIndex } = get();
    playbackToken += 1;
    neuralAudioPlayer.stop();
    browserTTS.stop();
    const keepIndex =
      assistantState === 'EXPLAINING'
        ? currentSegmentIndex
        : savedResumeIndex !== null
          ? savedResumeIndex
          : currentSegmentIndex;
    set({
      savedResumeIndex: keepIndex,
      assistantState: 'LISTENING',
      interimTranscript: '',
      voiceError: null,
      synthesizing: false,
    });
  },

  speakAnswer: (text, langCode, onDone) => {
    set({ lastSpokenAnswer: text });

    if (langCode === 'gon' || langCode === 'lmn') {
      set({ assistantState: 'WAITING', synthesizing: false });
      onDone?.();
      return;
    }

    const token = ++playbackToken;
    neuralAudioPlayer.stop();
    browserTTS.stop();

    const { speechRate, capabilities } = get();
    const effectiveLang = hasTeluguUnicode(text) ? 'te-IN' : getBcp47ForLanguage(langCode);
    const speakerId = get().getActiveSpeakerId(effectiveLang);

    set({ assistantState: 'ANSWERING', voiceError: null });

    const done = () => {
      if (token !== playbackToken) return;
      set({ assistantState: 'WAITING', synthesizing: false });
      onDone?.();
    };

    if (capabilities?.sarvam_configured) {
      const cacheKey = `${effectiveLang}|${speakerId}|${speechRate.toFixed(2)}|${text}`;
      const cachedUrl = neuralAudioPlayer.getCachedUrl(cacheKey);
      if (cachedUrl) {
        set({ synthesizing: false, lastCacheHit: true });
        neuralAudioPlayer.playUrl(cachedUrl, {
          onEnd: done,
          onError: (msg) => {
            if (token !== playbackToken) return;
            set({ voiceError: msg });
            done();
          },
        });
        return;
      }

      set({ synthesizing: true });
      void documentService
        .synthesizeSpeech({
          text,
          language: effectiveLang,
          speaker: speakerId || undefined,
          pace: speechRate,
          output_format: 'mp3',
        })
        .then((res) => {
          if (token !== playbackToken) return;
          const url = neuralAudioPlayer.cacheBlob(cacheKey, res.blob);
          set({ synthesizing: false, lastCacheHit: res.cacheHit });
          neuralAudioPlayer.playUrl(url, {
            onEnd: done,
            onError: (msg) => {
              if (token !== playbackToken) return;
              set({ voiceError: msg });
              done();
            },
          });
        })
        .catch((err) => {
          if (token !== playbackToken) return;
          const msg = err instanceof Error ? err.message : 'Sarvam TTS error.';
          set({ synthesizing: false, voiceError: msg });
          done();
        });
      return;
    }

    browserTTS.speak(text, {
      lang: effectiveLang,
      rate: speechRate,
      voiceURI: get().selectedVoiceURI || undefined,
      onEnd: done,
      onError: (msg) => {
        if (token !== playbackToken) return;
        set({ voiceError: msg });
        done();
      },
    });
  },

  replayLastAnswer: (langCode) => {
    const { lastSpokenAnswer } = get();
    if (!lastSpokenAnswer) return;
    get().speakAnswer(lastSpokenAnswer, langCode);
  },

  stopAll: () => {
    playbackToken += 1;
    neuralAudioPlayer.stop();
    browserTTS.stop();
    browserSTT.stop();
    set({ assistantState: 'IDLE', interimTranscript: '', synthesizing: false });
  },

  startListening: (langCode, onFinalTranscript) => {
    if (langCode === 'gon' || langCode === 'lmn') {
      set({
        voiceError:
          'Voice recognition is not natively supported for this tribal language in browsers. Please type your question or switch to Telugu, Hindi, or English for voice input.',
      });
      return;
    }
    if (!browserSTT.isSupported()) {
      set({
        voiceError:
          'Speech recognition is not supported in this browser. Please use Google Chrome or Microsoft Edge, or type your question.',
      });
      return;
    }

    get().interruptForQuestion();

    let finalCaptured = '';
    browserSTT.start(getBcp47ForLanguage(langCode), {
      onResult: (transcript, isFinal) => {
        set({ interimTranscript: transcript });
        if (isFinal) {
          finalCaptured = transcript;
        }
      },
      onError: (err) => {
        set({ voiceError: err, assistantState: 'WAITING' });
      },
      onEnd: () => {
        const text = finalCaptured || get().interimTranscript;
        set({ interimTranscript: '' });
        if (text && text.trim()) {
          onFinalTranscript(text.trim());
        } else if (get().assistantState === 'LISTENING') {
          set({ assistantState: 'WAITING' });
        }
      },
    });
  },

  stopListening: () => {
    browserSTT.stop();
    set((state) => ({
      assistantState: state.assistantState === 'LISTENING' ? 'WAITING' : state.assistantState,
      interimTranscript: '',
      voiceError: null,
    }));
  },
}));
