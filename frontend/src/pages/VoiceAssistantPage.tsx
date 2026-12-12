import React from 'react';
import { ActiveDocBar } from '../components/common/ActiveDocBar';
import { DocumentViewer } from '../components/document/DocumentViewer';
import { VoiceAssistantPanel } from '../components/voice/VoiceAssistantPanel';

export const VoiceAssistantPage: React.FC = () => {
  return (
    <ActiveDocBar
      title="Voice AI Assistant"
      subtitle="Listen to simple spoken explanations via Sarvam Bulbul V4 Flash, interrupt anytime to ask a question, and resume from the exact sentence."
      requireAnalysis
    >
      {({ analysis }) =>
        analysis ? (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            <div className="xl:col-span-7">
              <VoiceAssistantPanel analysis={analysis} />
            </div>
            <div className="xl:col-span-5">
              <DocumentViewer />
            </div>
          </div>
        ) : null
      }
    </ActiveDocBar>
  );
};
