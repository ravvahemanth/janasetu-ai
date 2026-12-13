/**
 * Provider-independent Speech Interfaces:
 * 1. Primary TTS: Sarvam AI Bulbul V4 Flash (server-side proxy via /api/v1/voice/synthesize)
 *    played via HTML5 Audio with real pause/resume/stop state.
 * 2. Fallback TTS: Browser SpeechSynthesis — STRICT RULE: NEVER reads Telugu/Hindi with an English voice!
 * 3. STT: Browser SpeechRecognition (kept separate from TTS).
 */

export interface SpeechRecognitionResultCallback {
  onResult: (transcript: string, isFinal: boolean) => void;
  onError: (errorMessage: string) => void;
  onEnd: () => void;
}

export interface TTSProvider {
  isSupported: () => boolean;
  getVoices: () => SpeechSynthesisVoice[];
  hasMatchingVoice: (lang: string) => boolean;
  speak: (
    text: string,
    opts: {
      lang: string;
      rate?: number;
      voiceURI?: string;
      onEnd?: () => void;
      onError?: (msg: string) => void;
    }
  ) => void;
  stop: () => void;
}

export interface STTProvider {
  isSupported: () => boolean;
  start: (lang: string, callbacks: SpeechRecognitionResultCallback) => void;
  stop: () => void;
}

export function hasTeluguUnicode(text: string): boolean {
  return /[\u0C00-\u0C7F]/.test(text || '');
}

export function hasDevanagariUnicode(text: string): boolean {
  return /[\u0900-\u097F]/.test(text || '');
}

/**
 * HTML5 Audio Player for Sarvam Neural TTS streams/blobs.
 * Maintains real pause/resume position inside an audio clip.
 */
class NeuralAudioPlayer {
  private audio: HTMLAudioElement | null = null;
  private activeUrl: string | null = null;
  private sessionCache = new Map<string, string>(); // key -> objectURL

  getCachedUrl(key: string): string | undefined {
    return this.sessionCache.get(key);
  }

  cacheBlob(key: string, blob: Blob): string {
    const existing = this.sessionCache.get(key);
    if (existing) return existing;
    const url = URL.createObjectURL(blob);
    this.sessionCache.set(key, url);
    return url;
  }

  playUrl(
    url: string,
    opts: {
      playbackRate?: number;
      onEnd?: () => void;
      onError?: (msg: string) => void;
    }
  ): void {
    this.stop();
    const el = new Audio(url);
    el.preload = 'auto';
    el.playbackRate = 1.0; // Pace is already applied server-side by Sarvam Bulbul V4 Flash
    el.onended = () => {
      if (this.audio === el) {
        this.audio = null;
        this.activeUrl = null;
        opts.onEnd?.();
      }
    };
    el.onerror = () => {
      if (this.audio === el) {
        this.audio = null;
        this.activeUrl = null;
        opts.onError?.('Unable to play generated audio in this browser.');
      }
    };
    this.audio = el;
    this.activeUrl = url;
    el.play().catch((err) => {
      opts.onError?.(
        err instanceof Error
          ? `Audio playback blocked or failed: ${err.message}`
          : 'Audio playback was blocked by the browser. Tap Play again.'
      );
    });
  }

  pause(): boolean {
    if (this.audio && !this.audio.paused) {
      this.audio.pause();
      return true;
    }
    return false;
  }

  resume(): boolean {
    if (this.audio && this.audio.paused && this.activeUrl) {
      void this.audio.play();
      return true;
    }
    return false;
  }

  isPaused(): boolean {
    return Boolean(this.audio && this.audio.paused && this.activeUrl);
  }

  stop(): void {
    if (this.audio) {
      this.audio.pause();
      this.audio.currentTime = 0;
      this.audio.onended = null;
      this.audio.onerror = null;
      this.audio = null;
      this.activeUrl = null;
    }
  }

  clearCache(): void {
    this.stop();
    for (const url of this.sessionCache.values()) {
      URL.revokeObjectURL(url);
    }
    this.sessionCache.clear();
  }
}

export const neuralAudioPlayer = new NeuralAudioPlayer();

// Track active utterance to prevent garbage-collection cutoffs in Chrome
let activeUtterance: SpeechSynthesisUtterance | null = null;

function findNativeVoice(lang: string, voiceURI?: string): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  const prefix = lang.split('-')[0].toLowerCase();

  if (voiceURI) {
    const chosen = voices.find((v) => v.voiceURI === voiceURI);
    // Strict guard: never allow an English voice to read Telugu/Hindi!
    if (chosen && chosen.lang.toLowerCase().startsWith(prefix)) {
      return chosen;
    }
  }

  return (
    voices.find((v) => v.lang.toLowerCase() === lang.toLowerCase()) ||
    voices.find((v) => v.lang.toLowerCase().startsWith(prefix)) ||
    null
  );
}

