import { apiRequest, getSessionId } from './api';
import type {
  AskQuestionResponse,
  ConversationSummary,
  DocumentCompareResponse,
  DocumentDetail,
  DocumentSearchResult,
  DocumentSummaryItem,
  EligibilityCheckResponse,
  FullDocumentAnalysis,
  GlossaryEntry,
  HealthStatus,
  LanguageOption,
  NarrationScriptResponse,
  VoiceCapabilitiesResponse,
} from '../types';

export const documentService = {
  getHealth: () => apiRequest<HealthStatus>('/health'),

  getLanguages: () => apiRequest<{ languages: LanguageOption[] }>('/api/v1/languages'),

  getGlossary: () => apiRequest<{ glossary: GlossaryEntry[] }>('/api/v1/languages/glossary'),

  submitTranslationFeedback: (payload: {
    language: string;
    original_term: string;
    suggested_translation: string;
    context?: string;
  }) =>
    apiRequest<{ status: string; message: string }>('/api/v1/languages/feedback', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  listDocuments: () => apiRequest<DocumentSummaryItem[]>('/api/v1/documents'),

  getDocument: (docId: string) => apiRequest<DocumentDetail>(`/api/v1/documents/${docId}`),

  uploadDocument: (file: File, consent: boolean) => {
    const form = new FormData();
    form.append('file', file);
    form.append('consent', String(consent));
    return apiRequest<{ document: DocumentSummaryItem; message: string }>(
      '/api/v1/documents/upload',
      { method: 'POST', body: form }
    );
  },

  uploadScannedPages: (files: File[], consent: boolean, title = 'Scanned_Document') => {
    const form = new FormData();
    files.forEach((f) => form.append('files', f));
    form.append('consent', String(consent));
    form.append('title', title);
    return apiRequest<{ document: DocumentSummaryItem; message: string }>(
      '/api/v1/documents/upload-pages',
      { method: 'POST', body: form }
    );
  },

  loadSample: (variant: 'v1' | 'v2' | 'rental' | 'trilingual' = 'v1') =>
    apiRequest<{ document: DocumentSummaryItem; message: string }>(
      `/api/v1/documents/load-sample?variant=${variant}`,
      { method: 'POST' }
    ),

  getPreview: (docId: string, page: number) =>
    apiRequest<{ doc_id: string; page: number; data_url: string; page_count: number }>(
      `/api/v1/documents/${docId}/preview?page=${page}`
    ),

  searchDocument: (docId: string, query: string, topK = 5) =>
    apiRequest<DocumentSearchResult[]>(`/api/v1/documents/${docId}/search`, {
      method: 'POST',
      body: JSON.stringify({ query, top_k: topK }),
    }),

  deleteDocument: (docId: string) =>
    apiRequest<{ deleted: boolean }>(`/api/v1/documents/${docId}`, {
      method: 'DELETE',
    }),

  clearSession: () =>
    apiRequest<{ cleared: boolean; removed_documents: number }>(
      '/api/v1/documents/session/clear',
      { method: 'DELETE' }
    ),

  analyzeDocument: (docId: string, language: string, dialect?: string, simpleMode = true) =>
    apiRequest<FullDocumentAnalysis>(`/api/v1/analysis/${docId}/analyze`, {
      method: 'POST',
      body: JSON.stringify({ language, dialect: dialect || null, simple_mode: simpleMode }),
    }),

  checkEligibility: (docId: string, language: string, userAnswers: Record<string, string>) =>
    apiRequest<EligibilityCheckResponse>(`/api/v1/analysis/${docId}/eligibility-check`, {
      method: 'POST',
      body: JSON.stringify({ language, user_answers: userAnswers }),
    }),

  exportReport: (docId: string, language: string) =>
    apiRequest<{ filename: string; content: string }>(
      `/api/v1/analysis/${docId}/report?language=${encodeURIComponent(language)}`
    ),

  compareDocuments: (docIdA: string, docIdB: string, language: string) =>
    apiRequest<DocumentCompareResponse>('/api/v1/documents/compare', {
      method: 'POST',
      body: JSON.stringify({ doc_id_a: docIdA, doc_id_b: docIdB, language }),
    }),

  askQuestion: (payload: {
    doc_id: string;
    question: string;
    language: string;
    dialect?: string;
    is_voice?: boolean;
    conversation_id?: string | null;
  }) =>
    apiRequest<AskQuestionResponse>('/api/v1/chat/ask', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  listConversations: (docId?: string) =>
    apiRequest<{ conversations: ConversationSummary[] }>(
      `/api/v1/chat/conversations${docId ? `?doc_id=${encodeURIComponent(docId)}` : ''}`
    ),

  getNarrationScript: (docId: string, language: string) =>
    apiRequest<NarrationScriptResponse>(
      `/api/v1/voice/${docId}/narration?language=${encodeURIComponent(language)}`
    ),

  getVoiceCapabilities: () =>
    apiRequest<VoiceCapabilitiesResponse>('/api/v1/voice/capabilities'),

  synthesizeSpeech: async (payload: {
    text: string;
    language: string;
    speaker?: string;
    pace?: number;
    output_format?: 'mp3' | 'wav';
  }): Promise<{ blob: Blob; speaker: string; languageCode: string; cacheHit: boolean; model: string }> => {
    const base = import.meta.env.VITE_API_BASE_URL || '';
    const res = await fetch(`${base}/api/v1/voice/synthesize`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Session-Id': getSessionId(),
      },
      body: JSON.stringify({
        text: payload.text,
        language: payload.language,
        speaker: payload.speaker || null,
        pace: payload.pace ?? 1.0,
        output_format: payload.output_format || 'mp3',
      }),
    });
    if (!res.ok) {
      let detail = `Speech synthesis failed (${res.status})`;
      try {
        const data = await res.json();
        detail = data.detail || detail;
      } catch {
        // ignore
      }
      throw new Error(detail);
    }
    const blob = await res.blob();
    return {
      blob,
      speaker: res.headers.get('X-TTS-Speaker') || payload.speaker || '',
      languageCode: res.headers.get('X-TTS-Language') || payload.language,
      cacheHit: res.headers.get('X-TTS-Cache') === 'HIT',
      model: res.headers.get('X-TTS-Model') || 'bulbul:v4-flash',
    };
  },

  previewVoice: async (payload: {
    language: string;
    speaker?: string;
    pace?: number;
  }): Promise<{ blob: Blob; speaker: string; cacheHit: boolean }> => {
    const base = import.meta.env.VITE_API_BASE_URL || '';
    const res = await fetch(`${base}/api/v1/voice/preview`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Session-Id': getSessionId(),
      },
      body: JSON.stringify({
        language: payload.language,
        speaker: payload.speaker || null,
        pace: payload.pace ?? 1.0,
      }),
    });
    if (!res.ok) {
      let detail = `Voice preview failed (${res.status})`;
      try {
        const data = await res.json();
        detail = data.detail || detail;
      } catch {
        // ignore
      }
      throw new Error(detail);
    }
    const blob = await res.blob();
    return {
      blob,
      speaker: res.headers.get('X-TTS-Speaker') || payload.speaker || '',
      cacheHit: res.headers.get('X-TTS-Cache') === 'HIT',
    };
  },
};
