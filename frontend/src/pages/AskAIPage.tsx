import React, { useEffect, useState } from 'react';
import { AskAIHeader } from '../components/chat/AskAIHeader';
import { AskQuestionInput } from '../components/chat/AskQuestionInput';
import { ChatConversation } from '../components/chat/ChatConversation';
import { DocumentGroundingStrip } from '../components/chat/DocumentGroundingStrip';
import { SuggestedQuestions } from '../components/chat/SuggestedQuestions';
import { useConversationStore } from '../stores/conversationStore';
import { useDocumentStore } from '../stores/documentStore';

export const AskAIPage: React.FC = () => {
  const {
    documents,
    currentDoc,
    selectedLanguage,
    selectedDialect,
    fetchDocuments,
    loadDocument,
  } = useDocumentStore();
  const { messagesByDoc, asking, lastError, askQuestion } = useConversationStore();

  // Keep Answer Language independent from voice output language (default en unless user picked te/hi)
  const [answerLang, setAnswerLang] = useState<'en' | 'te' | 'hi'>(
    selectedLanguage === 'te' || selectedLanguage === 'hi' ? selectedLanguage : 'en'
  );

  useEffect(() => {
    void fetchDocuments();
  }, [fetchDocuments]);

  useEffect(() => {
    if (!currentDoc && documents.length > 0) {
      void loadDocument(documents[0].doc_id);
    }
  }, [currentDoc, documents, loadDocument]);

  const docId = currentDoc?.doc_id || '';
  const messages = docId ? messagesByDoc[docId] || [] : [];

  const handleAsk = async (question: string, isVoice = false) => {
    if (!docId || !question.trim()) return;
    await askQuestion({
      docId,
      question: question.trim(),
      language: answerLang,
      dialect: answerLang === selectedLanguage ? selectedDialect || undefined : undefined,
      isVoice,
    });
  };

  return (
    <div className="flex-1 p-4 md:p-8 max-w-[1040px] mx-auto flex flex-col gap-6 min-h-[calc(100vh-4rem)]">
      <AskAIHeader answerLanguage={answerLang} onLanguageChange={setAnswerLang} />

      <DocumentGroundingStrip
        documents={documents}
        currentDoc={currentDoc}
        onSelectDoc={(id) => void loadDocument(id)}
      />

      <SuggestedQuestions
        disabled={!currentDoc || asking}
        onSelect={(q) => void handleAsk(q, false)}
      />

      <ChatConversation
        docId={docId}
        pageCount={currentDoc?.page_count || 0}
        messages={messages}
        asking={asking}
        error={lastError}
        answerLanguage={answerLang}
      />

      <AskQuestionInput
        disabled={!currentDoc}
        asking={asking}
        answerLanguage={answerLang}
        onSubmit={(q, isVoice) => void handleAsk(q, isVoice)}
      />
    </div>
  );
};