export const browserTTS: TTSProvider = {
  isSupported: () => typeof window !== 'undefined' && 'speechSynthesis' in window,

  getVoices: () => {
    if (!browserTTS.isSupported()) return [];
    return window.speechSynthesis.getVoices();
  },

  hasMatchingVoice: (lang: string) => Boolean(findNativeVoice(lang)),

  speak: (text, { lang, rate = 0.95, voiceURI, onEnd, onError }) => {
    if (!browserTTS.isSupported()) {
      onError?.('Text-to-speech is not supported in this browser.');
      return;
    }

    // Strict Telugu/Hindi guard: NEVER silently use an English voice!
    const effectiveLang = hasTeluguUnicode(text) ? 'te-IN' : lang;
    const match = findNativeVoice(effectiveLang, voiceURI);
    const prefix = effectiveLang.split('-')[0].toLowerCase();

    if (!match && prefix !== 'en') {
      onError?.(
        `No native ${prefix === 'te' ? 'Telugu' : 'Hindi'} voice is installed in this browser, and Janasetu AI refuses to read it with an English voice. Configure Sarvam AI Neural TTS for clear natural pronunciation.`
      );
      return;
    }

    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = effectiveLang;
      utterance.rate = Math.max(0.6, Math.min(1.8, rate));
      if (match) utterance.voice = match;

      utterance.onend = () => {
        activeUtterance = null;
        onEnd?.();
      };
      utterance.onerror = (event) => {
        activeUtterance = null;
        if (event.error !== 'interrupted' && event.error !== 'canceled') {
          onError?.(`Speech output error: ${event.error}`);
        }
      };

      activeUtterance = utterance;
      window.speechSynthesis.speak(utterance);
    } catch (err) {
      onError?.(err instanceof Error ? err.message : 'Unable to start speech playback.');
    }
  },

  stop: () => {
    if (browserTTS.isSupported()) {
      window.speechSynthesis.cancel();
      activeUtterance = null;
    }
  },
};

type AnySpeechRecognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: any) => void) | null;
  onerror: ((event: any) => void) | null;
  onend: (() => void) | null;
};

let activeRecognition: AnySpeechRecognition | null = null;

function getSpeechRecognitionCtor(): (new () => AnySpeechRecognition) | null {
  if (typeof window === 'undefined') return null;
  const w = window as any;
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export const browserSTT: STTProvider = {
  isSupported: () => Boolean(getSpeechRecognitionCtor()),

  start: (lang, callbacks) => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      callbacks.onError(
        'Speech recognition is not supported in this browser. Please use Chrome/Edge or type your question.'
      );
      return;
    }

    if (activeRecognition) {
      try {
        activeRecognition.abort();
      } catch {
        // ignore
      }
    }

    const rec = new Ctor();
    rec.lang = lang;
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    rec.onresult = (event: any) => {
      let interim = '';
      let finalText = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const txt = res[0]?.transcript || '';
        if (res.isFinal) {
          finalText += txt;
        } else {
          interim += txt;
        }
      }
      if (finalText.trim()) {
        callbacks.onResult(finalText.trim(), true);
      } else if (interim.trim()) {
        callbacks.onResult(interim.trim(), false);
      }
    };

    rec.onerror = (event: any) => {
      if (event.error === 'no-speech') {
        callbacks.onError('No speech detected. Tap the microphone and speak again.');
      } else if (event.error === 'not-allowed') {
        callbacks.onError('Microphone permission was denied. Please allow microphone access.');
      } else if (event.error !== 'aborted') {
        callbacks.onError(`Voice recognition error: ${event.error}`);
      }
    };

    rec.onend = () => {
      activeRecognition = null;
      callbacks.onEnd();
    };

    activeRecognition = rec;
    try {
      rec.start();
    } catch (err) {
      callbacks.onError(err instanceof Error ? err.message : 'Unable to start microphone.');
    }
  },

  stop: () => {
    if (activeRecognition) {
      const rec = activeRecognition;
      activeRecognition = null;
      rec.onresult = null;
      rec.onerror = null;
      rec.onend = null;
      try {
        rec.abort();
      } catch {
        try {
          rec.stop();
        } catch {
          // ignore
        }
      }
    }
  },
};

export function isContinueCommand(text: string): boolean {
  const norm = text.toLowerCase().trim();
  const triggers = [
    'continue',
    'resume',
    'keep going',
    'go on',
    'next',
    'carry on',
    'aage badho',
    'jaari rakho',
    'చెప్పండి',
    'కొనసాగించు',
    'జారీ',
    'आगे',
    'जारी',
  ];
  return triggers.some((t) => norm === t || norm.includes(t));
}

export function hasGujaratiUnicode(text: string): boolean {
  return /[\u0A80-\u0AFF]/.test(text || '');
}

export function getBcp47ForLanguage(langCode: string): string {
  switch (langCode) {
    case 'te':
    case 'te-IN':
      return 'te-IN';
    case 'hi':
    case 'hi-IN':
      return 'hi-IN';
    case 'gu':
    case 'gu-IN':
      return 'gu-IN';
    case 'bhb':
      return '';
    case 'gon':
      return 'hi-IN';
    case 'lmn':
      return 'te-IN';
    default:
      return 'en-IN';
  }
}
