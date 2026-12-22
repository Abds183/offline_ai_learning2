"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  BookmarkPlus,
  Check,
  Copy,
  Download,
  HelpCircle,
  Layers,
  MessageSquarePlus,
  Pin,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Trash2,
} from "lucide-react";
import { FormattedContent } from "./FormattedContent";
import type {
  ChatMessage,
  Conversation,
  ExplainDifferentlyPayload,
  ResponseStyle,
} from "@/lib/types";

interface ChatViewProps {
  conversations: Conversation[];
  activeConversationId: string;
  messages: ChatMessage[];
  currentStyle: ResponseStyle;
  socraticMode: boolean;
  isGenerating: boolean;
  onSelectConversation: (id: string) => void;
  onNewConversation: () => void;
  onDeleteConversation: (id: string) => void;
  onTogglePinConversation: (conv: Conversation) => void;
  onChangeStyle: (style: ResponseStyle) => void;
  onToggleSocratic: () => void;
  onSendMessage: (text: string) => void;
  onRegenerateLast: () => void;
  onSaveToLibrary: (title: string, content: string, subject: string) => void;
}

const STYLES: ResponseStyle[] = ["Beginner", "Intermediate", "Advanced", "Academic"];

const STARTER_PROMPTS = [
  {
    title: "Photosynthesis & Bioenergetics",
    prompt: "Explain how Photosynthesis converts sunlight into ATP and glucose",
    tag: "Biology",
  },
  {
    title: "Solve Calculus Step-by-Step",
    prompt: "Differentiate 3*x^4 - 5*x^2 + sin(2*x)",
    tag: "Mathematics",
  },
  {
    title: "Offline Neural Quantization",
    prompt: "How do quantized 4-bit neural networks run offline on student laptops?",
    tag: "AI & CS",
  },
  {
    title: "Newton's Laws & Collisions",
    prompt: "Explain Newton's Three Laws of Motion and momentum conservation",
    tag: "Physics",
  },
];

