export type NavSection =
  | "home"
  | "chat"
  | "vision"
  | "documents"
  | "studio"
  | "math"
  | "paths"
  | "library"
  | "history"
  | "settings"
  | "about";

export type ResponseStyle = "Beginner" | "Intermediate" | "Advanced" | "Academic";

export type RuntimeSource =
  | "local-symbolic"
  | "local-ollama"
  | "local-webgpu"
  | "cloud-api";

export interface ExplainDifferentlyPayload {
  simple: string;
  analogy: string;
  example: string;
  academic: string;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  role: "user" | "assistant";
  content: string;
  style?: ResponseStyle;
  runtimeSource?: RuntimeSource;
  metadata?: {
    followUps?: string[];
    analogies?: ExplainDifferentlyPayload;
    citations?: string[];
  };
  createdAt: string;
}

export interface Conversation {
  id: string;
  title: string;
  style: ResponseStyle;
  socraticMode: boolean;
  subject: string;
  pinned: boolean;
  modelUsed: string;
  createdAt: string;
  updatedAt: string;
}

export interface KeyConcept {
  term: string;
  definition: string;
  importance: number;
}

export interface StudyDocument {
  id: string;
  title: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  subject: string;
  rawText: string;
  summary: string;
  keyConcepts: KeyConcept[];
  revisionNotes: string;
  isLocalOnly: boolean;
  createdAt: string;
}

export interface LibraryItem {
  id: string;
  title: string;
  category: "note" | "document" | "vision" | "flashcards" | "quiz" | "formula";
  subject: string;
  content: string;
  tags: string[];
  starred: boolean;
  sourceId?: string;
  createdAt: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  subtopic: string;
  userAnswer?: number;
}

export interface QuizAttempt {
  id: string;
  topic: string;
  subject: string;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  mode: "quiz" | "exam";
  score: number;
  totalQuestions: number;
  timeSpentSeconds: number;
  weakSubtopics: string[];
  questionsData: QuizQuestion[];
  createdAt: string;
}

export interface Flashcard {
  id: string;
  front: string;
  back: string;
  hint?: string;
  mastery: number; // 0..3
}

export interface FlashcardDeck {
  id: string;
  title: string;
  subject: string;
  cards: Flashcard[];
  createdAt: string;
}

export interface LearningMilestone {
  id: string;
  week: number;
  title: string;
  description: string;
  duration: string;
  topics: string[];
  completed: boolean;
  practicePrompt: string;
}

export interface LearningPath {
  id: string;
  subject: string;
  goal: string;
  level: ResponseStyle;
  weeklyHours: number;
  milestones: LearningMilestone[];
  createdAt: string;
}

export interface StudyTask {
  id: string;
  title: string;
  subject: string;
  dueDate: string;
  priority: "high" | "medium" | "low";
  durationMinutes: number;
  completed: boolean;
  createdAt: string;
}

export interface LocalModelSpec {
  id: string;
  name: string;
  family: string;
  parameters: string;
  quantization: string;
  sizeMB: number;
  runtime: RuntimeSource;
  modality: ("text" | "math" | "vision" | "documents")[];
  status: "ready" | "available" | "downloading" | "external";
  downloadProgress?: number;
  description: string;
  requiresInternet: boolean;
}

export interface AppSettings {
  theme: "light" | "dark";
  defaultStyle: ResponseStyle;
  preferredRuntime: RuntimeSource;
  selectedModelId: string;
  ollamaEndpoint: string;
  privacyLocalOnly: boolean;
  simulateOffline: boolean;
  socraticDefault: boolean;
  cloudApiKey?: string;
  cloudProvider: "openai" | "gemini";
  studentName: string;
}

export interface ConceptNode {
  id: string;
  label: string;
  category: "foundation" | "core" | "application" | "advanced";
  mastery: number;
  summary: string;
  x: number;
  y: number;
}

export interface ConceptEdge {
  from: string;
  to: string;
  relation: string;
}
