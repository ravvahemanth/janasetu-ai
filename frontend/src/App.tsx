import React, { useEffect } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { Navbar } from './components/layout/Navbar';
import { ActionPlannerPage } from './pages/ActionPlannerPage';
import { AskAIPage } from './pages/AskAIPage';
import { Dashboard } from './pages/Dashboard';
import { DocumentComparisonPage } from './pages/DocumentComparisonPage';
import { DocumentWorkspace } from './pages/DocumentWorkspace';
import { EligibilityPage } from './pages/EligibilityPage';
import { LandingPage } from './pages/LandingPage';
import { RiskAnalysisPage } from './pages/RiskAnalysisPage';
import { SettingsPage } from './pages/SettingsPage';
import { UploadPage } from './pages/UploadPage';
import { VoiceAssistantPage } from './pages/VoiceAssistantPage';
import { useDocumentStore } from './stores/documentStore';
import { useThemeStore } from './stores/themeStore';
import { useVoiceStore } from './stores/voiceStore';

export const App: React.FC = () => {
  const { simpleMode, highContrast, textScale, fetchHealth, fetchLanguages } =
    useDocumentStore();
  const { fetchCapabilities } = useVoiceStore();
  const { initSystemListener } = useThemeStore();

  useEffect(() => {
    void fetchHealth();
    void fetchLanguages();
    void fetchCapabilities();
    return initSystemListener();
  }, [fetchHealth, fetchLanguages, fetchCapabilities, initSystemListener]);

  const a11yClasses = [
    simpleMode ? 'simple-mode' : '',
    highContrast ? 'high-contrast' : '',
    textScale === 'large' ? 'text-scale-large' : '',
    textScale === 'xlarge' ? 'text-scale-xlarge' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <BrowserRouter>
      <div className={`min-h-screen bg-surface text-on-surface ${a11yClasses}`}>
        <Routes>
          {/* Public Landing Page */}
          <Route
            path="/"
            element={
              <div className="min-h-screen flex flex-col">
                <Navbar />
                <main className="flex-1">
                  <LandingPage />
                </main>
              </div>
            }
          />

          {/* Integrated Stitch App Shell Routes */}
          <Route
            path="/dashboard"
            element={
              <AppShell>
                <Dashboard />
              </AppShell>
            }
          />
          <Route
            path="/upload"
            element={
              <AppShell>
                <UploadPage />
              </AppShell>
            }
          />
          <Route
            path="/workspace/:docId"
            element={
              <AppShell>
                <DocumentWorkspace />
              </AppShell>
            }
          />
          <Route
            path="/voice-assistant"
            element={
              <AppShell>
                <VoiceAssistantPage />
              </AppShell>
            }
          />
          <Route
            path="/ask-ai"
            element={
              <AppShell>
                <AskAIPage />
              </AppShell>
            }
          />
          <Route
            path="/eligibility"
            element={
              <AppShell>
                <EligibilityPage />
              </AppShell>
            }
          />
          <Route
            path="/action-planner"
            element={
              <AppShell>
                <ActionPlannerPage />
              </AppShell>
            }
          />
          <Route
            path="/risk-analysis"
            element={
              <AppShell>
                <RiskAnalysisPage />
              </AppShell>
            }
          />
          <Route
            path="/document-comparison"
            element={
              <AppShell>
                <DocumentComparisonPage />
              </AppShell>
            }
          />
          <Route
            path="/settings"
            element={
              <AppShell>
                <SettingsPage />
              </AppShell>
            }
          />

          <Route
            path="*"
            element={
              <div className="min-h-screen flex flex-col">
                <Navbar />
                <main className="flex-1">
                  <LandingPage />
                </main>
              </div>
            }
          />
        </Routes>
      </div>
    </BrowserRouter>
  );
};

export default App;
