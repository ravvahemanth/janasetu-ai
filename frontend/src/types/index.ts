export interface HealthStatus {
  status: string;
  service: string;
  version: string;
  gemini_configured: boolean;
  gemini_model: string;
  sarvam_configured?: boolean;
  sarvam_tts_model?: string;
  ocr_available: boolean;
  ocr_status: string;
  max_upload_size_mb: number;
  session_ttl_minutes: number;
}

export interface VoiceSpeakerOption {
  id: string;
  label: string;
  gender: 'female' | 'male' | string;
  style: string;
  language_code: string;
  description: string;
}

export interface VoiceCapabilitiesResponse {
  tts_provider: string;
  tts_model: string;
  sarvam_configured: boolean;
  pricing_note: string;
  stt_provider: string;
  stt_optional_upgrade?: string;
  speakers: Record<string, VoiceSpeakerOption[]>;
  notes: string;
}

export interface LanguageDialect {
  code: string;
  label: string;
}

export interface LanguageOption {
  code: string;
  name: string;
  native_name: string;
  bcp47: string;
  text_support: 'full' | 'experimental_glossary' | string;
  ai_explanation_support: string;
  tts_support: 'browser_supported' | 'browser_dependent' | 'unsupported' | string;
  stt_support: 'browser_supported' | 'unsupported' | string;
  support_note: string;
  dialects: LanguageDialect[];
}

export interface GlossaryEntry {
  term: string;
  en: string;
  te: string;
  hi: string;
  gon: string;
  lmn: string;
}

export interface DocumentPage {
  page_number: number;
  text: string;
  paragraphs: string[];
  extraction_method: string;
  ocr_confidence?: number | null;
  ocr_language?: string | null;
  status?: 'completed' | 'needs_review' | 'failed' | string;
  char_count: number;
}

export interface DocumentSummaryItem {
  doc_id: string;
  session_id: string;
  filename: string;
  file_type: 'pdf' | 'image';
  mime_type: string;
  page_count: number;
  char_count: number;
  document_type: string;
  detected_language: string;
  extraction_warnings: string[];
  created_at: string;
  is_sample: boolean;
  consent_given: boolean;
  has_analysis: boolean;
}

export interface DocumentDetail extends DocumentSummaryItem {
  pages: DocumentPage[];
  full_text: string;
  chunk_count: number;
}

export interface DocumentSearchResult {
  chunk_id: string;
  page_number: number;
  paragraph_index: number;
  text: string;
  score: number;
  retrieval_method: string;
}

export interface KeyFact {
  label: string;
  value: string;
  page_reference?: string | null;
}

export interface SectionExplanation {
  section_title: string;
  page_reference: string;
  simple_explanation: string;
  key_points: string[];
  original_excerpt?: string | null;
}

export interface EligibilityCriterion {
  id: string;
  label: string;
  requirement: string;
  field_key: string;
  input_type: 'text' | 'number' | 'select' | 'boolean';
  options: string[];
  page_reference?: string | null;
}

export interface EligibilityResultItem {
  criterion_id: string;
  label: string;
  requirement: string;
  user_value: string;
  status: 'met' | 'unmet' | 'unknown';
  explanation: string;
  page_reference?: string | null;
}

export interface EligibilityCheckResponse {
  doc_id: string;
  language: string;
  overall_summary: string;
  met_count: number;
  unmet_count: number;
  unknown_count: number;
  results: EligibilityResultItem[];
  disclaimer: string;
}

export interface ActionItem {
  id: string;
  step_number: number;
  title: string;
  description: string;
  category: string;
  deadline?: string | null;
  required_certificate?: string | null;
  amount?: string | null;
  page_reference?: string | null;
  priority: 'high' | 'medium' | 'low';
}

export interface RiskItem {
  id: string;
  category: string;
  severity: 'high' | 'medium' | 'low';
  title: string;
  explanation: string;
  potential_consequence: string;
  source_excerpt: string;
  page_reference?: string | null;
}

export interface FAQItem {
  question: string;
  answer: string;
  page_reference?: string | null;
}

export interface FullDocumentAnalysis {
  doc_id: string;
  language: string;
  dialect?: string | null;
  document_type: string;
  detected_language: string;
  title: string;
  one_line_summary: string;
  simple_summary: string;
  narration_script: string;
  key_facts: KeyFact[];
  sections: SectionExplanation[];
  important_dates: KeyFact[];
  important_amounts: KeyFact[];
  required_documents: string[];
  eligibility_criteria: EligibilityCriterion[];
  action_plan: ActionItem[];
  risks: RiskItem[];
  faqs: FAQItem[];
  important_topics: string[];
  limitations_note?: string | null;
  disclaimer: string;
}

export interface EvidenceCitation {
  page_number: number;
  paragraph_index: number;
  excerpt: string;
  score: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  language: string;
  timestamp: string;
  citations: EvidenceCitation[];
  found_in_document: boolean;
  is_voice: boolean;
}

export interface AskQuestionResponse {
  conversation_id: string;
  answer: string;
  spoken_answer: string;
  language: string;
  found_in_document: boolean;
  citations: EvidenceCitation[];
  follow_up_suggestions: string[];
  retrieval_method: string;
  confidence_note?: string | null;
  message: ChatMessage;
}

export interface NarrationSegment {
  index: number;
  text: string;
  section_title?: string | null;
  page_reference?: string | null;
}

export interface NarrationScriptResponse {
  doc_id: string;
  language: string;
  total_segments: number;
  segments: NarrationSegment[];
  full_text: string;
}

export interface DocumentDiffItem {
  category: string;
  field: string;
  value_in_a: string;
  value_in_b: string;
  impact: string;
}

export interface DocumentCompareResponse {
  doc_a_name: string;
  doc_b_name: string;
  language: string;
  summary: string;
  key_differences: DocumentDiffItem[];
  unchanged_highlights: string[];
  date_changes: string[];
  amount_changes: string[];
  ai_powered: boolean;
  disclaimer: string;
}

export interface ConversationSummary {
  conversation_id: string;
  doc_id: string;
  document_name: string;
  message_count: number;
  last_message: string;
  updated_at: string;
}

export type VoiceAssistantState =
  | 'IDLE'
  | 'EXPLAINING'
  | 'PAUSED'
  | 'LISTENING'
  | 'THINKING'
  | 'ANSWERING'
  | 'WAITING';
