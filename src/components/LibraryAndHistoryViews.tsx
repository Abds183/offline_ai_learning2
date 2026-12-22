"use client";

import React, { useState } from "react";
import {
  Download,
  History,
  Library,
  MessageSquareText,
  Pin,
  Plus,
  Search,
  Star,
  Trash2,
} from "lucide-react";
import { FormattedContent } from "./FormattedContent";
import type { ChatMessage, Conversation, LibraryItem } from "@/lib/types";

interface MyLibraryViewProps {
  items: LibraryItem[];
  onSaveItem: (item: LibraryItem) => void;
  onDeleteItem: (id: string) => void;
}

export function MyLibraryView({
  items,
  onSaveItem,
  onDeleteItem,
}: MyLibraryViewProps) {
  const [filter, setFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string>(items[0]?.id ?? "");
  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newSubject, setNewSubject] = useState("General");
  const [newContent, setNewContent] = useState("");

  const filtered = items.filter((item) => {
    const matchesCat =
      filter === "all"
        ? true
        : filter === "starred"
        ? item.starred
        : item.category === filter;
    const matchesQuery =
      item.title.toLowerCase().includes(search.toLowerCase()) ||
      item.content.toLowerCase().includes(search.toLowerCase()) ||
      item.subject.toLowerCase().includes(search.toLowerCase());
    return matchesCat && matchesQuery;
  });

  const activeItem =
    filtered.find((i) => i.id === selectedId) ?? filtered[0] ?? null;

  const handleCreateNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newContent.trim()) return;
    const created: LibraryItem = {
      id: `lib-${Date.now()}`,
      title: newTitle.trim(),
      category: "note",
      subject: newSubject.trim() || "General",
      content: newContent.trim(),
      tags: [newSubject.trim() || "Study", "Custom-Note"],
      starred: true,
      createdAt: new Date().toISOString(),
    };
    onSaveItem(created);
    setSelectedId(created.id);
    setCreateOpen(false);
    setNewTitle("");
    setNewContent("");
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 dark:bg-blue-950/70 px-3 py-1 text-xs font-bold text-blue-700 dark:text-sky-300 border border-blue-200/70 dark:border-blue-800/60 mb-2">
            <Library className="h-3.5 w-3.5" />
            <span>PERSONAL KNOWLEDGE LIBRARY · OFFLINE ACCESSIBLE</span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Saved Notes, Document Summaries, Vision Captures &amp; Formulas
          </h1>
        </div>

        <button
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:brightness-110 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>New Study Note</span>
        </button>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 rounded-2xl bg-white dark:bg-slate-900 p-4 border border-slate-200 dark:border-slate-800">
        <div className="flex flex-wrap gap-1.5">
          {[
            ["all", "All Resources"],
            ["starred", "★ Starred"],
            ["note", "Study Notes"],
            ["document", "Documents"],
            ["vision", "Edge Vision"],
            ["formula", "Math & Formulas"],
          ].map(([id, label]) => (
            <button
              key={id}
              onClick={() => setFilter(id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                filter === id
                  ? "bg-blue-600 text-white"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search library..."
            className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-4 space-y-2.5">
          {filtered.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-slate-900 p-8 text-center text-xs text-slate-500 border border-slate-200 dark:border-slate-800">
              No resources match the selected filter.
            </div>
          ) : (
            filtered.map((item) => (
              <div
                key={item.id}
                onClick={() => setSelectedId(item.id)}
                className={`rounded-2xl p-4 border transition-all cursor-pointer ${
                  activeItem?.id === item.id
                    ? "bg-blue-50/90 dark:bg-blue-950/60 border-blue-500"
                    : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-blue-400"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="rounded bg-blue-100 dark:bg-blue-900/60 px-2 py-0.5 text-[10px] font-bold uppercase text-blue-700 dark:text-sky-300">
                      {item.category} · {item.subject}
                    </span>
                    <h3 className="mt-1.5 text-xs font-bold text-slate-900 dark:text-white">
                      {item.title}
                    </h3>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onSaveItem({ ...item, starred: !item.starred });
                    }}
                    className="p-1 cursor-pointer"
                  >
                    <Star
                      className={`h-4 w-4 ${
                        item.starred
                          ? "fill-amber-400 text-amber-400"
                          : "text-slate-300"
                      }`}
                    />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="lg:col-span-8">
          {activeItem ? (
            <div className="rounded-2xl bg-white dark:bg-slate-900 p-6 border border-slate-200 dark:border-slate-800 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                    {activeItem.title}
                  </h2>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {activeItem.tags.map((t, i) => (
                      <span
                        key={i}
                        className="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:text-slate-300"
                      >
                        #{t}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      const blob = new Blob([activeItem.content], {
                        type: "text/markdown;charset=utf-8",
                      });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement("a");
                      a.href = url;
                      a.download = `${activeItem.title.replace(/\W+/g, "_")}.md`;
                      a.click();
                      URL.revokeObjectURL(url);
                    }}
                    className="inline-flex items-center gap-1 rounded-xl bg-slate-100 dark:bg-slate-800 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" /> Export
                  </button>
                  <button
                    onClick={() => onDeleteItem(activeItem.id)}
                    className="inline-flex items-center gap-1 rounded-xl bg-rose-50 dark:bg-rose-950/50 px-3 py-1.5 text-xs font-bold text-rose-600 dark:text-rose-300 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </div>
              </div>

              <FormattedContent content={activeItem.content} />
            </div>
          ) : null}
        </div>
      </div>

      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleCreateNote}
            className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 p-6 border border-slate-200 dark:border-slate-800 space-y-4"
          >
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              Create Personal Library Note
            </h3>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Note title..."
              className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-xs text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700"
            />
            <input
              type="text"
              value={newSubject}
              onChange={(e) => setNewSubject(e.target.value)}
              placeholder="Subject (e.g., Physics, History)..."
              className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-xs text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700"
            />
            <textarea
              rows={6}
              required
              value={newContent}
              onChange={(e) => setNewContent(e.target.value)}
              placeholder="Write Markdown study notes..."
              className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 p-3.5 text-xs text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-500 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white cursor-pointer"
              >
                Save to Library
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

interface ChatHistoryViewProps {
  conversations: Conversation[];
  messages: ChatMessage[];
  onOpenConversation: (id: string) => void;
  onDeleteConversation: (id: string) => void;
  onTogglePin: (conv: Conversation) => void;
}

export function ChatHistoryView({
  conversations,
  messages,
  onOpenConversation,
  onDeleteConversation,
  onTogglePin,
}: ChatHistoryViewProps) {
  const [query, setQuery] = useState("");

  const filtered = conversations.filter((c) => {
    const convMsgs = messages.filter((m) => m.conversationId === c.id);
    return (
      c.title.toLowerCase().includes(query.toLowerCase()) ||
      c.subject.toLowerCase().includes(query.toLowerCase()) ||
      convMsgs.some((m) => m.content.toLowerCase().includes(query.toLowerCase()))
    );
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 dark:bg-blue-950/70 px-3 py-1 text-xs font-bold text-blue-700 dark:text-sky-300 border border-blue-200/70 dark:border-blue-800/60 mb-2">
            <History className="h-3.5 w-3.5" />
            <span>SEARCHABLE CONVERSATION ARCHIVE</span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Chat History &amp; Saved Learning Sessions
          </h1>
        </div>

        <div className="relative sm:w-80">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search titles or full message contents..."
            className="w-full rounded-xl bg-white dark:bg-slate-900 pl-9 pr-4 py-2 text-xs text-slate-900 dark:text-white border border-slate-200 dark:border-slate-800"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {filtered.map((conv) => {
          const convMsgs = messages.filter((m) => m.conversationId === conv.id);
          const preview =
            convMsgs[convMsgs.length - 1]?.content.slice(0, 160) ??
            "Empty conversation";
          return (
            <div
              key={conv.id}
              className="flex flex-col justify-between rounded-2xl bg-white dark:bg-slate-900 p-5 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-md bg-blue-50 dark:bg-blue-950 px-2.5 py-0.5 text-[10px] font-bold text-blue-700 dark:text-sky-300">
                    {conv.style} · {convMsgs.length} messages
                  </span>
                  <button
                    onClick={() => onTogglePin(conv)}
                    className={`p-1 rounded cursor-pointer ${
                      conv.pinned ? "text-blue-600" : "text-slate-300 hover:text-blue-500"
                    }`}
                  >
                    <Pin className="h-4 w-4" />
                  </button>
                </div>
                <h3 className="mt-2 text-base font-bold text-slate-900 dark:text-white">
                  {conv.title}
                </h3>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                  {preview}
                </p>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  onClick={() => onOpenConversation(conv.id)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-blue-700 cursor-pointer"
                >
                  <MessageSquareText className="h-3.5 w-3.5" />
                  <span>Resume Chat</span>
                </button>
                {conversations.length > 1 && (
                  <button
                    onClick={() => onDeleteConversation(conv.id)}
                    className="rounded-xl p-1.5 text-slate-400 hover:bg-rose-50 dark:hover:bg-rose-950 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