export function ChatView({
  conversations,
  activeConversationId,
  messages,
  currentStyle,
  socraticMode,
  isGenerating,
  onSelectConversation,
  onNewConversation,
  onDeleteConversation,
  onTogglePinConversation,
  onChangeStyle,
  onToggleSocratic,
  onSendMessage,
  onRegenerateLast,
  onSaveToLibrary,
}: ChatViewProps) {
  const [input, setInput] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [lensByMsg, setLensByMsg] = useState<
    Record<string, keyof ExplainDifferentlyPayload | null>
  >({});

  const bottomRef = useRef<HTMLDivElement | null>(null);

  const activeMessages = messages.filter(
    (m) => m.conversationId === activeConversationId
  );
  const activeConversation = conversations.find(
    (c) => c.id === activeConversationId
  );

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeMessages.length, isGenerating]);

  const filteredConversations = conversations
    .filter((c) => c.title.toLowerCase().includes(searchTerm.toLowerCase()))
    .sort((a, b) => Number(b.pinned) - Number(a.pinned));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isGenerating) return;
    const text = input.trim();
    setInput("");
    onSendMessage(text);
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleExportMarkdown = () => {
    if (!activeConversation) return;
    const md = [
      `# ${activeConversation.title}`,
      `**Exported from Edge Gallery – Intelligence Beyond Connectivity**`,
      `**Response Level:** ${currentStyle} | **Date:** ${new Date().toLocaleString()}`,
      `---`,
      ...activeMessages.map(
        (m) =>
          `### ${m.role === "user" ? "Student" : `Edge Gallery (${m.runtimeSource ?? "local"})`}\n\n${m.content}\n`
      ),
    ].join("\n\n");

    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${activeConversation.title
      .replace(/[^a-z0-9]+/gi, "_")
      .slice(0, 40)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const runtimeBadgeLabel = (src?: string) => {
    switch (src) {
      case "local-ollama":
        return "Local Ollama LLM (Offline)";
      case "local-webgpu":
        return "Local WebGPU Runtime (Offline)";
      case "cloud-api":
        return "Optional Cloud AI (Online)";
      default:
        return "Edge Pedagogical Engine (100% Local)";
    }
  };

  return (
    <div className="flex h-[calc(100vh-4rem)] overflow-hidden">
      {/* Left Conversation Organizer Panel (Desktop/Tablet) */}
      <div className="hidden md:flex w-72 shrink-0 flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90">
        <div className="p-3.5 space-y-2.5 border-b border-slate-100 dark:border-slate-800">
          <button
            onClick={onNewConversation}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:brightness-110 transition-all cursor-pointer"
          >
            <MessageSquarePlus className="h-4 w-4" />
            <span>New Conversation</span>
          </button>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search conversations..."
              className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 pl-8 pr-3 py-1.5 text-xs text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2.5 space-y-1">
          {filteredConversations.length === 0 ? (
            <p className="px-3 py-6 text-center text-xs text-slate-400">
              No matching conversations found.
            </p>
          ) : (
            filteredConversations.map((conv) => {
              const active = conv.id === activeConversationId;
              return (
                <div
                  key={conv.id}
                  onClick={() => onSelectConversation(conv.id)}
                  className={`group flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left transition-colors cursor-pointer ${
                    active
                      ? "bg-blue-50 dark:bg-blue-950/60 text-blue-900 dark:text-sky-200 border border-blue-200/80 dark:border-blue-800/70"
                      : "hover:bg-slate-100/80 dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-300"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      {conv.pinned && (
                        <Pin className="h-3 w-3 text-blue-600 dark:text-sky-400 shrink-0" />
                      )}
                      <p className="truncate text-xs font-semibold">{conv.title}</p>
                    </div>
                    <p className="mt-0.5 text-[10px] text-slate-400">
                      {conv.style} · {conv.subject}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onTogglePinConversation(conv);
                      }}
                      title="Pin conversation"
                      className="rounded p-1 text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 hover:text-blue-600 cursor-pointer"
                    >
                      <Pin className="h-3 w-3" />
                    </button>
                    {conversations.length > 1 && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteConversation(conv.id);
                        }}
                        title="Delete conversation"
                        className="rounded p-1 text-slate-400 hover:bg-rose-100 dark:hover:bg-rose-950 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Main Central Conversation Area */}
      <div className="flex flex-1 flex-col bg-[#F8FAFC] dark:bg-[#070E1C] min-w-0">
        {/* Top Controls Bar: Academic Level + Socratic Mode + Export */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 px-4 py-2.5 backdrop-blur-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1">
              Style:
            </span>
            {STYLES.map((st) => (
              <button
                key={st}
                onClick={() => onChangeStyle(st)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer ${
                  currentStyle === st
                    ? "bg-blue-600 text-white shadow-xs"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onToggleSocratic}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold border transition-all cursor-pointer ${
                socraticMode
                  ? "bg-indigo-600 text-white border-indigo-500 shadow-xs"
                  : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-blue-400"
              }`}
              title="Interactive Learning Mode asks guiding questions instead of immediately revealing answers"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              <span>Interactive Socratic: {socraticMode ? "ON" : "OFF"}</span>
            </button>

            {activeMessages.length > 0 && (
              <button
                onClick={handleExportMarkdown}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                title="Export conversation as Markdown"
              >
                <Download className="h-3.5 w-3.5 text-blue-600 dark:text-sky-400" />
                <span className="hidden sm:inline">Export .MD</span>
              </button>
            )}
          </div>
        </div>

        {/* Conversation Stream */}
        <div className="flex-1 overflow-y-auto px-4 py-6">
          <div className="mx-auto max-w-3xl space-y-6">
            {activeMessages.length === 0 ? (
              <div className="py-10 text-center space-y-6">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-sky-500 text-white shadow-lg shadow-blue-600/25">
                  <Sparkles className="h-7 w-7" />
                </div>
                <div className="space-y-2">
                  <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                    What would you like to understand today?
                  </h2>
                  <p className="mx-auto max-w-lg text-sm text-slate-500 dark:text-slate-400">
                    Choose a response depth ({currentStyle}), toggle{" "}
                    <strong>Interactive Socratic Mode</strong> to learn via guided questions, or pick a topic below.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-left">
                  {STARTER_PROMPTS.map((item) => (
                    <button
                      key={item.title}
                      onClick={() => onSendMessage(item.prompt)}
                      className="rounded-2xl bg-white dark:bg-slate-900 p-4 border border-slate-200 dark:border-slate-800 hover:border-blue-500 dark:hover:border-sky-500 shadow-xs transition-all hover:-translate-y-0.5 cursor-pointer"
                    >
                      <span className="inline-block rounded-md bg-blue-50 dark:bg-blue-950/70 px-2 py-0.5 text-[10px] font-bold text-blue-600 dark:text-sky-300 mb-1.5">
                        {item.tag}
                      </span>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        {item.title}
                      </p>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                        {item.prompt}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              activeMessages.map((msg, idx) => {
                const isUser = msg.role === "user";
                const activeLens = lensByMsg[msg.id] ?? null;
                const analogies = msg.metadata?.analogies;
                const followUps = msg.metadata?.followUps ?? [];
                const isLastAssistant =
                  !isUser && idx === activeMessages.length - 1;

                return (
                  <div
                    key={msg.id}
                    className={`flex ${isUser ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-full ${
                        isUser
                          ? "sm:max-w-[80%] rounded-2xl rounded-br-sm bg-gradient-to-r from-blue-600 to-sky-600 px-4 py-3 text-white shadow-sm"
                          : "w-full rounded-2xl bg-white dark:bg-slate-900 p-5 border border-slate-200/85 dark:border-slate-800 shadow-xs"
                      }`}
                    >
                      {isUser ? (
                        <p className="text-sm leading-relaxed whitespace-pre-wrap">
                          {msg.content}
                        </p>
                      ) : (
                        <div className="space-y-4">
                          {/* Provenance Header */}
                          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                            <div className="flex items-center gap-2">
                              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-blue-600 text-[11px] font-bold text-white">
                                EG
                              </span>
                              <span className="text-xs font-bold text-slate-900 dark:text-white">
                                Edge Gallery Tutor
                              </span>
                              {msg.style && (
                                <span className="rounded-md bg-blue-50 dark:bg-blue-950 px-2 py-0.5 text-[10px] font-semibold text-blue-700 dark:text-sky-300">
                                  {msg.style}
                                </span>
                              )}
                            </div>
                            <span className="font-mono text-[10px] font-medium text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 rounded-full border border-emerald-200/70 dark:border-emerald-800/50">
                              {runtimeBadgeLabel(msg.runtimeSource)}
                            </span>
                          </div>

                          {/* Formatted Explanation Body */}
                          <FormattedContent content={msg.content} />

                          {/* "Explain It Differently" 4-Lens Interactive Expander */}
                          {analogies && (
                            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3 border border-slate-200/70 dark:border-slate-700/70 space-y-2.5">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-200">
                                  <Layers className="h-3.5 w-3.5 text-blue-600 dark:text-sky-400" />
                                  <span>Explain It Differently:</span>
                                </span>
                                <div className="flex flex-wrap gap-1.5">
                                  {(
                                    [
                                      ["simple", "Simple Language"],
                                      ["analogy", "Analogy"],
                                      ["example", "Concrete Example"],
                                      ["academic", "Advanced Terminology"],
                                    ] as const
                                  ).map(([key, label]) => (
                                    <button
                                      key={key}
                                      onClick={() =>
                                        setLensByMsg((prev) => ({
                                          ...prev,
                                          [msg.id]: prev[msg.id] === key ? null : key,
                                        }))
                                      }
                                      className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                                        activeLens === key
                                          ? "bg-blue-600 text-white"
                                          : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-blue-400"
                                      }`}
                                    >
                                      {label}
                                    </button>
                                  ))}
                                </div>
                              </div>

                              {activeLens && (
                                <div className="rounded-lg bg-white dark:bg-slate-900 p-3 border border-blue-200/70 dark:border-blue-800/60">
                                  <FormattedContent content={analogies[activeLens]} />
                                </div>
                              )}
                            </div>
                          )}

                          {/* Action Toolbar: Copy, Regenerate, Save to Library */}
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => handleCopy(msg.id, msg.content)}
                                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-white transition-colors cursor-pointer"
                              >
                                {copiedId === msg.id ? (
                                  <>
                                    <Check className="h-3.5 w-3.5 text-emerald-500" />
                                    <span className="text-emerald-600">Copied</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="h-3.5 w-3.5" />
                                    <span>Copy</span>
                                  </>
                                )}
                              </button>

                              {isLastAssistant && (
                                <button
                                  onClick={onRegenerateLast}
                                  disabled={isGenerating}
                                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-blue-600 transition-colors cursor-pointer"
                                >
                                  <RefreshCw className="h-3.5 w-3.5" />
                                  <span>Regenerate ({currentStyle})</span>
                                </button>
                              )}

                              <button
                                onClick={() => {
                                  onSaveToLibrary(
                                    activeConversation?.title || "Saved AI Tutor Note",
                                    msg.content,
                                    activeConversation?.subject || "General"
                                  );
                                  setSavedId(msg.id);
                                  setTimeout(() => setSavedId(null), 2000);
                                }}
                                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-blue-600 transition-colors cursor-pointer"
                              >
                                {savedId === msg.id ? (
                                  <>
                                    <Check className="h-3.5 w-3.5 text-emerald-500" />
                                    <span className="text-emerald-600">Saved to Library</span>
                                  </>
                                ) : (
                                  <>
                                    <BookmarkPlus className="h-3.5 w-3.5" />
                                    <span>Save to Library</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </div>

                          {/* Context-Aware Follow-Up Suggestions */}
                          {isLastAssistant && followUps.length > 0 && (
                            <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                              <p className="mb-1.5 text-[11px] font-semibold text-slate-400">
                                Suggested Follow-Up Questions:
                              </p>
                              <div className="flex flex-wrap gap-2">
                                {followUps.map((f, fIdx) => (
                                  <button
                                    key={fIdx}
                                    onClick={() => onSendMessage(f)}
                                    className="rounded-full bg-blue-50/80 dark:bg-blue-950/50 px-3 py-1 text-xs font-medium text-blue-700 dark:text-sky-300 border border-blue-200/70 dark:border-blue-800/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-colors cursor-pointer"
                                  >
                                    {f}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}

            {isGenerating && (
              <div className="rounded-2xl bg-white dark:bg-slate-900 p-4 border border-slate-200 dark:border-slate-800 flex items-center gap-3">
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Edge Gallery is synthesizing a {currentStyle.toLowerCase()} response...
                </span>
              </div>
            )}
            <div ref={bottomRef} />
          </div>
        </div>

        {/* Bottom Composer */}
        <div className="border-t border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 sm:p-4">
          <form onSubmit={handleSubmit} className="mx-auto max-w-3xl">
            <div className="flex items-end gap-2 rounded-2xl bg-slate-50 dark:bg-slate-800/90 p-2 border border-slate-200 dark:border-slate-700 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20">
              <textarea
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    if (input.trim() && !isGenerating) {
                      const text = input.trim();
                      setInput("");
                      onSendMessage(text);
                    }
                  }
                }}
                placeholder={
                  socraticMode
                    ? "Ask any concept or reply to the guiding Socratic question..."
                    : `Ask anything in ${currentStyle} mode (concepts, equations, study questions)...`
                }
                className="max-h-36 min-h-[40px] flex-1 resize-none bg-transparent px-3 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!input.trim() || isGenerating}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 text-white shadow-sm disabled:opacity-40 hover:brightness-110 transition-all cursor-pointer"
                aria-label="Send message"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1.5 text-center text-[11px] text-slate-400">
              Conversations are stored locally in IndexedDB &amp; PostgreSQL · Switch response depth anytime above.
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
