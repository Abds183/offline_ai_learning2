"use client";

import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  BrainCircuit,
  CalendarCheck,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  GitBranch,
  Layers,
  Languages,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  generateConceptMap,
  generateEducationalResponse,
  generateFlashcards,
  generateQuizQuestions,
  generateVocabularyList,
  processDocumentLocally,
} from "@/lib/ai-engine";
import { FormattedContent } from "./FormattedContent";
import type {
  AppSettings,
  ExplainDifferentlyPayload,
  FlashcardDeck,
  QuizAttempt,
  QuizQuestion,
  StudyDocument,
  StudyTask,
} from "@/lib/types";

type StudioTab =
  | "quiz"
  | "exam"
  | "flashcards"
  | "simplifier"
  | "vocab"
  | "planner"
  | "conceptmap";

interface StudyStudioViewProps {
  initialTopic?: string;
  initialDocForQuiz?: StudyDocument | null;
  documents: StudyDocument[];
  flashcardDecks: FlashcardDeck[];
  quizAttempts: QuizAttempt[];
  studyTasks: StudyTask[];
  settings: AppSettings;
  effectiveOnline: boolean;
  onSaveQuizAttempt: (attempt: QuizAttempt) => void;
  onSaveFlashcardDeck: (deck: FlashcardDeck) => void;
  onDeleteFlashcardDeck: (id: string) => void;
  onSaveStudyTask: (task: StudyTask) => void;
  onDeleteStudyTask: (id: string) => void;
  onSaveToLibrary: (title: string, content: string, subject: string) => void;
  onOpenTopicInChat: (prompt: string) => void;
}

