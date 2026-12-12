import React, { useState } from 'react';
import { ActiveDocBar } from '../components/common/ActiveDocBar';
import { DocumentViewer } from '../components/document/DocumentViewer';
import { VoiceAssistantPanel } from '../components/voice/VoiceAssistantPanel';

export const VoiceAssistantPage: React.FC = () => {
  const [showDocOnMobile, setShowDocOnMobile] = useState(false);

  return (
    <ActiveDocBar
      title="Voice AI Assistant"
      subtitle="Switch cleanly between Voice Mode (Sarvam Bulbul V4 Flash) and Text Reading Mode without losing your place or conversation."
      requireAnalysis
    >
      {({ analysis }) =>
        analysis ? (
          <div className="space-y-4">
            {/* Mobile collapsible toggle for Document Viewer */}
            <div className="lg:hidden">
              <button
                type="button"
                onClick={() => setShowDocOnMobile((v) => !v)}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-white border border-light-outline-variant text-sm font-semibold text-light-primary flex items-center justify-between"
              >
                <span className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px] text-light-secondary" aria-hidden="true">
                    description
                  </span>
                  {showDocOnMobile ? 'Hide Document Viewer' : 'Show Original Document'}
                </span>
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  {showDocOnMobile ? 'expand_less' : 'expand_more'}
                </span>
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <div className="lg:col-span-7 min-w-0">
                <VoiceAssistantPanel analysis={analysis} />
              </div>
              <div className={`lg:col-span-5 min-w-0 ${showDocOnMobile ? 'block' : 'hidden lg:block'}`}>
                <DocumentViewer />
              </div>
            </div>
          </div>
        ) : null
      }
    </ActiveDocBar>
  );
};
