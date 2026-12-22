"use client";

import React, { useState } from "react";
import {
  BookOpenCheck,
  BrainCircuit,
  Check,
  FilePlus,
  FileText,
  Layers,
  Lock,
  Send,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import {
  answerDocumentQuestion,
  generateFlashcards,
  processDocumentLocally,
} from "@/lib/ai-engine";
import { FormattedContent } from "./FormattedContent";
import type { FlashcardDeck, StudyDocument } from "@/lib/types";

interface DocumentsViewProps {
  documents: StudyDocument[];
  onAddDocument: (doc: StudyDocument) => void;
  onDeleteDocument: (id: string) => void;
  onGenerateQuizFromDoc: (doc: StudyDocument) => void;
  onCreateFlashcardDeck: (deck: FlashcardDeck) => void;
  onSaveToLibrary: (
    title: string,
    content: string,
    subject: string,
    category: "document" | "note"
  ) => void;
}

export function DocumentsView({
  documents,
  onAddDocument,
  onDeleteDocument,
  onGenerateQuizFromDoc,
  onCreateFlashcardDeck,
  onSaveToLibrary,
}: DocumentsViewProps) {
  const [selectedDocId, setSelectedDocId] = useState<string>(
    documents[0]?.id ?? ""
  );
  const [activeTab, setActiveTab] = useState<
    "summary" | "concepts" | "revision" | "qa"
  >("summary");
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Paste custom study notes modal
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteTitle, setPasteTitle] = useState("");
  const [pasteText, setPasteText] = useState("");

  // Q&A state per document
  const [question, setQuestion] = useState("");
  const [qaList, setQaList] = useState<
    { q: string; a: string; citations: string[] }[]
  >([]);
  const [deckCreatedBanner, setDeckCreatedBanner] = useState(false);

  const activeDoc =
    documents.find((d) => d.id === selectedDocId) ?? documents[0] ?? null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setIsUploading(true);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/documents/parse", {
        method: "POST",
        body: formData,
      });

      if (res.ok) {
        const data = await res.json();
        if (data.ok && data.document) {
          onAddDocument(data.document);
          setSelectedDocId(data.document.id);
          setQaList([]);
          setIsUploading(false);
          return;
        }
      }

      // Pure client-side offline fallback for TXT/MD/CSV when offline
      const rawText = await file.text();
      if (rawText.trim().length < 15) {
        throw new Error(
          "Could not extract readable text from this file. Please upload a text-based PDF, TXT, MD, or CSV document."
        );
      }
      const localDoc = processDocumentLocally({
        title: file.name.replace(/\.[^.]+$/, ""),
        fileName: file.name,
        fileType: file.name.split(".").pop() || "txt",
        fileSize: file.size,
        rawText,
      });
      onAddDocument(localDoc);
      setSelectedDocId(localDoc.id);
      setQaList([]);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : "Failed to parse uploaded document."
      );
    } finally {
      setIsUploading(false);
      e.target.value = "";
    }
  };

  const handlePasteCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (pasteText.trim().length < 25) return;
    const title = pasteTitle.trim() || "Pasted Lecture Study Notes";
    const doc = processDocumentLocally({
      title,
      fileName: `${title.replace(/\s+/g, "_")}.txt`,
      fileType: "txt",
      fileSize: pasteText.length,
      rawText: pasteText,
    });
    onAddDocument(doc);
    setSelectedDocId(doc.id);
    setPasteOpen(false);
    setPasteTitle("");
    setPasteText("");
    setQaList([]);
  };

  const handleAskDocQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim() || !activeDoc) return;
    const q = question.trim();
    const res = answerDocumentQuestion(q, activeDoc);
    setQaList((prev) => [
      ...prev,
      { q, a: res.answer, citations: res.citations },
    ]);
    setQuestion("");
  };

  const handleCreateDeck = () => {
    if (!activeDoc) return;
    const cards = generateFlashcards(activeDoc.rawText, activeDoc.subject);
    onCreateFlashcardDeck({
      id: `deck-doc-${Date.now()}`,
      title: `Doc Flashcards: ${activeDoc.title}`,
      subject: activeDoc.subject,
      cards,
      createdAt: new Date().toISOString(),
    });
    onSaveToLibrary(
      `Revision Notes: ${activeDoc.title}`,
      activeDoc.revisionNotes,
      activeDoc.subject,
      "document"
    );
    setDeckCreatedBanner(true);
    setTimeout(() => setDeckCreatedBanner(false), 2600);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60 mb-2">
            <Lock className="h-3.5 w-3.5" />
            <span>PRIVATE ON-DEVICE DOCUMENT INTELLIGENCE · ZERO EXTERNAL UPLOAD</span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Study From PDF, TXT &amp; Lecture Notes
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Extract summaries, highlight high-salience concepts, generate Cornell revision notes, and run cited Q&amp;A sessions locally.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:brightness-110 transition-all cursor-pointer">
            <Upload className="h-4 w-4" />
            <span>{isUploading ? "Parsing..." : "Upload PDF / TXT / MD"}</span>
            <input
              type="file"
              accept=".pdf,.txt,.md,.csv,.json"
              onChange={handleFileChange}
              disabled={isUploading}
              className="hidden"
            />
          </label>

          <button
            onClick={() => setPasteOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-white dark:bg-slate-900 px-4 py-2.5 text-xs font-bold text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 hover:border-blue-500 transition-colors cursor-pointer"
          >
            <FilePlus className="h-4 w-4 text-blue-600 dark:text-sky-400" />
            <span>Paste Notes</span>
          </button>
        </div>
      </div>

      {uploadError && (
        <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/40 p-4 text-xs font-medium text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
          {uploadError}
        </div>
      )}

      {/* Main Layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Document Shelf */}
        <div className="lg:col-span-4 space-y-3">
          <div className="rounded-2xl bg-white dark:bg-slate-900 p-4 border border-slate-200 dark:border-slate-800 space-y-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Indexed Local Documents ({documents.length})
            </h2>

            {documents.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">
                Upload a PDF, TXT, or Markdown file above to analyze it locally.
              </p>
            ) : (
              <div className="space-y-2">
                {documents.map((doc) => {
                  const active = activeDoc?.id === doc.id;
                  return (
                    <div
                      key={doc.id}
                      onClick={() => {
                        setSelectedDocId(doc.id);
                        setQaList([]);
                      }}
                      className={`group flex items-start justify-between gap-2 rounded-xl p-3 border transition-all cursor-pointer ${
                        active
                          ? "bg-blue-50/90 dark:bg-blue-950/60 border-blue-500"
                          : "bg-slate-50 dark:bg-slate-800/60 border-slate-200/70 dark:border-slate-700 hover:border-blue-400"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <FileText className="h-3.5 w-3.5 text-blue-600 dark:text-sky-400 shrink-0" />
                          <span className="truncate text-xs font-bold text-slate-900 dark:text-white">
                            {doc.title}
                          </span>
                        </div>
                        <p className="mt-1 text-[10px] text-slate-500 dark:text-slate-400">
                          {doc.subject} · .{doc.fileType.toUpperCase()} ·{" "}
                          {doc.keyConcepts.length} Key Concepts
                        </p>
                      </div>
                      {documents.length > 1 && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteDocument(doc.id);
                          }}
                          className="opacity-0 group-hover:opacity-100 rounded p-1 text-slate-400 hover:text-rose-600 transition-opacity cursor-pointer"
                          title="Remove document"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Study From Anything Actions */}
          {activeDoc && (
            <div className="rounded-2xl bg-gradient-to-br from-[#0A1B38] to-[#1D4ED8] p-4 text-white space-y-2.5 shadow-md">
              <div className="flex items-center gap-1.5 text-xs font-bold text-sky-200">
                <Sparkles className="h-4 w-4" />
                <span>Study From Anything</span>
              </div>
              <p className="text-xs text-blue-100/90 leading-relaxed">
                Transform <strong>{activeDoc.title}</strong> into active-recall quizzes and flashcards in one click:
              </p>
              <button
                onClick={() => onGenerateQuizFromDoc(activeDoc)}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-white px-3 py-2 text-xs font-bold text-blue-900 hover:bg-blue-50 transition-colors cursor-pointer"
              >
                <BrainCircuit className="h-4 w-4 text-blue-600" />
                <span>Generate MCQ Quiz in Study Studio</span>
              </button>
              <button
                onClick={handleCreateDeck}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-white/15 px-3 py-2 text-xs font-bold text-white ring-1 ring-white/25 hover:bg-white/25 transition-colors cursor-pointer"
              >
                {deckCreatedBanner ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-300" />
                    <span>Flashcard Deck + Library Note Saved!</span>
                  </>
                ) : (
                  <>
                    <Layers className="h-4 w-4 text-sky-300" />
                    <span>Create Flashcards &amp; Save Notes</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>

        {/* Right Document Intelligence Workspace */}
        <div className="lg:col-span-8">
          {!activeDoc ? (
            <div className="rounded-2xl bg-white dark:bg-slate-900 p-12 text-center border border-slate-200 dark:border-slate-800">
              <FileText className="mx-auto h-10 w-10 text-blue-500" />
              <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
                No Study Document Selected
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Upload a PDF or text file above to generate summaries, concepts, and Q&amp;A.
              </p>
            </div>
          ) : (
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
              {/* Document Sub-Navigation */}
              <div className="border-b border-slate-200 dark:border-slate-800 px-5 pt-4 pb-0 bg-slate-50/60 dark:bg-slate-900">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div>
                    <span className="rounded-md bg-blue-100 dark:bg-blue-950 px-2 py-0.5 text-[10px] font-bold text-blue-700 dark:text-sky-300">
                      {activeDoc.subject}
                    </span>
                    <h2 className="mt-1 text-lg font-extrabold text-slate-900 dark:text-white">
                      {activeDoc.title}
                    </h2>
                  </div>
                  <span className="font-mono text-[11px] text-slate-400">
                    {activeDoc.fileName} ({activeDoc.rawText.split(/\s+/).length} words)
                  </span>
                </div>

                <div className="flex gap-1 overflow-x-auto">
                  {(
                    [
                      ["summary", "Executive Summary"],
                      ["concepts", `Highlighted Concepts (${activeDoc.keyConcepts.length})`],
                      ["revision", "Revision Notes"],
                      ["qa", "Ask Document Q&A"],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      onClick={() => setActiveTab(id)}
                      className={`border-b-2 px-3.5 py-2.5 text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                        activeTab === id
                          ? "border-blue-600 text-blue-600 dark:border-sky-400 dark:text-sky-400"
                          : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-5 sm:p-6">
                {activeTab === "summary" && (
                  <div className="space-y-5">
                    <div className="rounded-2xl bg-blue-50/70 dark:bg-blue-950/40 p-4 border border-blue-200/70 dark:border-blue-800/60">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-sky-300 mb-2 flex items-center gap-1.5">
                        <BookOpenCheck className="h-4 w-4" />
                        <span>AI Extractive Document Summary</span>
                      </h3>
                      <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-100">
                        {activeDoc.summary}
                      </p>
                    </div>

                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                        Source Study Text Preview
                      </h4>
                      <div className="max-h-64 overflow-y-auto rounded-xl bg-slate-50 dark:bg-slate-800/60 p-4 text-xs leading-relaxed text-slate-600 dark:text-slate-300 border border-slate-200/70 dark:border-slate-700">
                        {activeDoc.rawText}
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === "concepts" && (
                  <div className="space-y-3">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Automatically extracted domain concepts ranked by TF-IDF salience across your uploaded document:
                    </p>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {activeDoc.keyConcepts.map((kc, idx) => (
                        <div
                          key={idx}
                          className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-4 border border-slate-200/80 dark:border-slate-700"
                        >
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="text-sm font-bold text-blue-700 dark:text-sky-300">
                              {kc.term}
                            </span>
                            <span className="font-mono text-[11px] font-semibold text-slate-500">
                              {kc.importance}% Salience
                            </span>
                          </div>
                          <div className="mb-2.5 h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-700">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-blue-600 to-sky-400"
                              style={{ width: `${kc.importance}%` }}
                            />
                          </div>
                          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                            {kc.definition}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeTab === "revision" && (
                  <div className="space-y-4">
                    <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/50 p-5 border border-slate-200 dark:border-slate-700">
                      <FormattedContent content={activeDoc.revisionNotes} />
                    </div>
                  </div>
                )}

                {activeTab === "qa" && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap gap-2">
                      {[
                        "Summarize the core mechanism in simple terms",
                        `How does ${activeDoc.keyConcepts[0]?.term ?? "the main process"} work?`,
                        "What are the most important takeaways for an exam?",
                      ].map((suggestion, i) => (
                        <button
                          key={i}
                          onClick={() => {
                            const res = answerDocumentQuestion(suggestion, activeDoc);
                            setQaList((prev) => [
                              ...prev,
                              { q: suggestion, a: res.answer, citations: res.citations },
                            ]);
                          }}
                          className="rounded-full bg-blue-50 dark:bg-blue-950/60 px-3 py-1 text-xs font-medium text-blue-700 dark:text-sky-300 border border-blue-200/70 dark:border-blue-800/60 hover:bg-blue-100 cursor-pointer"
                        >
                          {suggestion}
                        </button>
                      ))}
                    </div>

                    {qaList.length === 0 ? (
                      <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 p-6 text-center text-xs text-slate-500">
                        Ask any question below—Edge Gallery searches your local document passages and cites exact supporting sentences.
                      </div>
                    ) : (
                      <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                        {qaList.map((item, idx) => (
                          <div
                            key={idx}
                            className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-4 border border-slate-200 dark:border-slate-700 space-y-2"
                          >
                            <p className="text-xs font-bold text-blue-700 dark:text-sky-300">
                              Q: {item.q}
                            </p>
                            <FormattedContent content={item.a} />
                            {item.citations[0] && (
                              <div className="rounded-lg bg-white dark:bg-slate-900 p-2.5 text-[11px] italic text-slate-500 border-l-2 border-blue-500">
                                Cited Passage: &ldquo;{item.citations[0]}&rdquo;
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    <form onSubmit={handleAskDocQuestion} className="flex gap-2">
                      <input
                        type="text"
                        value={question}
                        onChange={(e) => setQuestion(e.target.value)}
                        placeholder={`Ask a question grounded in "${activeDoc.title}"...`}
                        className="flex-1 rounded-xl bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-xs text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 focus:border-blue-500 focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-700 transition-colors cursor-pointer"
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span>Ask Doc</span>
                      </button>
                    </form>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Paste Custom Study Notes Modal */}
      {pasteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs">
          <form
            onSubmit={handlePasteCreate}
            className="w-full max-w-xl rounded-2xl bg-white dark:bg-slate-900 p-6 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4"
          >
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              Paste Study Material or Lecture Notes
            </h3>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Document Title
              </label>
              <input
                type="text"
                required
                value={pasteTitle}
                onChange={(e) => setPasteTitle(e.target.value)}
                placeholder="e.g., Macroeconomics Supply & Demand Notes"
                className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-xs text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Study Text (Min 25 characters)
              </label>
              <textarea
                rows={7}
                required
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                placeholder="Paste textbook paragraphs, lecture notes, or article text here..."
                className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 p-3.5 text-xs text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPasteOpen(false)}
                className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 cursor-pointer"
              >
                Analyze Locally
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
