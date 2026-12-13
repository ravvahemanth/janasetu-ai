import { create } from 'zustand';
import { documentService } from '../services/documentService';
import type {
  DocumentDetail,
  DocumentSummaryItem,
  FullDocumentAnalysis,
  HealthStatus,
  LanguageOption,
} from '../types';

interface HighlightTarget {
  pageNumber: number;
  excerpt: string;
  paragraphIndex?: number;
}

interface DocumentState {
  health: HealthStatus | null;
  languages: LanguageOption[];
  documents: DocumentSummaryItem[];
  currentDoc: DocumentDetail | null;
  analysisByKey: Record<string, FullDocumentAnalysis>;
  selectedLanguage: string;
  selectedDialect: string;
  simpleMode: boolean;
  highContrast: boolean;
  textScale: 'normal' | 'large' | 'xlarge';
  activePage: number;
  highlightTarget: HighlightTarget | null;
  loading: boolean;
  analyzing: boolean;
  error: string | null;

  fetchHealth: () => Promise<void>;
  fetchLanguages: () => Promise<void>;
  fetchDocuments: () => Promise<void>;
  loadDocument: (docId: string) => Promise<void>;
  uploadDocument: (file: File, consent: boolean) => Promise<DocumentSummaryItem>;
  uploadScannedPages: (files: File[], consent: boolean, title?: string) => Promise<DocumentSummaryItem>;
  loadSample: (variant?: 'v1' | 'v2' | 'rental' | 'trilingual') => Promise<DocumentSummaryItem>;
  deleteDocument: (docId: string) => Promise<void>;
  clearSession: () => Promise<void>;
  analyzeCurrent: (language?: string, dialect?: string) => Promise<FullDocumentAnalysis | null>;

  setLanguage: (code: string, dialect?: string) => void;
  toggleSimpleMode: () => void;
  toggleHighContrast: () => void;
  setTextScale: (scale: 'normal' | 'large' | 'xlarge') => void;
  setActivePage: (page: number) => void;
  setHighlightTarget: (target: HighlightTarget | null) => void;
  clearError: () => void;
}

export const useDocumentStore = create<DocumentState>((set, get) => ({
  health: null,
  languages: [],
  documents: [],
  currentDoc: null,
  analysisByKey: {},
  selectedLanguage: localStorage.getItem('janasetu_lang') || 'en',
  selectedDialect: '',
  simpleMode: localStorage.getItem('janasetu_simple') === 'true',
  highContrast: localStorage.getItem('janasetu_contrast') === 'true',
  textScale: (localStorage.getItem('janasetu_text_scale') as 'normal' | 'large' | 'xlarge') || 'normal',
  activePage: 1,
  highlightTarget: null,
  loading: false,
  analyzing: false,
  error: null,

  fetchHealth: async () => {
    try {
      const health = await documentService.getHealth();
      set({ health });
    } catch {
      set({ health: null });
    }
  },

  fetchLanguages: async () => {
    try {
      const res = await documentService.getLanguages();
      set({ languages: res.languages });
    } catch {
      // keep empty until backend connects
    }
  },

  fetchDocuments: async () => {
    try {
      const documents = await documentService.listDocuments();
      set({ documents });
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Failed to load documents.' });
    }
  },

  loadDocument: async (docId) => {
    set({ loading: true, error: null, highlightTarget: null, activePage: 1 });
    try {
      const doc = await documentService.getDocument(docId);
      set({ currentDoc: doc, loading: false });
    } catch (err) {
      set({
        loading: false,
        error: err instanceof Error ? err.message : 'Failed to load document.',
      });
    }
  },

  uploadDocument: async (file, consent) => {
    set({ loading: true, error: null });
    try {
      const res = await documentService.uploadDocument(file, consent);
      await get().fetchDocuments();
      set({ loading: false });
      return res.document;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Upload failed.';
      set({ loading: false, error: msg });
      throw err;
    }
  },

  uploadScannedPages: async (files, consent, title) => {
    set({ loading: true, error: null });
    try {
      const res = await documentService.uploadScannedPages(files, consent, title);
      await get().fetchDocuments();
      set({ loading: false });
      return res.document;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Scanned upload failed.';
      set({ loading: false, error: msg });
      throw err;
    }
  },

  loadSample: async (variant = 'v1') => {
    set({ loading: true, error: null });
    try {
      const res = await documentService.loadSample(variant);
      await get().fetchDocuments();
      set({ loading: false });
      return res.document;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to load sample.';
      set({ loading: false, error: msg });
      throw err;
    }
  },

  deleteDocument: async (docId) => {
    try {
      await documentService.deleteDocument(docId);
      const { currentDoc } = get();
      if (currentDoc?.doc_id === docId) {
        set({ currentDoc: null });
      }
      await get().fetchDocuments();
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Failed to delete document.' });
    }
  },

  clearSession: async () => {
    try {
      await documentService.clearSession();
      set({ currentDoc: null, analysisByKey: {}, documents: [] });
      await get().fetchDocuments();
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Failed to clear session.' });
    }
  },

  analyzeCurrent: async (language, dialect) => {
    const doc = get().currentDoc;
    if (!doc) return null;
    const lang = language || get().selectedLanguage;
    const dial = dialect !== undefined ? dialect : get().selectedDialect;
    const cacheKey = `${doc.doc_id}:${lang}:${dial}`;
    const existing = get().analysisByKey[cacheKey];
    if (existing) return existing;

    set({ analyzing: true, error: null });
    try {
      const analysis = await documentService.analyzeDocument(
        doc.doc_id,
        lang,
        dial || undefined,
        get().simpleMode
      );
      set((state) => ({
        analyzing: false,
        analysisByKey: { ...state.analysisByKey, [cacheKey]: analysis },
      }));
      return analysis;
    } catch (err) {
      set({
        analyzing: false,
        error: err instanceof Error ? err.message : 'Document analysis failed.',
      });
      return null;
    }
  },

  setLanguage: (code, dialect = '') => {
    localStorage.setItem('janasetu_lang', code);
    set({ selectedLanguage: code, selectedDialect: dialect });
  },

  toggleSimpleMode: () => {
    set((s) => {
      const next = !s.simpleMode;
      localStorage.setItem('janasetu_simple', String(next));
      return { simpleMode: next };
    });
  },

  toggleHighContrast: () => {
    set((s) => {
      const next = !s.highContrast;
      localStorage.setItem('janasetu_contrast', String(next));
      return { highContrast: next };
    });
  },

  setTextScale: (scale) => {
    localStorage.setItem('janasetu_text_scale', scale);
    set({ textScale: scale });
  },

  setActivePage: (page) => set({ activePage: page }),

  setHighlightTarget: (target) => {
    if (target) {
      set({ highlightTarget: target, activePage: target.pageNumber });
    } else {
      set({ highlightTarget: null });
    }
  },

  clearError: () => set({ error: null }),
}));
