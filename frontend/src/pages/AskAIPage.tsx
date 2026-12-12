import React from 'react';
import { ActiveDocBar } from '../components/common/ActiveDocBar';
import { ChatPanel } from '../components/chat/ChatPanel';
import { DocumentViewer } from '../components/document/DocumentViewer';

export const AskAIPage: React.FC = () => {
  return (
    <ActiveDocBar
      title="Ask AI"
      subtitle="Ask document-specific questions and receive evidence-grounded answers with clickable page citations."
    >
      {() => (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          <div className="xl:col-span-6">
            <ChatPanel />
          </div>
          <div className="xl:col-span-6">
            <DocumentViewer />
          </div>
        </div>
      )}
    </ActiveDocBar>
  );
};
