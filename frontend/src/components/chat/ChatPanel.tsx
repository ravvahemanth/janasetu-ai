import React, { useState } from 'react';
import {
  AlertCircle,
  Loader2,
  Mic,
  Send,
  Trash2,
  Volume2,
} from 'lucide-react';
import { useConversationStore } from '../../stores/conversationStore';
import { useDocumentStore } from '../../stores/documentStore';
import { useVoiceStore } from '../../stores/voiceStore';

export const ChatPanel: React.FC = () => {
  const { currentDoc, selectedLanguage, selectedDialect, setHighlightTarget } =
    useDocumentStore();
  const {
    messagesByDoc,
    followUpsByDoc,
    asking,
    lastError,
    askQuestion,
    clearDocMessages,
  } = useConversationStore();
  const { speakAnswer, startListening, assistantState } = useVoiceStore();

  const [input, setInput] = useState('');

  if (!currentDoc) return null;
  const docId = currentDoc.doc_id;
  const messages = messagesByDoc[docId] || [];
  const followUps = followUpsByDoc[docId] || [
    'What is the last date to apply?',
    'Who is eligible for this scheme?',
    'What documents do I need?',
    'Are there any penalties or fees?',
  ];

  const handleAsk = async (question: string, isVoice = false) => {
    const q = question.trim();
    if (!q) return;
    setInput('');
    const res = await askQuestion({
      docId,
      question: q,
      language: selectedLanguage,
      dialect: selectedDialect || undefined,
      isVoice,
    });
    if (res?.citations?.length) {
      setHighlightTarget({
        pageNumber: res.citations[0].page_number,
        paragraphIndex: res.citations[0].paragraph_index,
        excerpt: res.citations[0].excerpt,
      });
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-sand-200 shadow-card flex flex-col h-[560px] overflow-hidden">
      <div className="px-4 py-3 border-b border-sand-200 bg-sand-50/70 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-navy-900">Ask the Document (RAG Evidence Q&A)</h3>
          <p className="text-[11px] text-slate-500">
            Answers cite exact page numbers and highlight supporting paragraphs.
          </p>
        </div>
        {messages.length > 0 && (
          <button
            onClick={() => clearDocMessages(docId)}
            className="text-xs text-slate-500 hover:text-rose-600 flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-rose-50"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear
          </button>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-sm font-semibold text-navy-900 mb-2">
              Ask any question in simple words
            </p>
            <p className="text-xs text-slate-500 mb-5 max-w-sm mx-auto">
              Janasetu AI answers strictly from the uploaded document and clearly tells you when information is missing.
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {followUps.map((q, i) => (
                <button
                  key={i}
                  onClick={() => void handleAsk(q)}
                  className="text-xs font-medium px-3 py-1.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200 hover:bg-teal-100 transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={`rounded-2xl p-3.5 text-sm ${
                m.role === 'user'
                  ? 'bg-teal-600 text-white ml-10'
                  : 'bg-sand-50 border border-sand-200 text-navy-900 mr-6'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-bold uppercase tracking-wide opacity-75">
                  {m.role === 'user' ? (m.is_voice ? 'You (Voice)' : 'You') : 'Janasetu AI'}
                </span>
                {m.role === 'assistant' && (
                  <button
                    onClick={() => speakAnswer(m.content, selectedLanguage)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 hover:underline"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    Listen
                  </button>
                )}
              </div>

              <p className="leading-relaxed whitespace-pre-wrap">{m.content}</p>

              {m.role === 'assistant' && !m.found_in_document && (
                <p className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full">
                  <AlertCircle className="w-3 h-3" />
                  Not explicitly stated in document
                </p>
              )}

              {m.role === 'assistant' && m.citations?.length > 0 && (
                <div className="mt-3 pt-2 border-t border-sand-200">
                  <p className="text-[10px] font-bold text-slate-500 uppercase mb-1.5">
                    Supporting Evidence (click to highlight)
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {m.citations.map((cit, i) => (
                      <button
                        key={i}
                        onClick={() =>
                          setHighlightTarget({
                            pageNumber: cit.page_number,
                            paragraphIndex: cit.paragraph_index,
                            excerpt: cit.excerpt,
                          })
                        }
                        className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-white border border-teal-200 text-teal-800 hover:bg-teal-50 transition-colors"
                      >
                        Page {cit.page_number}, Para {cit.paragraph_index + 1}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))
        )}

        {asking && (
          <div className="flex items-center gap-2 text-xs text-teal-700 font-medium px-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            Searching document and preparing evidence-based answer…
          </div>
        )}

        {lastError && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800">
            {lastError}
          </div>
        )}
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleAsk(input);
        }}
        className="p-3 border-t border-sand-200 bg-sand-50/70 flex items-center gap-2"
      >
        <button
          type="button"
          onClick={() => startListening(selectedLanguage, (txt) => void handleAsk(txt, true))}
          className={`p-2.5 rounded-xl border transition-colors ${
            assistantState === 'LISTENING'
              ? 'bg-rose-500 text-white border-rose-500 animate-pulse'
              : 'bg-white text-rose-600 border-sand-200 hover:bg-rose-50'
          }`}
          title="Ask with your voice"
        >
          <Mic className="w-4 h-4" />
        </button>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about eligibility, dates, amounts, risks…"
          className="flex-1 rounded-xl border border-sand-200 bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
        />
        <button
          type="submit"
          disabled={asking || !input.trim()}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm disabled:opacity-50"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};
