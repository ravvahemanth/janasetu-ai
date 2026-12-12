import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CheckSquare,
  Download,
  GitCompare,
  Headphones,
  Loader2,
  MessageSquare,
  Sparkles,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { ComparePanel } from '../components/analysis/ComparePanel';
import { EligibilityPanel } from '../components/analysis/EligibilityPanel';
import { OverviewPanel } from '../components/analysis/OverviewPanel';
import { RisksPanel } from '../components/analysis/RisksPanel';
import { ChatPanel } from '../components/chat/ChatPanel';
import { ActionPlanPanel } from '../components/checklist/ActionPlanPanel';
import { LanguageSelector } from '../components/common/LanguageSelector';
import { StatusBanner } from '../components/common/StatusBanner';
import { DocumentViewer } from '../components/document/DocumentViewer';
import { VoiceAssistantPanel } from '../components/voice/VoiceAssistantPanel';
import { documentService } from '../services/documentService';
import { useDocumentStore } from '../stores/documentStore';
import { useVoiceStore } from '../stores/voiceStore';

type TabKey =
  | 'voice'
  | 'overview'
  | 'ask'
  | 'eligibility'
  | 'actions'
  | 'risks'
  | 'compare';

export const DocumentWorkspace: React.FC = () => {
  const { docId } = useParams<{ docId: string }>();
  const navigate = useNavigate();
  const {
    currentDoc,
    analysisByKey,
    selectedLanguage,
    selectedDialect,
    loading,
    analyzing,
    error,
    loadDocument,
    fetchDocuments,
    analyzeCurrent,
    deleteDocument,
    clearError,
  } = useDocumentStore();
  const { stopAll } = useVoiceStore();

  const [activeTab, setActiveTab] = useState<TabKey>('voice');
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    if (!docId) return;
    void fetchDocuments();
    void loadDocument(docId);
    return () => {
      stopAll();
    };
  }, [docId, fetchDocuments, loadDocument, stopAll]);

  const cacheKey = `${docId || ''}:${selectedLanguage}:${selectedDialect}`;
  const analysis = analysisByKey[cacheKey] || null;

  const handleAnalyze = async (lang?: string, dial?: string) => {
    await analyzeCurrent(lang, dial);
  };

  const handleExport = async () => {
    if (!currentDoc) return;
    setExporting(true);
    try {
      const report = await documentService.exportReport(currentDoc.doc_id, selectedLanguage);
      const blob = new Blob([report.content], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = report.filename;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      // ignore
    } finally {
      setExporting(false);
    }
  };

  const handleDelete = async () => {
    if (!currentDoc) return;
    if (!window.confirm('Permanently delete this document and conversation from your session?')) return;
    stopAll();
    await deleteDocument(currentDoc.doc_id);
    navigate('/dashboard');
  };

  const tabs: { key: TabKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { key: 'voice', label: 'Voice AI', icon: Headphones },
    { key: 'overview', label: 'Overview', icon: BookOpen },
    { key: 'ask', label: 'Ask AI', icon: MessageSquare },
    { key: 'eligibility', label: 'Eligibility', icon: UserCheck },
    { key: 'actions', label: 'Action Plan', icon: CheckSquare },
    { key: 'risks', label: 'Risks', icon: AlertTriangle },
    { key: 'compare', label: 'Compare', icon: GitCompare },
  ];

  const needsAnalysis = ['voice', 'overview', 'eligibility', 'actions', 'risks'].includes(activeTab);

  if (loading && !currentDoc) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center gap-2 text-slate-600">
        <Loader2 className="w-5 h-5 animate-spin text-teal-600" />
        Loading document workspace…
      </div>
    );
  }

  if (!currentDoc) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <h2 className="text-xl font-bold text-navy-900">Document not found or session expired</h2>
        <p className="text-sm text-slate-600">
          For your privacy, documents are stored only temporarily in memory.
        </p>
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-600 text-white font-semibold text-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-5 space-y-4">
      {/* Workspace Header */}
      <div className="bg-white rounded-2xl border border-light-outline-variant shadow-card p-4 space-y-3 overflow-hidden">
        {/* Top Row: Back + Document Title + Quick Delete */}
        <div className="flex items-start justify-between gap-3 min-w-0">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <Link
              to="/dashboard"
              className="p-2 rounded-xl border border-light-outline-variant hover:bg-light-surface-container-low text-light-on-surface-variant shrink-0"
              title="Back to Dashboard"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="min-w-0 flex-1">
              <h1 className="font-display text-base sm:text-lg text-light-primary truncate">
                {currentDoc.filename}
              </h1>
              <p className="text-xs text-light-on-surface-variant truncate">
                {currentDoc.document_type} • {currentDoc.page_count} page(s) • Detected: {currentDoc.detected_language}
              </p>
            </div>
          </div>

          <button
            onClick={() => void handleDelete()}
            className="p-2 rounded-xl text-light-on-surface-variant hover:text-light-error hover:bg-light-error-container/60 transition-colors shrink-0"
            title="Delete document from session"
            aria-label="Delete document"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>

        {/* Bottom Row: Language Selector + Analyze + Report */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-3 border-t border-light-outline-variant/50">
          <div className="min-w-0 max-w-full">
            <LanguageSelector
              showDialect
              onChange={(lang, dial) => {
                stopAll();
                if (analysisByKey[`${docId}:${lang}:${dial}`] === undefined) {
                  void handleAnalyze(lang, dial);
                }
              }}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              onClick={() => void handleAnalyze()}
              disabled={analyzing}
              className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-lg bg-light-secondary hover:opacity-95 text-white text-xs sm:text-sm font-semibold disabled:opacity-50"
            >
              {analyzing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              {analysis ? 'Re-Analyze' : 'Analyze Document'}
            </button>

            {analysis && (
              <button
                onClick={() => void handleExport()}
                disabled={exporting}
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg bg-light-surface-container-low hover:bg-light-surface-container text-light-primary border border-light-outline-variant/60 text-xs font-semibold"
                title="Download simplified report"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Report</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {error && <StatusBanner variant="error" message={error} onDismiss={clearError} />}

      {/* Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Interactive Document Viewer */}
        <div className="lg:col-span-5">
          <DocumentViewer />
        </div>

        {/* Right: Multi-Module AI Panel */}
        <div className="lg:col-span-7 space-y-4">
          {/* Tabs */}
          <div className="flex overflow-x-auto gap-1.5 bg-white p-1.5 rounded-2xl border border-sand-200 shadow-card">
            {tabs.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                onClick={() => setActiveTab(key)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                  activeTab === key
                    ? 'bg-teal-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-sand-100 hover:text-navy-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            ))}
          </div>

          {/* Active Panel */}
          {activeTab === 'ask' && <ChatPanel />}
          {activeTab === 'compare' && <ComparePanel />}

          {needsAnalysis && !analysis && (
            <div className="bg-white rounded-2xl border border-sand-200 shadow-card p-8 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-teal-100 text-teal-700 flex items-center justify-center mx-auto">
                {analyzing ? (
                  <Loader2 className="w-6 h-6 animate-spin" />
                ) : (
                  <Sparkles className="w-6 h-6" />
                )}
              </div>
              <div>
                <h3 className="text-lg font-bold text-navy-900">
                  {analyzing
                    ? 'Analyzing document & building spoken walkthrough…'
                    : 'Ready to Understand This Document'}
                </h3>
                <p className="text-sm text-slate-600 mt-1 max-w-md mx-auto">
                  Generate a simple-language summary, spoken narration script, eligibility criteria, deadlines, action checklist, and risk warnings in your selected language.
                </p>
              </div>
              {!analyzing && (
                <button
                  onClick={() => void handleAnalyze()}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm shadow-sm"
                >
                  <Sparkles className="w-4 h-4" />
                  Analyze in Selected Language
                </button>
              )}
            </div>
          )}

          {analysis && activeTab === 'voice' && <VoiceAssistantPanel analysis={analysis} />}
          {analysis && activeTab === 'overview' && <OverviewPanel analysis={analysis} />}
          {analysis && activeTab === 'eligibility' && <EligibilityPanel analysis={analysis} />}
          {analysis && activeTab === 'actions' && <ActionPlanPanel analysis={analysis} />}
          {analysis && activeTab === 'risks' && <RisksPanel analysis={analysis} />}
        </div>
      </div>
    </div>
  );
};
