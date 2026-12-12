import React, { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FileText,
  MessageSquare,
  Trash2,
  ArrowRight,
  Globe,
  ShieldCheck,
  Eye,
  Clock,
} from 'lucide-react';
import { LanguageSelector } from '../components/common/LanguageSelector';
import { StatusBanner } from '../components/common/StatusBanner';
import { UploadDropzone } from '../components/upload/UploadDropzone';
import { useConversationStore } from '../stores/conversationStore';
import { useDocumentStore } from '../stores/documentStore';

export const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const {
    documents,
    health,
    languages,
    simpleMode,
    toggleSimpleMode,
    fetchDocuments,
    deleteDocument,
    error,
    clearError,
  } = useDocumentStore();
  const { recentConversations, fetchRecentConversations } = useConversationStore();

  useEffect(() => {
    void fetchDocuments();
    void fetchRecentConversations();
  }, [fetchDocuments, fetchRecentConversations]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">
            Your Document Hub
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Upload an official notice, pick your language, and listen to a clear spoken explanation.
          </p>
        </div>
        <LanguageSelector showDialect />
      </div>

      {/* Gemini Key Status Warning */}
      {health && !health.gemini_configured && (
        <StatusBanner
          variant="warning"
          title="Gemini API key not configured on backend"
          message="Upload, PDF text extraction, page previews, and document search already work. To enable AI explanations, summaries, Q&A, eligibility checking, and comparison, set GEMINI_API_KEY in backend/.env and restart the server. Janasetu AI never fabricates fake AI answers."
          actionLink={{ label: 'Open setup instructions →', to: '/settings' }}
        />
      )}

      {error && <StatusBanner variant="error" message={error} onDismiss={clearError} />}

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <UploadDropzone
            onUploaded={(doc) => navigate(`/workspace/${doc.doc_id}`)}
          />

          {/* Recent Documents */}
          <div className="bg-white rounded-2xl border border-sand-200 shadow-card p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-navy-900 flex items-center gap-2">
                <FileText className="w-4 h-4 text-teal-600" />
                Recent Session Documents
              </h2>
              <span className="text-xs text-slate-500">{documents.length} active</span>
            </div>

            {documents.length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">
                No documents uploaded yet. Upload a PDF/image above or try our sample scholarship notification.
              </p>
            ) : (
              <div className="space-y-3">
                {documents.map((doc) => (
                  <div
                    key={doc.doc_id}
                    className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-sand-50/70 border border-sand-200 hover:border-teal-300 transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/workspace/${doc.doc_id}`}
                          className="font-bold text-sm text-navy-900 hover:text-teal-700 truncate"
                        >
                          {doc.filename}
                        </Link>
                        {doc.is_sample && (
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-teal-100 text-teal-800">
                            Demo
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {doc.document_type} • {doc.page_count} page(s) • {doc.detected_language}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Link
                        to={`/workspace/${doc.doc_id}`}
                        className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold"
                      >
                        Open
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                      <button
                        onClick={() => void deleteDocument(doc.doc_id)}
                        className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                        title="Delete document from session"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Sidebar */}
        <div className="space-y-6">
          {/* Quick Accessibility Card */}
          <div className="bg-gradient-to-br from-navy-900 to-teal-900 text-white rounded-2xl p-5 shadow-soft">
            <h3 className="font-bold text-base flex items-center gap-2 mb-2">
              <Eye className="w-4 h-4 text-teal-300" />
              Accessibility & Simple Mode
            </h3>
            <p className="text-xs text-slate-200 leading-relaxed mb-4">
              Bigger buttons, larger readable text, and simplified navigation for first-time smartphone users and elders.
            </p>
            <button
              onClick={toggleSimpleMode}
              className={`w-full py-2.5 rounded-xl font-bold text-sm transition-colors ${
                simpleMode
                  ? 'bg-emerald-400 text-navy-950'
                  : 'bg-white text-navy-900 hover:bg-sand-100'
              }`}
            >
              {simpleMode ? 'Simple Mode is ON' : 'Turn On Simple Mode'}
            </button>
          </div>

          {/* Recent Conversations */}
          <div className="bg-white rounded-2xl border border-sand-200 shadow-card p-5">
            <h3 className="text-sm font-bold text-navy-900 flex items-center gap-2 mb-3">
              <MessageSquare className="w-4 h-4 text-teal-600" />
              Recent Conversations
            </h3>
            {recentConversations.length === 0 ? (
              <p className="text-xs text-slate-500">
                Ask questions inside any document to see your conversation history here.
              </p>
            ) : (
              <div className="space-y-2.5">
                {recentConversations.slice(0, 5).map((conv) => (
                  <Link
                    key={conv.conversation_id}
                    to={`/workspace/${conv.doc_id}`}
                    className="block p-3 rounded-xl bg-sand-50 hover:bg-teal-50/60 border border-sand-200 transition-colors"
                  >
                    <p className="text-xs font-bold text-navy-900 truncate">
                      {conv.document_name}
                    </p>
                    <p className="text-[11px] text-slate-600 line-clamp-2 mt-0.5">
                      {conv.last_message}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-1 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {conv.message_count} messages
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Supported Languages Quick View */}
          <div className="bg-white rounded-2xl border border-sand-200 shadow-card p-5">
            <h3 className="text-sm font-bold text-navy-900 flex items-center gap-2 mb-3">
              <Globe className="w-4 h-4 text-teal-600" />
              Languages Supported
            </h3>
            <ul className="space-y-2 text-xs">
              {languages.map((lang) => (
                <li key={lang.code} className="flex items-center justify-between">
                  <span className="font-medium text-navy-900">
                    {lang.name} <span className="text-slate-400">({lang.native_name})</span>
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      lang.text_support === 'full'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {lang.text_support === 'full' ? 'Full + Voice*' : 'Text/Glossary'}
                  </span>
                </li>
              ))}
            </ul>
            <p className="text-[10px] text-slate-400 mt-3 flex items-start gap-1">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              *Voice output availability depends on browser/OS installed language voices.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
