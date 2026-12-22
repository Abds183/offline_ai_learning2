"use client";

import React from "react";
import {
  AlertTriangle,
  ArrowRight,
  BrainCircuit,
  Calculator,
  CheckCircle2,
  Circle,
  Compass,
  Cpu,
  Eye,
  FileText,
  Flame,
  Library,
  MessageSquareText,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import type {
  AppSettings,
  FlashcardDeck,
  LearningPath,
  NavSection,
  QuizAttempt,
  StudyDocument,
  StudyTask,
} from "@/lib/types";

interface HomeViewProps {
  onNavigate: (section: NavSection) => void;
  onStartTopicChat: (prompt: string) => void;
  onStartTopicQuiz: (topic: string) => void;
  onToggleTask: (task: StudyTask) => void;
  quizAttempts: QuizAttempt[];
  studyTasks: StudyTask[];
  flashcardDecks: FlashcardDeck[];
  documents: StudyDocument[];
  learningPaths: LearningPath[];
  settings: AppSettings;
  effectiveOnline: boolean;
}

export function HomeView({
  onNavigate,
  onStartTopicChat,
  onStartTopicQuiz,
  onToggleTask,
  quizAttempts,
  studyTasks,
  flashcardDecks,
  documents,
  learningPaths,
  settings,
  effectiveOnline,
}: HomeViewProps) {
  // Compute Daily Learning Companion metrics
  const completedTasks = studyTasks.filter((t) => t.completed).length;
  const totalTasks = studyTasks.length || 1;
  const taskProgress = Math.round((completedTasks / totalTasks) * 100);

  const allCards = flashcardDecks.flatMap((d) => d.cards);
  const masteredCards = allCards.filter((c) => c.mastery >= 2).length;

  const avgQuizScore =
    quizAttempts.length > 0
      ? Math.round(
          (quizAttempts.reduce(
            (acc, q) => acc + q.score / Math.max(1, q.totalQuestions),
            0
          ) /
            quizAttempts.length) *
            100
        )
      : 84;

  // Knowledge Gap Detector aggregation across quiz & exam history
  const weakSubtopics = Array.from(
    new Set(quizAttempts.flatMap((q) => q.weakSubtopics))
  ).slice(0, 5);

  const quickTools: {
    id: NavSection;
    title: string;
    subtitle: string;
    badge: string;
    icon: React.ComponentType<{ className?: string }>;
    accent: string;
  }[] = [
    {
      id: "chat",
      title: "Intelligent AI Chat",
      subtitle:
        "Beginner-to-Academic explanations, Socratic mode, and 4-lens Explain It Differently.",
      badge: "4 Styles + Socratic",
      icon: MessageSquareText,
      accent: "from-blue-600 to-sky-500",
    },
    {
      id: "vision",
      title: "Edge Vision",
      subtitle:
        "Inspect educational diagrams, webcam photos, charts, and equations step-by-step.",
      badge: "Visual AI",
      icon: Eye,
      accent: "from-sky-600 to-cyan-500",
    },
    {
      id: "documents",
      title: "Document Intelligence",
      subtitle:
        "Upload PDF, TXT, or Markdown notes for instant summaries, concepts, and grounded Q&A.",
      badge: `${documents.length} Local Docs`,
      icon: FileText,
      accent: "from-indigo-600 to-blue-500",
    },
    {
      id: "studio",
      title: "Smart Study Studio",
      subtitle:
        "Quiz & MCQ generator, Timed Exams, Flashcards, Cornell Notes, Vocab & Concept Maps.",
      badge: "10 Study Tools",
      icon: BrainCircuit,
      accent: "from-blue-700 to-indigo-500",
    },
    {
      id: "math",
      title: "Mathematics & Science",
      subtitle:
        "Symbolic derivatives, step-by-step algebra, progressive hints, live plotting & physics lab.",
      badge: "Step-by-Step AST",
      icon: Calculator,
      accent: "from-cyan-600 to-blue-600",
    },
    {
      id: "paths",
      title: "Learning Paths",
      subtitle:
        "Generate structured multi-week study roadmaps tailored to your subject and goals.",
      badge: `${learningPaths.length} Active`,
      icon: Compass,
      accent: "from-blue-600 to-teal-500",
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      {/* Hero Banner with Exact Required Welcome Message */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#091832] via-[#0F2952] to-[#1D4ED8] p-6 sm:p-8 text-white shadow-xl shadow-blue-900/15 border border-blue-400/20">
        <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-sky-400/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 left-1/3 h-56 w-56 rounded-full bg-blue-500/20 blur-3xl" />

        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-3xl space-y-3">
            <div className="inline-flex flex-wrap items-center gap-2 rounded-full bg-white/10 px-3.5 py-1 text-xs font-semibold text-sky-200 ring-1 ring-white/20 backdrop-blur-xs">
              <Sparkles className="h-3.5 w-3.5 text-sky-300" />
              <span>EDGE GALLERY · INTELLIGENCE BEYOND CONNECTIVITY</span>
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight leading-tight text-white">
              Welcome to Edge Gallery – Your Knowledge, Your Intelligence, Your Learning Space.
            </h1>
            <p className="text-sm sm:text-base text-blue-100/90 leading-relaxed max-w-2xl">
              Explore difficult concepts, analyze diagrams and study documents, solve equations with progressive hints, and prepare for exams—powered by privacy-first offline intelligence.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                onClick={() => onNavigate("chat")}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-400 to-blue-500 px-5 py-2.5 text-sm font-bold text-slate-950 shadow-lg shadow-sky-500/25 transition-all hover:brightness-110 cursor-pointer"
              >
                <span>Launch AI Tutor</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                onClick={() => onNavigate("studio")}
                className="inline-flex items-center gap-2 rounded-xl bg-white/12 px-4 py-2.5 text-sm font-semibold text-white ring-1 ring-white/25 backdrop-blur-xs transition-colors hover:bg-white/20 cursor-pointer"
              >
                <BrainCircuit className="h-4 w-4 text-sky-300" />
                <span>Open Smart Study Studio</span>
              </button>
              <button
                onClick={() => onNavigate("documents")}
                className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-semibold text-blue-100 ring-1 ring-white/15 transition-colors hover:bg-white/20 cursor-pointer"
              >
                <FileText className="h-4 w-4 text-sky-300" />
                <span>Study From Document</span>
              </button>
            </div>
          </div>

          {/* Live Engine & Student Readiness Summary */}
          <div className="shrink-0 rounded-2xl bg-slate-950/45 p-4 sm:p-5 ring-1 ring-white/15 backdrop-blur-md lg:w-80 space-y-3">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-300">
                <Cpu className="h-4 w-4" />
                Offline AI Status
              </span>
              <span className="rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300 border border-emerald-400/30">
                {effectiveOnline ? "Local Ready" : "Airplane Active"}
              </span>
            </div>
            <div className="space-y-1.5 text-xs text-blue-100/90">
              <div className="flex justify-between">
                <span className="text-slate-300">Active Model:</span>
                <span className="font-mono font-semibold text-white">
                  {settings.selectedModelId}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-300">Document Privacy:</span>
                <span className="font-semibold text-emerald-300">
                  {settings.privacyLocalOnly ? "Zero-Cloud Lock" : "Hybrid"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-300">Academic Style:</span>
                <span className="font-semibold text-sky-200">
                  {settings.defaultStyle}
                </span>
              </div>
            </div>
            <button
              onClick={() => onNavigate("settings")}
              className="w-full rounded-xl bg-white/10 py-2 text-xs font-semibold text-sky-200 hover:bg-white/20 transition-colors cursor-pointer"
            >
              Manage Local AI Runtimes →
            </button>
          </div>
        </div>
      </section>

      {/* Daily Learning Companion Metrics Strip */}
      <section className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
        <div className="rounded-2xl bg-white dark:bg-slate-900 p-4 border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Daily Study Progress
            </span>
            <Flame className="h-4 w-4 text-blue-600 dark:text-sky-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {taskProgress}%
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              ({completedTasks}/{studyTasks.length} tasks)
            </span>
          </div>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-blue-600 to-sky-400 transition-all"
              style={{ width: `${taskProgress}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 p-4 border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Quiz Mastery Score
            </span>
            <TrendingUp className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {avgQuizScore}%
            </span>
            <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
              {quizAttempts.length} attempt{quizAttempts.length === 1 ? "" : "s"}
            </span>
          </div>
          <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
            Tracked locally in Knowledge Gap Detector
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 p-4 border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Flashcards Mastered
            </span>
            <Target className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {masteredCards}/{allCards.length}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              cards
            </span>
          </div>
          <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
            Across {flashcardDecks.length} active study deck{flashcardDecks.length === 1 ? "" : "s"}
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 p-4 border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Knowledge Vault
            </span>
            <ShieldCheck className="h-4 w-4 text-sky-600 dark:text-sky-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {documents.length}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              study docs indexed
            </span>
          </div>
          <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
            Saved in your browser
          </p>
        </div>
      </section>

      {/* Quick-Access AI Modules Grid */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Quick-Access Learning Modules
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Jump directly into any multimodal educational workspace
            </p>
          </div>
          <button
            onClick={() => onNavigate("library")}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-sky-400 hover:underline cursor-pointer"
          >
            <Library className="h-3.5 w-3.5" />
            <span>View Personal Library</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {quickTools.map((tool) => {
            const Icon = tool.icon;
            return (
              <button
                key={tool.id}
                onClick={() => onNavigate(tool.id)}
                className="group flex flex-col justify-between rounded-2xl bg-white dark:bg-slate-900 p-5 text-left border border-slate-200/85 dark:border-slate-800 shadow-xs transition-all hover:-translate-y-0.5 hover:border-blue-400 dark:hover:border-sky-500/60 hover:shadow-md cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between mb-3.5">
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${tool.accent} text-white shadow-sm`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="rounded-full bg-blue-50 dark:bg-blue-950/70 px-2.5 py-1 text-[11px] font-semibold text-blue-700 dark:text-sky-300 border border-blue-200/60 dark:border-blue-800/60">
                      {tool.badge}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-sky-400 transition-colors">
                    {tool.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {tool.subtitle}
                  </p>
                </div>
                <div className="mt-4 flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-sky-400">
                  <span>Open Module</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Bottom Two-Column Intelligence Row: Knowledge Gap Detector + Daily Study Companion */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Knowledge Gap Detector & Smart Revision */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 p-5 border border-slate-200/85 dark:border-slate-800 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400">
                  <AlertTriangle className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Knowledge Gap Detector & Smart Revision
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Automatically pinpoints subtopics needing reinforcement from quiz performance
                  </p>
                </div>
              </div>
            </div>

            {weakSubtopics.length === 0 ? (
              <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 p-4 text-xs text-emerald-800 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/50">
                No active knowledge gaps detected! Take a diagnostic quiz or timed exam in{" "}
                <strong>Study Studio</strong> to calibrate personalized revision topics.
              </div>
            ) : (
              <div className="space-y-2.5 mt-3">
                {weakSubtopics.map((gap) => (
                  <div
                    key={gap}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3 border border-slate-200/70 dark:border-slate-700/70"
                  >
                    <div>
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                        {gap}
                      </span>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Recommended for targeted Feynman explanation & active recall
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() =>
                          onStartTopicChat(
                            `Help me master "${gap}" step-by-step using simple analogies and an example`
                          )
                        }
                        className="rounded-lg bg-blue-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-blue-700 transition-colors cursor-pointer"
                      >
                        Revise in Chat
                      </button>
                      <button
                        onClick={() => onStartTopicQuiz(gap)}
                        className="rounded-lg bg-white dark:bg-slate-900 px-2.5 py-1.5 text-[11px] font-semibold text-blue-700 dark:text-sky-300 border border-blue-200 dark:border-slate-700 hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                      >
                        Practice Quiz
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-slate-400">
              Want a timed test simulation?
            </span>
            <button
              onClick={() => onNavigate("studio")}
              className="font-semibold text-blue-600 dark:text-sky-400 hover:underline cursor-pointer"
            >
              Launch Exam Preparation Mode →
            </button>
          </div>
        </div>

        {/* Daily Learning Companion Planner */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 p-5 border border-slate-200/85 dark:border-slate-800 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Daily Learning Companion — Today&apos;s Agenda
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Check off study milestones as you progress offline or online
                </p>
              </div>
              <button
                onClick={() => onNavigate("studio")}
                className="text-xs font-semibold text-blue-600 dark:text-sky-400 hover:underline cursor-pointer"
              >
                Full Planner
              </button>
            </div>

            <div className="space-y-2 mt-3">
              {studyTasks.slice(0, 4).map((task) => (
                <button
                  key={task.id}
                  onClick={() => onToggleTask(task)}
                  className="flex w-full items-center justify-between gap-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3 text-left border border-slate-200/70 dark:border-slate-700/70 hover:border-blue-400/60 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {task.completed ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                    ) : (
                      <Circle className="h-4 w-4 text-slate-400 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p
                        className={`truncate text-xs font-semibold ${
                          task.completed
                            ? "line-through text-slate-400"
                            : "text-slate-800 dark:text-slate-100"
                        }`}
                      >
                        {task.title}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {task.subject} · {task.durationMinutes} min · Due {task.dueDate}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                      task.priority === "high"
                        ? "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                        : task.priority === "medium"
                        ? "bg-blue-500/15 text-blue-600 dark:text-sky-400"
                        : "bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    {task.priority}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-slate-400">
              Need a structured multi-week curriculum?
            </span>
            <button
              onClick={() => onNavigate("paths")}
              className="font-semibold text-blue-600 dark:text-sky-400 hover:underline cursor-pointer"
            >
              Generate Learning Path →
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
