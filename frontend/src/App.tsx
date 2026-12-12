import React, { useEffect } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Navbar } from './components/layout/Navbar';
import { Dashboard } from './pages/Dashboard';
import { DocumentWorkspace } from './pages/DocumentWorkspace';
import { LandingPage } from './pages/LandingPage';
import { SettingsPage } from './pages/SettingsPage';
import { useDocumentStore } from './stores/documentStore';
import { useVoiceStore } from './stores/voiceStore';

export const App: React.FC = () => {
  const { simpleMode, highContrast, fetchHealth, fetchLanguages } = useDocumentStore();
  const { fetchCapabilities } = useVoiceStore();

  useEffect(() => {
    void fetchHealth();
    void fetchLanguages();
    void fetchCapabilities();
  }, [fetchHealth, fetchLanguages, fetchCapabilities]);

  return (
    <BrowserRouter>
      <div
        className={`min-h-screen bg-sand-50 text-navy-900 flex flex-col ${
          simpleMode ? 'simple-mode' : ''
        } ${highContrast ? 'high-contrast' : ''}`}
      >
        <Navbar />
        <main className="flex-1">
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/workspace/:docId" element={<DocumentWorkspace />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<LandingPage />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
};

export default App;
