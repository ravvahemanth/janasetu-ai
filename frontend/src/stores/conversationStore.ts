import { create } from 'zustand';
import { documentService } from '../services/documentService';
import type { AskQuestionResponse, ChatMessage, ConversationSummary } from '../types';

interface ConversationState {
  messagesByDoc: Record<string, ChatMessage[]>;
  conversationIdByDoc: Record<string, string>;
  followUpsByDoc: Record<string, string[]>;
  recentConversations: ConversationSummary[];
  asking: boolean;
  lastError: string | null;

  fetchRecentConversations: () => Promise<void>;
  askQuestion: (params: {
    docId: string;
    question: string;
    language: string;
    dialect?: string;
    isVoice?: boolean;
  }) => Promise<AskQuestionResponse | null>;
  clearDocMessages: (docId: string) => void;
}

export const useConversationStore = create<ConversationState>((set, get) => ({
  messagesByDoc: {},
  conversationIdByDoc: {},
  followUpsByDoc: {},
  recentConversations: [],
  asking: false,
  lastError: null,

  fetchRecentConversations: async () => {
    try {
      const res = await documentService.listConversations();
      set({ recentConversations: res.conversations });
    } catch {
      // silent
    }
  },

  askQuestion: async ({ docId, question, language, dialect, isVoice = false }) => {
    const tempUserMsg: ChatMessage = {
      id: `local-${Date.now()}`,
      role: 'user',
      content: question,
      language,
      timestamp: new Date().toISOString(),
      citations: [],
      found_in_document: true,
      is_voice: isVoice,
    };

    set((state) => ({
      asking: true,
      lastError: null,
      messagesByDoc: {
        ...state.messagesByDoc,
        [docId]: [...(state.messagesByDoc[docId] || []), tempUserMsg],
      },
    }));

    try {
      const convId = get().conversationIdByDoc[docId] || null;
      const res = await documentService.askQuestion({
        doc_id: docId,
        question,
        language,
        dialect,
        is_voice: isVoice,
        conversation_id: convId,
      });

      set((state) => ({
        asking: false,
        conversationIdByDoc: { ...state.conversationIdByDoc, [docId]: res.conversation_id },
        followUpsByDoc: { ...state.followUpsByDoc, [docId]: res.follow_up_suggestions },
        messagesByDoc: {
          ...state.messagesByDoc,
          [docId]: [...(state.messagesByDoc[docId] || []), res.message],
        },
      }));
      return res;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to answer question.';
      set((state) => ({
        asking: false,
        lastError: msg,
        messagesByDoc: {
          ...state.messagesByDoc,
          [docId]: (state.messagesByDoc[docId] || []).filter((m) => m.id !== tempUserMsg.id),
        },
      }));
      return null;
    }
  },

  clearDocMessages: (docId) =>
    set((state) => {
      const nextMsgs = { ...state.messagesByDoc };
      const nextIds = { ...state.conversationIdByDoc };
      delete nextMsgs[docId];
      delete nextIds[docId];
      return { messagesByDoc: nextMsgs, conversationIdByDoc: nextIds };
    }),
}));