export function StudyStudioView({
  initialTopic = "",
  initialDocForQuiz = null,
  documents,
  flashcardDecks,
  quizAttempts,
  studyTasks,
  settings,
  effectiveOnline,
  onSaveQuizAttempt,
  onSaveFlashcardDeck,
  onDeleteFlashcardDeck,
  onSaveStudyTask,
  onDeleteStudyTask,
  onSaveToLibrary,
  onOpenTopicInChat,
}: StudyStudioViewProps) {
  const [activeTab, setActiveTab] = useState<StudioTab>("quiz");

  // 1. Quiz & MCQ Generator State
  const [quizTopic, setQuizTopic] = useState(
    initialDocForQuiz?.title || initialTopic || "Photosynthesis & Cellular Bioenergetics"
  );
  const [quizSourceDocId, setQuizSourceDocId] = useState<string>(
    initialDocForQuiz?.id || ""
  );
  const [quizDifficulty, setQuizDifficulty] = useState<
    "Beginner" | "Intermediate" | "Advanced"
  >("Intermediate");
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>(() =>
    generateQuizQuestions({
      topicOrText: initialDocForQuiz?.rawText || initialTopic || "Photosynthesis",
      subject: initialDocForQuiz?.subject || "STEM",
      difficulty: "Intermediate",
      count: 5,
    })
  );
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  // Sync if navigated from Document Intelligence or Home Knowledge Gap
  useEffect(() => {
    if (initialDocForQuiz) {
      setActiveTab("quiz");
      setQuizTopic(initialDocForQuiz.title);
      setQuizSourceDocId(initialDocForQuiz.id);
      setQuizQuestions(
        generateQuizQuestions({
          topicOrText: initialDocForQuiz.rawText,
          subject: initialDocForQuiz.subject,
          difficulty: "Intermediate",
          count: 5,
        })
      );
      setQuizAnswers({});
      setQuizSubmitted(false);
    } else if (initialTopic) {
      setActiveTab("quiz");
      setQuizTopic(initialTopic);
      setQuizSourceDocId("");
      setQuizQuestions(
        generateQuizQuestions({
          topicOrText: initialTopic,
          subject: "STEM",
          difficulty: "Intermediate",
          count: 5,
        })
      );
      setQuizAnswers({});
      setQuizSubmitted(false);
    }
  }, [initialDocForQuiz, initialTopic]);

  // 2. Timed Exam Preparation Mode State
  const [examTopic, setExamTopic] = useState("Newtonian Mechanics & Calculus");
  const [examRunning, setExamRunning] = useState(false);
  const [examFinished, setExamFinished] = useState(false);
  const [examSecondsLeft, setExamSecondsLeft] = useState(300); // 5 min timed exam
  const [examQuestions, setExamQuestions] = useState<QuizQuestion[]>([]);
  const [examAnswers, setExamAnswers] = useState<Record<string, number>>({});

  useEffect(() => {
    if (!examRunning) return;
    if (examSecondsLeft <= 0) {
      handleFinishExam();
      return;
    }
    const timer = setInterval(() => {
      setExamSecondsLeft((s) => s - 1);
    }, 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [examRunning, examSecondsLeft]);

  // 3. Flashcards State
  const [activeDeckId, setActiveDeckId] = useState<string>(
    flashcardDecks[0]?.id ?? ""
  );
  const [cardIndex, setCardIndex] = useState(0);
  const [cardFlipped, setCardFlipped] = useState(false);
  const [newDeckTopic, setNewDeckTopic] = useState("");
  const [newDeckSubject, setNewDeckSubject] = useState("Computer Science");

  // 4. Topic Simplifier, Concept Explainer & Automatic Study Notes
  const [simplifyTopic, setSimplifyTopic] = useState(
    "Neural Networks & Quantization"
  );
  const [simplifyOutput, setSimplifyOutput] = useState<{
    explanation: string;
    analogies: ExplainDifferentlyPayload;
    cornellNotes: string;
  } | null>(null);
  const [notesSavedToast, setNotesSavedToast] = useState(false);

  // 5. Vocabulary Builder State
  const [vocabTopic, setVocabTopic] = useState("Photosynthesis & Bioenergetics");
  const [vocabCards, setVocabCards] = useState(() =>
    generateVocabularyList("Photosynthesis", "Biology")
  );
  const [hideVocabDefs, setHideVocabDefs] = useState(false);
  const [revealedVocab, setRevealedVocab] = useState<Record<number, boolean>>({});

  // 6. Study Planner & Smart Revision State
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskSubject, setNewTaskSubject] = useState("Mathematics");
  const [newTaskPriority, setNewTaskPriority] = useState<
    "high" | "medium" | "low"
  >("medium");
  const [newTaskMinutes, setNewTaskMinutes] = useState(45);

  // 7. Concept Connection Map State
  const [mapTopic, setMapTopic] = useState("Differential & Integral Calculus");
  const [conceptGraph, setConceptGraph] = useState(() =>
    generateConceptMap("Differential & Integral Calculus")
  );
  const [selectedNodeId, setSelectedNodeId] = useState<string>("n3");

  const handleGenerateQuiz = (e: React.FormEvent) => {
    e.preventDefault();
    const matchedDoc = documents.find((d) => d.id === quizSourceDocId);
    const qs = generateQuizQuestions({
      topicOrText: matchedDoc ? matchedDoc.rawText : quizTopic,
      subject: matchedDoc ? matchedDoc.subject : "Academic STEM",
      difficulty: quizDifficulty,
      count: 5,
    });
    setQuizQuestions(qs);
    setQuizAnswers({});
    setQuizSubmitted(false);
  };

  const handleSubmitQuiz = () => {
    setQuizSubmitted(true);
    let score = 0;
    const weakSubtopics: string[] = [];
    const enriched = quizQuestions.map((q) => {
      const ua = quizAnswers[q.id];
      if (ua === q.correctIndex) {
        score++;
      } else {
        weakSubtopics.push(q.subtopic);
      }
      return { ...q, userAnswer: ua };
    });

    onSaveQuizAttempt({
      id: `attempt-${Date.now()}`,
      topic: quizTopic,
      subject: "Academic Study",
      difficulty: quizDifficulty,
      mode: "quiz",
      score,
      totalQuestions: quizQuestions.length,
      timeSpentSeconds: 120,
      weakSubtopics,
      questionsData: enriched,
      createdAt: new Date().toISOString(),
    });
  };

  const handleStartExam = () => {
    const qs = [
      ...generateQuizQuestions({
        topicOrText: examTopic,
        subject: "Exam Simulation",
        difficulty: "Advanced",
        count: 5,
      }),
      ...generateQuizQuestions({
        topicOrText: "Calculus derivative integral",
        subject: "Mathematics",
        difficulty: "Intermediate",
        count: 3,
      }),
    ].slice(0, 6);
    setExamQuestions(qs);
    setExamAnswers({});
    setExamSecondsLeft(300);
    setExamFinished(false);
    setExamRunning(true);
  };

  const handleFinishExam = () => {
    setExamRunning(false);
    setExamFinished(true);
    let score = 0;
    const weak: string[] = [];
    const enriched = examQuestions.map((q) => {
      const ua = examAnswers[q.id];
      if (ua === q.correctIndex) score++;
      else weak.push(q.subtopic);
      return { ...q, userAnswer: ua };
    });

    onSaveQuizAttempt({
      id: `exam-${Date.now()}`,
      topic: `Timed Exam: ${examTopic}`,
      subject: "Exam Prep",
      difficulty: "Advanced",
      mode: "exam",
      score,
      totalQuestions: examQuestions.length,
      timeSpentSeconds: 300 - examSecondsLeft,
      weakSubtopics: weak,
      questionsData: enriched,
      createdAt: new Date().toISOString(),
    });
  };

  const handleCreateDeck = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDeckTopic.trim()) return;
    const cards = generateFlashcards(newDeckTopic, newDeckSubject);
    const deck: FlashcardDeck = {
      id: `deck-${Date.now()}`,
      title: newDeckTopic.trim(),
      subject: newDeckSubject,
      cards,
      createdAt: new Date().toISOString(),
    };
    onSaveFlashcardDeck(deck);
    setActiveDeckId(deck.id);
    setCardIndex(0);
    setCardFlipped(false);
    setNewDeckTopic("");
  };

  const handleRateCardMastery = (mastery: number) => {
    const deck =
      flashcardDecks.find((d) => d.id === activeDeckId) ?? flashcardDecks[0];
    if (!deck) return;
    const updatedCards = deck.cards.map((c, idx) =>
      idx === cardIndex ? { ...c, mastery } : c
    );
    onSaveFlashcardDeck({ ...deck, cards: updatedCards });
    setCardFlipped(false);
    setCardIndex((prev) => (prev + 1) % deck.cards.length);
  };

  const handleRunSimplifier = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!simplifyTopic.trim()) return;
    const res = await generateEducationalResponse({
      prompt: simplifyTopic,
      history: [],
      style: "Beginner",
      socraticMode: false,
      settings,
      documents,
      isOnline: effectiveOnline,
    });
    const docNotes = processDocumentLocally({
      title: simplifyTopic,
      fileName: "Study_Notes.md",
      fileType: "md",
      fileSize: res.content.length,
      rawText: `${res.content} ${res.analogies.analogy} ${res.analogies.example}`,
    });
    setSimplifyOutput({
      explanation: res.content,
      analogies: res.analogies,
      cornellNotes: docNotes.revisionNotes,
    });
  };

  useEffect(() => {
    handleRunSimplifier();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activeDeck =
    flashcardDecks.find((d) => d.id === activeDeckId) ??
    flashcardDecks[0] ??
    null;
  const currentCard = activeDeck?.cards[cardIndex] ?? null;

  const detectedGaps = Array.from(
    new Set(quizAttempts.flatMap((q) => q.weakSubtopics))
  );

  const studioTabs: {
    id: StudioTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: "quiz", label: "Quiz & MCQ Generator", icon: BrainCircuit },
    { id: "exam", label: "Timed Exam Mode", icon: Clock },
    { id: "flashcards", label: "Flashcard Creator", icon: Layers },
    { id: "simplifier", label: "Simplifier & Study Notes", icon: FileSpreadsheet },
    { id: "vocab", label: "Vocabulary Builder", icon: Languages },
    { id: "planner", label: "Planner & Smart Revision", icon: CalendarCheck },
    { id: "conceptmap", label: "Concept Connection Map", icon: GitBranch },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      {/* Studio Header */}
      <div>
        <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 dark:bg-blue-950/70 px-3 py-1 text-xs font-bold text-blue-700 dark:text-sky-300 border border-blue-200/70 dark:border-blue-800/60 mb-2">
          <Sparkles className="h-3.5 w-3.5" />
          <span>SMART STUDY STUDIO · 10 INTEGRATED LEARNING TOOLS</span>
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          Active Recall, Exam Simulation &amp; Concept Mastery Workspace
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          Generate custom MCQs, take timed mock exams, train flashcards, simplify complex topics, and map concept connections offline.
        </p>
      </div>

      {/* Sub-Navigation Pills */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {studioTabs.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                active
                  ? "bg-gradient-to-r from-blue-600 to-sky-500 text-white shadow-sm"
                  : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-blue-400"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. AI QUIZ & MCQ GENERATOR */}
      {activeTab === "quiz" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleGenerateQuiz}
            className="lg:col-span-4 rounded-2xl bg-white dark:bg-slate-900 p-5 border border-slate-200 dark:border-slate-800 space-y-4 h-fit"
          >
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Configure AI Quiz / MCQ Set
            </h2>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Topic or Concept
              </label>
              <input
                type="text"
                value={quizTopic}
                onChange={(e) => {
                  setQuizTopic(e.target.value);
                  setQuizSourceDocId("");
                }}
                placeholder="e.g., Photosynthesis, Big-O Algorithms, Calculus..."
                className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-xs text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Or Ground Quiz in Uploaded Local Document
              </label>
              <select
                value={quizSourceDocId}
                onChange={(e) => {
                  const id = e.target.value;
                  setQuizSourceDocId(id);
                  const d = documents.find((doc) => doc.id === id);
                  if (d) setQuizTopic(d.title);
                }}
                className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700"
              >
                <option value="">-- Custom Topic Mode --</option>
                {documents.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.title} ({d.subject})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Difficulty Level
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(["Beginner", "Intermediate", "Advanced"] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setQuizDifficulty(lvl)}
                    className={`rounded-lg py-1.5 text-xs font-semibold border cursor-pointer ${
                      quizDifficulty === lvl
                        ? "bg-blue-600 text-white border-blue-600"
                        : "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 py-2.5 text-xs font-bold text-white shadow-sm hover:brightness-110 cursor-pointer"
            >
              Generate Fresh Multiple-Choice Quiz
            </button>
          </form>

          <div className="lg:col-span-8 rounded-2xl bg-white dark:bg-slate-900 p-5 sm:p-6 border border-slate-200 dark:border-slate-800 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {quizTopic}
                </h3>
                <p className="text-xs text-slate-500">
                  {quizQuestions.length} Multiple-Choice Questions · Results feed Knowledge Gap Detector
                </p>
              </div>
              {quizSubmitted && (
                <span className="rounded-xl bg-blue-600 px-3.5 py-1.5 text-xs font-extrabold text-white">
                  Score:{" "}
                  {
                    quizQuestions.filter(
                      (q) => quizAnswers[q.id] === q.correctIndex
                    ).length
                  }{" "}
                  / {quizQuestions.length}
                </span>
              )}
            </div>

            <div className="space-y-4">
              {quizQuestions.map((q, qIdx) => {
                const selected = quizAnswers[q.id];
                return (
                  <div
                    key={q.id}
                    className="rounded-xl bg-slate-50 dark:bg-slate-800/50 p-4 border border-slate-200/70 dark:border-slate-700 space-y-3"
                  >
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {qIdx + 1}. {q.question}
                    </p>
                    <div className="space-y-2">
                      {q.options.map((opt, optIdx) => {
                        const isPicked = selected === optIdx;
                        const isCorrect = q.correctIndex === optIdx;
                        let styleCls =
                          "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-blue-400";

                        if (quizSubmitted) {
                          if (isCorrect) {
                            styleCls =
                              "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-900 dark:text-emerald-200 font-semibold";
                          } else if (isPicked && !isCorrect) {
                            styleCls =
                              "bg-rose-50 dark:bg-rose-950/50 border-rose-500 text-rose-900 dark:text-rose-200";
                          }
                        } else if (isPicked) {
                          styleCls =
                            "bg-blue-50 dark:bg-blue-950/60 border-blue-600 text-blue-900 dark:text-sky-200 font-semibold";
                        }

                        return (
                          <button
                            key={optIdx}
                            type="button"
                            disabled={quizSubmitted}
                            onClick={() =>
                              setQuizAnswers((prev) => ({
                                ...prev,
                                [q.id]: optIdx,
                              }))
                            }
                            className={`flex w-full items-start gap-2.5 rounded-xl p-3 text-left text-xs border transition-colors cursor-pointer ${styleCls}`}
                          >
                            <span className="font-mono font-bold">
                              {String.fromCharCode(65 + optIdx)}.
                            </span>
                            <span>{opt}</span>
                          </button>
                        );
                      })}
                    </div>

                    {quizSubmitted && (
                      <div className="rounded-lg bg-blue-50/70 dark:bg-blue-950/40 p-3 text-xs text-slate-700 dark:text-slate-200 border-l-3 border-blue-600">
                        <strong>Explanation ({q.subtopic}):</strong> {q.explanation}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {!quizSubmitted ? (
              <button
                onClick={handleSubmitQuiz}
                className="w-full rounded-xl bg-blue-600 py-3 text-xs font-bold text-white hover:bg-blue-700 transition-colors cursor-pointer"
              >
                Submit Answers &amp; Detect Knowledge Gaps
              </button>
            ) : (
              <button
                onClick={() => {
                  setQuizAnswers({});
                  setQuizSubmitted(false);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-100 dark:bg-slate-800 px-4 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-200 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Retry Quiz</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* 2. EXAM PREPARATION MODE (TIMED TEST) */}
      {activeTab === "exam" && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 p-6 border border-slate-200 dark:border-slate-800 space-y-6">
          {!examRunning && !examFinished ? (
            <div className="max-w-xl mx-auto text-center py-6 space-y-4">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 text-white">
                <Clock className="h-6 w-6" />
              </div>
              <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                Timed Examination Preparation Mode
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                Simulate real academic exam pressure with a 5-minute countdown clock, no hints during testing, comprehensive answer evaluation, and automatic Knowledge Gap logging.
              </p>
              <div className="text-left">
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Examination Subject / Focus Topic
                </label>
                <input
                  type="text"
                  value={examTopic}
                  onChange={(e) => setExamTopic(e.target.value)}
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 px-4 py-2.5 text-xs text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700"
                />
              </div>
              <button
                onClick={handleStartExam}
                className="w-full rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 py-3 text-sm font-bold text-white shadow-md cursor-pointer"
              >
                Start 5:00 Timed Practice Exam
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-900 text-white px-4 py-3">
                <div>
                  <span className="text-xs font-bold text-sky-300 uppercase">
                    {examFinished ? "Examination Complete" : "Live Timed Examination"}
                  </span>
                  <h3 className="text-sm font-bold">{examTopic}</h3>
                </div>
                <div className="flex items-center gap-3">
                  <span className="rounded-lg bg-white/10 px-3 py-1.5 font-mono text-sm font-extrabold text-amber-300">
                    ⏱ {Math.floor(examSecondsLeft / 60)}:
                    {String(examSecondsLeft % 60).padStart(2, "0")}
                  </span>
                  {examRunning && (
                    <button
                      onClick={handleFinishExam}
                      className="rounded-lg bg-emerald-500 px-3.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer"
                    >
                      Submit Exam Early
                    </button>
                  )}
                </div>
              </div>

              {examFinished && (
                <div className="rounded-2xl bg-blue-50 dark:bg-blue-950/50 p-4 border border-blue-200 dark:border-blue-800 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h4 className="text-base font-extrabold text-blue-950 dark:text-white">
                      Final Exam Evaluation:{" "}
                      {
                        examQuestions.filter(
                          (q) => examAnswers[q.id] === q.correctIndex
                        ).length
                      }{" "}
                      / {examQuestions.length} Correct
                    </h4>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      Missed subtopics have been automatically added to your Smart Revision queue.
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setExamFinished(false);
                      setExamRunning(false);
                    }}
                    className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white cursor-pointer"
                  >
                    New Exam Setup
                  </button>
                </div>
              )}

              <div className="space-y-4">
                {examQuestions.map((q, idx) => (
                  <div
                    key={q.id}
                    className="rounded-xl bg-slate-50 dark:bg-slate-800/50 p-4 border border-slate-200 dark:border-slate-700 space-y-2.5"
                  >
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      Q{idx + 1}. {q.question}
                    </p>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {q.options.map((opt, oIdx) => {
                        const picked = examAnswers[q.id] === oIdx;
                        const correct = q.correctIndex === oIdx;
                        return (
                          <button
                            key={oIdx}
                            disabled={examFinished}
                            onClick={() =>
                              setExamAnswers((prev) => ({
                                ...prev,
                                [q.id]: oIdx,
                              }))
                            }
                            className={`rounded-xl p-3 text-left text-xs border transition-colors cursor-pointer ${
                              examFinished
                                ? correct
                                  ? "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 font-bold"
                                  : picked
                                  ? "bg-rose-50 dark:bg-rose-950/50 border-rose-500"
                                  : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700"
                                : picked
                                ? "bg-blue-600 text-white border-blue-600 font-semibold"
                                : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:border-blue-400"
                            }`}
                          >
                            {String.fromCharCode(65 + oIdx)}. {opt}
                          </button>
                        );
                      })}
                    </div>
                    {examFinished && (
                      <p className="text-xs text-blue-700 dark:text-sky-300 pt-1">
                        <strong>Answer Rationale:</strong> {q.explanation}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3. FLASHCARD CREATOR & SPACED REVIEW */}
      {activeTab === "flashcards" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-4 space-y-4">
            <form
              onSubmit={handleCreateDeck}
              className="rounded-2xl bg-white dark:bg-slate-900 p-5 border border-slate-200 dark:border-slate-800 space-y-3"
            >
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                AI Flashcard Deck Creator
              </h3>
              <input
                type="text"
                required
                value={newDeckTopic}
                onChange={(e) => setNewDeckTopic(e.target.value)}
                placeholder="Enter topic or paste paragraph..."
                className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-xs text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700"
              />
              <input
                type="text"
                value={newDeckSubject}
                onChange={(e) => setNewDeckSubject(e.target.value)}
                placeholder="Subject (e.g., Biology, CS)"
                className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-xs text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 py-2 text-xs font-bold text-white cursor-pointer"
              >
                + Generate Flashcard Deck
              </button>
            </form>

            <div className="rounded-2xl bg-white dark:bg-slate-900 p-4 border border-slate-200 dark:border-slate-800 space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Your Flashcard Decks ({flashcardDecks.length})
              </h4>
              {flashcardDecks.map((d) => (
                <div
                  key={d.id}
                  onClick={() => {
                    setActiveDeckId(d.id);
                    setCardIndex(0);
                    setCardFlipped(false);
                  }}
                  className={`flex items-center justify-between rounded-xl p-3 border cursor-pointer ${
                    activeDeck?.id === d.id
                      ? "bg-blue-50 dark:bg-blue-950/60 border-blue-500"
                      : "bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700"
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                      {d.title}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      {d.subject} · {d.cards.length} cards
                    </p>
                  </div>
                  {flashcardDecks.length > 1 && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteFlashcardDeck(d.id);
                      }}
                      className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-8">
            {currentCard && activeDeck ? (
              <div className="rounded-2xl bg-white dark:bg-slate-900 p-6 border border-slate-200 dark:border-slate-800 space-y-5">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="font-bold text-slate-800 dark:text-white">
                    {activeDeck.title}
                  </span>
                  <span className="font-mono">
                    Card {cardIndex + 1} of {activeDeck.cards.length}
                  </span>
                </div>

                <div
                  onClick={() => setCardFlipped((f) => !f)}
                  className="flex min-h-[240px] flex-col items-center justify-center rounded-2xl bg-gradient-to-br from-[#0B1E3D] to-[#1D4ED8] p-8 text-center text-white shadow-lg cursor-pointer select-none transition-transform active:scale-[0.99]"
                >
                  <span className="mb-3 rounded-full bg-white/15 px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-sky-200">
                    {cardFlipped ? "Answer / Explanation" : "Prompt (Click Card to Flip)"}
                  </span>
                  <p className="max-w-xl text-base sm:text-lg font-bold leading-relaxed">
                    {cardFlipped ? currentCard.back : currentCard.front}
                  </p>
                  {!cardFlipped && currentCard.hint && (
                    <p className="mt-4 text-xs text-sky-200/85 italic">
                      Hint: {currentCard.hint}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-slate-500">
                    Rate recall to update mastery:
                  </span>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => handleRateCardMastery(1)}
                      className="rounded-xl bg-amber-500/15 px-3.5 py-2 text-xs font-bold text-amber-700 dark:text-amber-300 border border-amber-400/40 hover:bg-amber-500/25 cursor-pointer"
                    >
                      Still Learning
                    </button>
                    <button
                      onClick={() => handleRateCardMastery(2)}
                      className="rounded-xl bg-blue-500/15 px-3.5 py-2 text-xs font-bold text-blue-700 dark:text-sky-300 border border-blue-400/40 hover:bg-blue-500/25 cursor-pointer"
                    >
                      Good Recall
                    </button>
                    <button
                      onClick={() => handleRateCardMastery(3)}
                      className="rounded-xl bg-emerald-500/15 px-3.5 py-2 text-xs font-bold text-emerald-700 dark:text-emerald-300 border border-emerald-400/40 hover:bg-emerald-500/25 cursor-pointer"
                    >
                      Mastered ✓
                    </button>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}

      {/* 4. TOPIC SIMPLIFIER, CONCEPT EXPLAINER & AUTOMATIC STUDY NOTES */}
      {activeTab === "simplifier" && (
        <div className="space-y-5">
          <form
            onSubmit={handleRunSimplifier}
            className="flex flex-col sm:flex-row gap-2.5 rounded-2xl bg-white dark:bg-slate-900 p-4 border border-slate-200 dark:border-slate-800"
          >
            <input
              type="text"
              value={simplifyTopic}
              onChange={(e) => setSimplifyTopic(e.target.value)}
              placeholder="Enter any difficult concept (e.g., Quantum Tunneling, Recursion, Photosynthesis)..."
              className="flex-1 rounded-xl bg-slate-50 dark:bg-slate-800 px-4 py-2.5 text-xs sm:text-sm text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700"
            />
            <button
              type="submit"
              className="rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 px-5 py-2.5 text-xs font-bold text-white cursor-pointer"
            >
              Simplify &amp; Generate Study Notes
            </button>
          </form>

          {simplifyOutput && (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <div className="rounded-2xl bg-white dark:bg-slate-900 p-5 border border-slate-200 dark:border-slate-800 space-y-4">
                <h3 className="text-sm font-bold text-blue-700 dark:text-sky-400 uppercase tracking-wider">
                  Explain It Differently — 4 Cognitive Lenses
                </h3>
                {(
                  [
                    ["Plain Beginner Language", simplifyOutput.analogies.simple],
                    ["Intuitive Real-World Analogy", simplifyOutput.analogies.analogy],
                    ["Concrete Worked Example", simplifyOutput.analogies.example],
                    ["Formal Academic Terminology", simplifyOutput.analogies.academic],
                  ] as const
                ).map(([title, body]) => (
                  <div
                    key={title}
                    className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3.5 border border-slate-200/70 dark:border-slate-700"
                  >
                    <p className="text-xs font-bold text-slate-900 dark:text-white mb-1">
                      {title}
                    </p>
                    <FormattedContent content={body} />
                  </div>
                ))}
              </div>

              <div className="rounded-2xl bg-white dark:bg-slate-900 p-5 border border-slate-200 dark:border-slate-800 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Automatic Cornell Study Notes
                  </h3>
                  <button
                    onClick={() => {
                      onSaveToLibrary(
                        `Study Notes: ${simplifyTopic}`,
                        simplifyOutput.cornellNotes,
                        "Study Studio"
                      );
                      setNotesSavedToast(true);
                      setTimeout(() => setNotesSavedToast(false), 2200);
                    }}
                    className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700 cursor-pointer"
                  >
                    {notesSavedToast ? "Saved to Library ✓" : "Save Notes to Library"}
                  </button>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 p-4 border border-slate-200 dark:border-slate-700">
                  <FormattedContent content={simplifyOutput.cornellNotes} />
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 5. VOCABULARY BUILDER */}
      {activeTab === "vocab" && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 rounded-2xl bg-white dark:bg-slate-900 p-4 border border-slate-200 dark:border-slate-800">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setVocabCards(generateVocabularyList(vocabTopic, "Academic"));
                setRevealedVocab({});
              }}
              className="flex flex-1 gap-2"
            >
              <input
                type="text"
                value={vocabTopic}
                onChange={(e) => setVocabTopic(e.target.value)}
                placeholder="Subject or paste paragraph to extract key terminology..."
                className="flex-1 rounded-xl bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-xs text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700"
              />
              <button
                type="submit"
                className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white cursor-pointer"
              >
                Build Vocabulary
              </button>
            </form>

            <button
              onClick={() => {
                setHideVocabDefs((h) => !h);
                setRevealedVocab({});
              }}
              className="rounded-xl bg-slate-100 dark:bg-slate-800 px-3.5 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              {hideVocabDefs ? "Show All Definitions" : "Self-Test Mode (Hide Definitions)"}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {vocabCards.map((vc, i) => {
              const hidden = hideVocabDefs && !revealedVocab[i];
              return (
                <div
                  key={i}
                  onClick={() =>
                    hideVocabDefs &&
                    setRevealedVocab((prev) => ({ ...prev, [i]: !prev[i] }))
                  }
                  className="rounded-2xl bg-white dark:bg-slate-900 p-5 border border-slate-200 dark:border-slate-800 space-y-2 cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-base font-extrabold text-blue-700 dark:text-sky-300">
                      {vc.term}
                    </span>
                    <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                      {vc.partOfSpeech}
                    </span>
                  </div>
                  {hidden ? (
                    <p className="py-4 text-xs italic text-blue-600 dark:text-sky-400">
                      Click card to reveal definition &amp; academic usage...
                    </p>
                  ) : (
                    <>
                      <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                        {vc.definition}
                      </p>
                      <p className="text-[11px] italic text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800 pt-2">
                        Usage: &ldquo;{vc.academicUsage}&rdquo;
                      </p>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 6. STUDY PLANNER & SMART REVISION ASSISTANT */}
      {activeTab === "planner" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-slate-900 p-5 border border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Interactive Study Planner
            </h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newTaskTitle.trim()) return;
                onSaveStudyTask({
                  id: `task-${Date.now()}`,
                  title: newTaskTitle.trim(),
                  subject: newTaskSubject,
                  dueDate: new Date(Date.now() + 86400000)
                    .toISOString()
                    .split("T")[0],
                  priority: newTaskPriority,
                  durationMinutes: newTaskMinutes,
                  completed: false,
                  createdAt: new Date().toISOString(),
                });
                setNewTaskTitle("");
              }}
              className="grid grid-cols-1 sm:grid-cols-12 gap-2"
            >
              <input
                type="text"
                required
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder="Add study session task..."
                className="sm:col-span-5 rounded-xl bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700"
              />
              <input
                type="text"
                value={newTaskSubject}
                onChange={(e) => setNewTaskSubject(e.target.value)}
                placeholder="Subject"
                className="sm:col-span-3 rounded-xl bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700"
              />
              <select
                value={newTaskPriority}
                onChange={(e) =>
                  setNewTaskPriority(e.target.value as "high" | "medium" | "low")
                }
                className="sm:col-span-2 rounded-xl bg-slate-50 dark:bg-slate-800 px-2 py-2 text-xs text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700"
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
              <button
                type="submit"
                className="sm:col-span-2 inline-flex items-center justify-center gap-1 rounded-xl bg-blue-600 px-3 py-2 text-xs font-bold text-white cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </form>

            <div className="space-y-2">
              {studyTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3 border border-slate-200 dark:border-slate-700"
                >
                  <button
                    onClick={() =>
                      onSaveStudyTask({ ...task, completed: !task.completed })
                    }
                    className="flex items-center gap-2.5 text-left flex-1 cursor-pointer"
                  >
                    <CheckCircle2
                      className={`h-4 w-4 shrink-0 ${
                        task.completed ? "text-emerald-500" : "text-slate-300"
                      }`}
                    />
                    <div>
                      <p
                        className={`text-xs font-bold ${
                          task.completed
                            ? "line-through text-slate-400"
                            : "text-slate-900 dark:text-white"
                        }`}
                      >
                        {task.title}
                      </p>
                      <p className="text-[10px] text-slate-500">
                        {task.subject} · {task.durationMinutes}m · Due {task.dueDate}
                      </p>
                    </div>
                  </button>
                  <button
                    onClick={() => onDeleteStudyTask(task.id)}
                    className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-slate-900 p-5 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Smart Revision Assistant
              </h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Prioritized revision recommendations derived from your past quiz and exam mistakes:
            </p>
            {detectedGaps.length === 0 ? (
              <p className="text-xs text-emerald-600 font-medium">
                All tested subtopics are currently mastered!
              </p>
            ) : (
              <div className="space-y-2.5">
                {detectedGaps.map((gap) => (
                  <div
                    key={gap}
                    className="rounded-xl bg-amber-50/70 dark:bg-amber-950/30 p-3.5 border border-amber-200/70 dark:border-amber-800/50 space-y-2"
                  >
                    <p className="text-xs font-bold text-slate-900 dark:text-white">
                      {gap}
                    </p>
                    <div className="flex gap-2">
                      <button
                        onClick={() =>
                          onOpenTopicInChat(
                            `Help me revise "${gap}" with simple explanations and practice questions`
                          )
                        }
                        className="rounded-lg bg-blue-600 px-3 py-1 text-[11px] font-bold text-white cursor-pointer"
                      >
                        Coach Me in AI Chat
                      </button>
                      <button
                        onClick={() => {
                          setQuizTopic(gap);
                          setQuizQuestions(
                            generateQuizQuestions({
                              topicOrText: gap,
                              subject: "Revision",
                              difficulty: "Intermediate",
                            })
                          );
                          setQuizAnswers({});
                          setQuizSubmitted(false);
                          setActiveTab("quiz");
                        }}
                        className="rounded-lg bg-white dark:bg-slate-900 px-3 py-1 text-[11px] font-bold text-blue-700 dark:text-sky-300 border border-blue-200 dark:border-slate-700 cursor-pointer"
                      >
                        Drill Quiz
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 7. CONCEPT CONNECTION MAP (INTERACTIVE SVG GRAPH) */}
      {activeTab === "conceptmap" && (
        <div className="space-y-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const g = generateConceptMap(mapTopic);
              setConceptGraph(g);
              setSelectedNodeId(g.nodes[0]?.id ?? "");
            }}
            className="flex gap-2 rounded-2xl bg-white dark:bg-slate-900 p-4 border border-slate-200 dark:border-slate-800"
          >
            <input
              type="text"
              value={mapTopic}
              onChange={(e) => setMapTopic(e.target.value)}
              placeholder="Enter subject to map concept dependencies (e.g., Calculus, Machine Learning, Physics)..."
              className="flex-1 rounded-xl bg-slate-50 dark:bg-slate-800 px-4 py-2 text-xs sm:text-sm text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700"
            />
            <button
              type="submit"
              className="rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 px-5 py-2 text-xs font-bold text-white cursor-pointer"
            >
              Generate Concept Map
            </button>
          </form>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="lg:col-span-8 overflow-x-auto rounded-2xl bg-white dark:bg-slate-900 p-4 border border-slate-200 dark:border-slate-800">
              <svg
                viewBox="0 0 760 380"
                className="w-full min-w-[580px] h-auto rounded-xl bg-slate-50 dark:bg-slate-950"
              >
                {conceptGraph.edges.map((edge, idx) => {
                  const fromN = conceptGraph.nodes.find((n) => n.id === edge.from);
                  const toN = conceptGraph.nodes.find((n) => n.id === edge.to);
                  if (!fromN || !toN) return null;
                  const midX = (fromN.x + toN.x) / 2;
                  const midY = (fromN.y + toN.y) / 2;
                  return (
                    <g key={idx}>
                      <line
                        x1={fromN.x}
                        y1={fromN.y}
                        x2={toN.x}
                        y2={toN.y}
                        stroke="#3B82F6"
                        strokeWidth={2.2}
                        strokeDasharray="5 3"
                      />
                      <text
                        x={midX}
                        y={midY - 6}
                        textAnchor="middle"
                        className="fill-slate-500 text-[10px] font-semibold"
                      >
                        {edge.relation}
                      </text>
                    </g>
                  );
                })}

                {conceptGraph.nodes.map((node) => {
                  const selected = node.id === selectedNodeId;
                  const fill =
                    node.category === "foundation"
                      ? "#0284C7"
                      : node.category === "core"
                      ? "#2563EB"
                      : node.category === "application"
                      ? "#059669"
                      : "#4F46E5";
                  return (
                    <g
                      key={node.id}
                      onClick={() => setSelectedNodeId(node.id)}
                      className="cursor-pointer"
                    >
                      <rect
                        x={node.x - 82}
                        y={node.y - 26}
                        width={164}
                        height={52}
                        rx={12}
                        fill={fill}
                        stroke={selected ? "#FACC15" : "#FFFFFF"}
                        strokeWidth={selected ? 3.5 : 1.5}
                      />
                      <text
                        x={node.x}
                        y={node.y - 3}
                        textAnchor="middle"
                        fill="#FFFFFF"
                        fontSize="11"
                        fontWeight="bold"
                      >
                        {node.label.slice(0, 24)}
                      </text>
                      <text
                        x={node.x}
                        y={node.y + 14}
                        textAnchor="middle"
                        fill="#E0F2FE"
                        fontSize="10"
                      >
                        Mastery: {node.mastery}%
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            <div className="lg:col-span-4 rounded-2xl bg-white dark:bg-slate-900 p-5 border border-slate-200 dark:border-slate-800 space-y-4">
              {(() => {
                const sel =
                  conceptGraph.nodes.find((n) => n.id === selectedNodeId) ??
                  conceptGraph.nodes[0];
                if (!sel) return null;
                return (
                  <>
                    <span className="rounded-full bg-blue-50 dark:bg-blue-950 px-2.5 py-0.5 text-[10px] font-bold uppercase text-blue-700 dark:text-sky-300">
                      {sel.category} node
                    </span>
                    <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                      {sel.label}
                    </h3>
                    <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {sel.summary}
                    </p>
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs font-semibold">
                        <span>Estimated Mastery</span>
                        <span>{sel.mastery}%</span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className="h-full rounded-full bg-blue-600"
                          style={{ width: `${sel.mastery}%` }}
                        />
                      </div>
                    </div>
                    <button
                      onClick={() =>
                        onOpenTopicInChat(`Explain "${sel.label}" and how it connects to ${mapTopic}`)
                      }
                      className="w-full rounded-xl bg-blue-600 py-2.5 text-xs font-bold text-white hover:bg-blue-700 cursor-pointer"
                    >
                      Explore Node in AI Chat →
                    </button>
                  </>
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
