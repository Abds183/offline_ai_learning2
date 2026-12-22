"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Menu,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  Wifi,
  WifiOff,
} from "lucide-react";
import { SidebarNav } from "./SidebarNav";
import { HomeView } from "./HomeView";
import { ChatView } from "./ChatView";
import { VisionView } from "./VisionView";
import { DocumentsView } from "./DocumentsView";
import { StudyStudioView } from "./StudyStudioView";
import { MathAssistantView } from "./MathAssistantView";
import { LearningPathsView } from "./LearningPathsView";
import { ChatHistoryView, MyLibraryView } from "./LibraryAndHistoryViews";
import { AboutView, SettingsView } from "./SettingsAndAboutViews";
import { DEFAULT_SETTINGS, offlineVault } from "@/lib/offline-db";
import { generateEducationalResponse } from "@/lib/ai-engine";
import type {
  AppSettings,
  ChatMessage,
  Conversation,
  FlashcardDeck,
  LearningPath,
  LibraryItem,
  NavSection,
  QuizAttempt,
  ResponseStyle,
  StudyDocument,
  StudyTask,
} from "@/lib/types";

export function EdgeGalleryApp() {
  const [activeSection, setActiveSection] = useState<NavSection>("home");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [isLoadingWorkspace, setIsLoadingWorkspace] = useState(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Connectivity & Runtime Telemetry
  const [browserOnline, setBrowserOnline] = useState(true);
  const [ollamaConnected, setOllamaConnected] = useState(false);
  const [installedOllamaModels, setInstalledOllamaModels] = useState<string[]>([]);

  // Workspace Collections
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string>("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [documents, setDocuments] = useState<StudyDocument[]>([]);
  const [libraryItems, setLibraryItems] = useState<LibraryItem[]>([]);
  const [quizAttempts, setQuizAttempts] = useState<QuizAttempt[]>([]);
  const [flashcardDecks, setFlashcardDecks] = useState<FlashcardDeck[]>([]);
  const [learningPaths, setLearningPaths] = useState<LearningPath[]>([]);
  const [studyTasks, setStudyTasks] = useState<StudyTask[]>([]);

  // AI Chat active session state
  const [chatStyle, setChatStyle] = useState<ResponseStyle>("Intermediate");
  const [socraticMode, setSocraticMode] = useState(false);
  const [isGeneratingChat, setIsGeneratingChat] = useState(false);

  // Cross-module navigation handoffs
  const [studioTopicHandoff, setStudioTopicHandoff] = useState("");
  const [studioDocHandoff, setStudioDocHandoff] =
    useState<StudyDocument | null>(null);
  const [mathExprHandoff, setMathExprHandoff] = useState("");

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2800);
  }, []);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [settings.theme]);

  // Monitor real browser connectivity
  useEffect(() => {
    setBrowserOnline(typeof navigator !== "undefined" ? navigator.onLine : true);
    const onOnline = () => setBrowserOnline(true);
    const onOffline = () => setBrowserOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  const effectiveOnline = browserOnline && !settings.simulateOffline;

  // Probe local Ollama runtime if available
  const probeOllama = useCallback(async (endpointUrl?: string) => {
    const target = (endpointUrl || settings.ollamaEndpoint || "http://127.0.0.1:11434").replace(/\/$/, "");
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 1800);
      const res = await fetch(`${target}/api/tags`, { signal: ctrl.signal });
      clearTimeout(timer);
      if (res.ok) {
        const data = (await res.json()) as { models?: { name: string }[] };
        setOllamaConnected(true);
        setInstalledOllamaModels(
          (data.models ?? []).map((m) => m.name).slice(0, 8)
        );
        return;
      }
    } catch {
      // Local Ollama not running; built-in Edge Pedagogical Core handles inference seamlessly
    }
    setOllamaConnected(false);
  }, [settings.ollamaEndpoint]);

  // Initial Dual Persistence Hydration (IndexedDB + PostgreSQL)
  useEffect(() => {
    let mounted = true;
    async function bootstrap() {
      // 1. Load IndexedDB immediately
      const local = await offlineVault.loadWorkspace();
      if (mounted) {
        setSettings(local.settings);
        setChatStyle(local.settings.defaultStyle);
        setSocraticMode(local.settings.socraticDefault);
        {
          const byDate = (x: { createdAt?: unknown }, y: { createdAt?: unknown }) =>
            String(x.createdAt ?? "").localeCompare(String(y.createdAt ?? ""));
          const convos = [...local.conversations].sort((x, y) => byDate(y, x));
          setConversations(convos);
          setActiveConversationId(convos[0]?.id ?? "");
          setMessages([...local.messages].sort(byDate));
          setDocuments(local.documents);
          setLibraryItems(local.library);
          setQuizAttempts(local.quizAttempts);
          setFlashcardDecks(local.flashcards);
          setLearningPaths(local.learningPaths);
          setStudyTasks(local.studyTasks);
        }
      }

      // 2. Fetch from PostgreSQL /api/workspace and mirror into IndexedDB
      try {
        const res = await fetch("/api/workspace");
        if (res.ok) {
          const server = await res.json();
          if (server.ok && mounted) {
            setConversations(server.conversations ?? []);
            if (server.conversations?.[0]?.id) {
              setActiveConversationId((prev) => prev || server.conversations[0].id);
            }
            setMessages(server.messages ?? []);
            setDocuments(server.documents ?? []);
            setLibraryItems(server.library ?? []);
            setQuizAttempts(server.quizAttempts ?? []);
            setFlashcardDecks(server.flashcards ?? []);
            setLearningPaths(server.learningPaths ?? []);
            setStudyTasks(server.studyTasks ?? []);

            await offlineVault.hydrateFromServer({
              conversations: server.conversations,
              messages: server.messages,
              documents: server.documents,
              library: server.library,
              quizAttempts: server.quizAttempts,
              flashcards: server.flashcards,
              learningPaths: server.learningPaths,
              studyTasks: server.studyTasks,
            });
          }
        }
      } catch {
        // Offline-safe: continue running from IndexedDB
      } finally {
        if (mounted) setIsLoadingWorkspace(false);
      }
    }

    bootstrap();
    probeOllama();
    return () => {
      mounted = false;
    };
  }, [probeOllama]);

  // Background helper to sync mutations to PostgreSQL when available
  const syncServerMutation = async (action: string, payload: unknown) => {
    try {
      await fetch("/api/workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, payload }),
      });
    } catch {
      // Stored safely in IndexedDB while offline
    }
  };

  const handleUpdateSettings = (patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      offlineVault.setKV("settings", next);
      if (patch.defaultStyle) setChatStyle(patch.defaultStyle);
      return next;
    });
  };

  // Conversation & AI Chat Handlers
  const handleNewConversation = (initialTitle = "New Study Session"): string => {
    const id = `conv-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const now = new Date().toISOString();
    const conv: Conversation = {
      id,
      title: initialTitle,
      style: chatStyle,
      socraticMode,
      subject: "General",
      pinned: false,
      modelUsed: settings.selectedModelId,
      createdAt: now,
      updatedAt: now,
    };
    setConversations((prev) => [conv, ...prev]);
    setActiveConversationId(id);
    offlineVault.saveConversation(conv);
    syncServerMutation("upsertConversation", conv);
    setActiveSection("chat");
    return id;
  };

  const handleSendMessage = async (
    text: string,
    overrideConvId?: string
  ) => {
    let targetConvId = overrideConvId || activeConversationId;
    if (!targetConvId) {
      targetConvId = handleNewConversation(text.slice(0, 46));
    }

    const now = new Date().toISOString();
    const userMsg: ChatMessage = {
      id: `msg-u-${Date.now()}`,
      conversationId: targetConvId,
      role: "user",
      content: text,
      style: chatStyle,
      createdAt: now,
    };

    const existingConvMsgs = messages.filter(
      (m) => m.conversationId === targetConvId
    );
    setMessages((prev) => [...prev, userMsg]);
    offlineVault.saveMessage(userMsg);
    syncServerMutation("addMessage", userMsg);

    // Update title if first user message in a "New Study Session"
    const targetConv = conversations.find((c) => c.id === targetConvId);
    if (
      targetConv &&
      (targetConv.title === "New Study Session" || existingConvMsgs.length === 0)
    ) {
      const updatedConv: Conversation = {
        ...targetConv,
        title: text.slice(0, 52),
        style: chatStyle,
        socraticMode,
        updatedAt: now,
      };
      setConversations((prev) =>
        prev.map((c) => (c.id === targetConvId ? updatedConv : c))
      );
      offlineVault.saveConversation(updatedConv);
      syncServerMutation("upsertConversation", updatedConv);
    }

    setIsGeneratingChat(true);
    try {
      const aiRes = await generateEducationalResponse({
        prompt: text,
        history: [...existingConvMsgs, userMsg],
        style: chatStyle,
        socraticMode,
        settings,
        documents,
        isOnline: effectiveOnline,
      });

      const assistantMsg: ChatMessage = {
        id: `msg-a-${Date.now()}`,
        conversationId: targetConvId,
        role: "assistant",
        content: aiRes.content,
        style: chatStyle,
        runtimeSource: aiRes.runtimeSource,
        metadata: {
          followUps: aiRes.followUps,
          analogies: aiRes.analogies,
          citations: aiRes.citations,
        },
        createdAt: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, assistantMsg]);
      offlineVault.saveMessage(assistantMsg);
      syncServerMutation("addMessage", assistantMsg);
    } finally {
      setIsGeneratingChat(false);
    }
  };

  const handleRegenerateLast = async () => {
    const convMsgs = messages.filter(
      (m) => m.conversationId === activeConversationId
    );
    const lastUser = [...convMsgs].reverse().find((m) => m.role === "user");
    if (!lastUser) return;
    await handleSendMessage(lastUser.content, activeConversationId);
  };

  const handleDeleteConversation = (id: string) => {
    const remaining = conversations.filter((c) => c.id !== id);
    setConversations(remaining);
    setMessages((prev) => prev.filter((m) => m.conversationId !== id));
    if (activeConversationId === id && remaining[0]) {
      setActiveConversationId(remaining[0].id);
    }
    offlineVault.deleteConversation(id);
    syncServerMutation("deleteConversation", { id });
  };

  const handleTogglePinConversation = (conv: Conversation) => {
    const updated = { ...conv, pinned: !conv.pinned };
    setConversations((prev) =>
      prev.map((c) => (c.id === conv.id ? updated : c))
    );
    offlineVault.saveConversation(updated);
    syncServerMutation("upsertConversation", updated);
  };

  // Document & Library Handlers
  const handleAddDocument = (doc: StudyDocument) => {
    setDocuments((prev) => [doc, ...prev]);
    offlineVault.saveDocument(doc);
    syncServerMutation("upsertDocument", doc);
    showToast(`Indexed "${doc.title}" locally!`);
  };

  const handleDeleteDocument = (id: string) => {
    setDocuments((prev) => prev.filter((d) => d.id !== id));
    offlineVault.deleteDocument(id);
    syncServerMutation("deleteDocument", { id });
  };

  const handleSaveToLibrary = (
    title: string,
    content: string,
    subject: string,
    category: LibraryItem["category"] = "note"
  ) => {
    const item: LibraryItem = {
      id: `lib-${Date.now()}-${Math.floor(Math.random() * 999)}`,
      title,
      category,
      subject,
      content,
      tags: [subject, category],
      starred: false,
      createdAt: new Date().toISOString(),
    };
    setLibraryItems((prev) => [item, ...prev]);
    offlineVault.saveLibraryItem(item);
    syncServerMutation("upsertLibraryItem", item);
    showToast("Saved resource to Personal Knowledge Library");
  };

  const handleUpsertLibraryItem = (item: LibraryItem) => {
    setLibraryItems((prev) => {
      const exists = prev.some((x) => x.id === item.id);
      return exists ? prev.map((x) => (x.id === item.id ? item : x)) : [item, ...prev];
    });
    offlineVault.saveLibraryItem(item);
    syncServerMutation("upsertLibraryItem", item);
  };

  const handleDeleteLibraryItem = (id: string) => {
    setLibraryItems((prev) => prev.filter((i) => i.id !== id));
    offlineVault.deleteLibraryItem(id);
    syncServerMutation("deleteLibraryItem", { id });
  };

  // Study Studio, Quizzes, Flashcards, Learning Paths & Tasks Handlers
  const handleSaveQuizAttempt = (attempt: QuizAttempt) => {
    setQuizAttempts((prev) => [attempt, ...prev]);
    offlineVault.saveQuizAttempt(attempt);
    syncServerMutation("addQuizAttempt", attempt);
    showToast(
      `Quiz recorded (${attempt.score}/${attempt.totalQuestions}) · Knowledge Gap Detector updated`
    );
  };

  const handleSaveFlashcardDeck = (deck: FlashcardDeck) => {
    setFlashcardDecks((prev) => {
      const exists = prev.some((d) => d.id === deck.id);
      return exists
        ? prev.map((d) => (d.id === deck.id ? deck : d))
        : [deck, ...prev];
    });
    offlineVault.saveFlashcardDeck(deck);
    syncServerMutation("upsertFlashcardDeck", deck);
  };

  const handleDeleteFlashcardDeck = (id: string) => {
    setFlashcardDecks((prev) => prev.filter((d) => d.id !== id));
    offlineVault.deleteFlashcardDeck(id);
    syncServerMutation("deleteFlashcardDeck", { id });
  };

  const handleSaveLearningPath = (path: LearningPath) => {
    setLearningPaths((prev) => {
      const exists = prev.some((p) => p.id === path.id);
      return exists
        ? prev.map((p) => (p.id === path.id ? path : p))
        : [path, ...prev];
    });
    offlineVault.saveLearningPath(path);
    syncServerMutation("upsertLearningPath", path);
  };

  const handleDeleteLearningPath = (id: string) => {
    setLearningPaths((prev) => prev.filter((p) => p.id !== id));
    offlineVault.deleteLearningPath(id);
    syncServerMutation("deleteLearningPath", { id });
  };

  const handleSaveStudyTask = (task: StudyTask) => {
    setStudyTasks((prev) => {
      const exists = prev.some((t) => t.id === task.id);
      return exists
        ? prev.map((t) => (t.id === task.id ? task : t))
        : [task, ...prev];
    });
    offlineVault.saveStudyTask(task);
    syncServerMutation("upsertStudyTask", task);
  };

  const handleDeleteStudyTask = (id: string) => {
    setStudyTasks((prev) => prev.filter((t) => t.id !== id));
    offlineVault.deleteStudyTask(id);
    syncServerMutation("deleteStudyTask", { id });
  };

  const handleExportFullBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      application: "Edge Gallery – Intelligence Beyond Connectivity",
      developer: "Kamran Hussain (929-2025)",
      settings,
      conversations,
      messages,
      documents,
      libraryItems,
      quizAttempts,
      flashcardDecks,
      learningPaths,
      studyTasks,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `EdgeGallery_Offline_Backup_${new Date()
      .toISOString()
      .slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const weakGapCount = Array.from(
    new Set(quizAttempts.flatMap((q) => q.weakSubtopics))
  ).length;

  const sectionTitles: Record<NavSection, string> = {
    home: "Dashboard Overview",
    chat: "Intelligent AI Chat",
    vision: "Edge Vision – Image Intelligence",
    documents: "Document Intelligence",
    studio: "Smart Study Studio",
    math: "Mathematics & Science Assistant",
    paths: "Personalized Learning Paths",
    library: "Personal Knowledge Library",
    history: "Conversation History",
    settings: "Settings & Offline AI Engine",
    about: "About Edge Gallery",
  };

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#F8FAFC] dark:bg-[#070E1C] text-slate-900 dark:text-slate-100">
      {/* Left Deep-Navy Sidebar */}
      <SidebarNav
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        onNewChat={() => handleNewConversation("New Study Session")}
        isOpenMobile={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
        effectiveOnline={effectiveOnline}
        settings={settings}
        ollamaConnected={ollamaConnected}
        counts={{
          documents: documents.length,
          library: libraryItems.length,
          conversations: conversations.length,
          weakGaps: weakGapCount,
        }}
      />

      {/* Right Main Workspace */}
      <div className="flex flex-1 flex-col min-w-0 overflow-hidden">
        {/* Top Persistent Telemetry & Theme Header */}
        <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-slate-200/85 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 px-4 sm:px-6 backdrop-blur-xs">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileNavOpen(true)}
              className="rounded-xl p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="truncate text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                  {sectionTitles[activeSection]}
                </h2>
                <span className="hidden md:inline-flex items-center gap-1 rounded-full bg-blue-50 dark:bg-blue-950/70 px-2.5 py-0.5 text-[10px] font-bold text-blue-700 dark:text-sky-300 border border-blue-200/60 dark:border-blue-800/60">
                  <Sparkles className="h-3 w-3" />
                  <span>Intelligence Beyond Connectivity</span>
                </span>
              </div>
            </div>
          </div>

          {/* Right Header Telemetry Pills & Theme Toggle */}
          <div className="flex items-center gap-2">
            {/* Online / Offline Toggle Pill */}
            <button
              onClick={() =>
                handleUpdateSettings({
                  simulateOffline: !settings.simulateOffline,
                })
              }
              title="Click to test 100% Offline / Airplane operation"
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold border transition-all cursor-pointer ${
                effectiveOnline
                  ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/70"
                  : "bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-800"
              }`}
            >
              {effectiveOnline ? (
                <>
                  <Wifi className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Online · Local Engine</span>
                </>
              ) : (
                <>
                  <WifiOff className="h-3.5 w-3.5" />
                  <span>Offline Active</span>
                </>
              )}
            </button>

            {/* Privacy Lock Indicator */}
            <button
              onClick={() => setActiveSection("settings")}
              title="Student Privacy Shield Status"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-slate-100 dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
              <span>{settings.privacyLocalOnly ? "Local Private" : "Hybrid"}</span>
            </button>

            {/* Light / Dark Theme Switch */}
            <button
              onClick={() =>
                handleUpdateSettings({
                  theme: settings.theme === "light" ? "dark" : "light",
                })
              }
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-sky-300 hover:bg-blue-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              aria-label="Toggle Light or Dark Theme"
            >
              {settings.theme === "light" ? (
                <Moon className="h-4 w-4" />
              ) : (
                <Sun className="h-4 w-4" />
              )}
            </button>
          </div>
        </header>

        {/* Main Scrollable Content Surface */}
        <main className="flex-1 overflow-y-auto">
          {isLoadingWorkspace ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 p-8">
              <div className="h-9 w-9 animate-spin rounded-full border-3 border-blue-600 border-t-transparent" />
              <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                Initializing Edge Gallery Offline AI Workspace...
              </p>
            </div>
          ) : (
            <>
              {activeSection === "home" && (
                <HomeView
                  onNavigate={setActiveSection}
                  onStartTopicChat={(prompt) => {
                    const id = handleNewConversation(prompt.slice(0, 44));
                    handleSendMessage(prompt, id);
                  }}
                  onStartTopicQuiz={(topic) => {
                    setStudioDocHandoff(null);
                    setStudioTopicHandoff(topic);
                    setActiveSection("studio");
                  }}
                  onToggleTask={(task) =>
                    handleSaveStudyTask({ ...task, completed: !task.completed })
                  }
                  quizAttempts={quizAttempts}
                  studyTasks={studyTasks}
                  flashcardDecks={flashcardDecks}
                  documents={documents}
                  learningPaths={learningPaths}
                  settings={settings}
                  effectiveOnline={effectiveOnline}
                />
              )}

              {activeSection === "chat" && (
                <ChatView
                  conversations={conversations}
                  activeConversationId={activeConversationId}
                  messages={messages}
                  currentStyle={chatStyle}
                  socraticMode={socraticMode}
                  isGenerating={isGeneratingChat}
                  onSelectConversation={setActiveConversationId}
                  onNewConversation={() =>
                    handleNewConversation("New Study Session")
                  }
                  onDeleteConversation={handleDeleteConversation}
                  onTogglePinConversation={handleTogglePinConversation}
                  onChangeStyle={setChatStyle}
                  onToggleSocratic={() => setSocraticMode((s) => !s)}
                  onSendMessage={(txt) => handleSendMessage(txt)}
                  onRegenerateLast={handleRegenerateLast}
                  onSaveToLibrary={(title, content, subject) =>
                    handleSaveToLibrary(title, content, subject, "note")
                  }
                />
              )}

              {activeSection === "vision" && (
                <VisionView
                  settings={settings}
                  onSaveToLibrary={handleSaveToLibrary}
                  onCreateFlashcardDeck={(deck) => {
                    handleSaveFlashcardDeck(deck);
                    showToast("Created Visual Flashcard Deck in Study Studio!");
                  }}
                  onOpenEquationInMath={(eq) => {
                    setMathExprHandoff(eq);
                    setActiveSection("math");
                  }}
                />
              )}

              {activeSection === "documents" && (
                <DocumentsView
                  documents={documents}
                  onAddDocument={handleAddDocument}
                  onDeleteDocument={handleDeleteDocument}
                  onGenerateQuizFromDoc={(doc) => {
                    setStudioTopicHandoff("");
                    setStudioDocHandoff(doc);
                    setActiveSection("studio");
                  }}
                  onCreateFlashcardDeck={handleSaveFlashcardDeck}
                  onSaveToLibrary={handleSaveToLibrary}
                />
              )}

              {activeSection === "studio" && (
                <StudyStudioView
                  initialTopic={studioTopicHandoff}
                  initialDocForQuiz={studioDocHandoff}
                  documents={documents}
                  flashcardDecks={flashcardDecks}
                  quizAttempts={quizAttempts}
                  studyTasks={studyTasks}
                  settings={settings}
                  effectiveOnline={effectiveOnline}
                  onSaveQuizAttempt={handleSaveQuizAttempt}
                  onSaveFlashcardDeck={handleSaveFlashcardDeck}
                  onDeleteFlashcardDeck={handleDeleteFlashcardDeck}
                  onSaveStudyTask={handleSaveStudyTask}
                  onDeleteStudyTask={handleDeleteStudyTask}
                  onSaveToLibrary={(title, content, subject) =>
                    handleSaveToLibrary(title, content, subject, "note")
                  }
                  onOpenTopicInChat={(prompt) => {
                    const id = handleNewConversation(prompt.slice(0, 44));
                    handleSendMessage(prompt, id);
                  }}
                />
              )}

              {activeSection === "math" && (
                <MathAssistantView
                  initialExpression={mathExprHandoff}
                  onSaveToLibrary={handleSaveToLibrary}
                />
              )}

              {activeSection === "paths" && (
                <LearningPathsView
                  learningPaths={learningPaths}
                  onSaveLearningPath={handleSaveLearningPath}
                  onDeleteLearningPath={handleDeleteLearningPath}
                  onLaunchMilestoneChat={(prompt) => {
                    const id = handleNewConversation(prompt.slice(0, 44));
                    handleSendMessage(prompt, id);
                  }}
                  onLaunchMilestoneQuiz={(topic) => {
                    setStudioDocHandoff(null);
                    setStudioTopicHandoff(topic);
                    setActiveSection("studio");
                  }}
                />
              )}

              {activeSection === "library" && (
                <MyLibraryView
                  items={libraryItems}
                  onSaveItem={handleUpsertLibraryItem}
                  onDeleteItem={handleDeleteLibraryItem}
                />
              )}

              {activeSection === "history" && (
                <ChatHistoryView
                  conversations={conversations}
                  messages={messages}
                  onOpenConversation={(id) => {
                    setActiveConversationId(id);
                    setActiveSection("chat");
                  }}
                  onDeleteConversation={handleDeleteConversation}
                  onTogglePin={handleTogglePinConversation}
                />
              )}

              {activeSection === "settings" && (
                <SettingsView
                  settings={settings}
                  onUpdateSettings={handleUpdateSettings}
                  browserOnline={browserOnline}
                  ollamaConnected={ollamaConnected}
                  installedOllamaModels={installedOllamaModels}
                  onProbeOllama={() => probeOllama()}
                  onExportFullBackup={handleExportFullBackup}
                />
              )}

              {activeSection === "about" && <AboutView />}
            </>
          )}
        </main>
      </div>

      {/* Floating Notification Toast */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-2xl bg-[#081529] px-4 py-3 text-xs font-bold text-white shadow-xl ring-1 ring-sky-400/40">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
