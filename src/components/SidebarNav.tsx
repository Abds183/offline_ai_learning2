"use client";

import React from "react";
import {
  BookOpen,
  BrainCircuit,
  Calculator,
  Compass,
  Cpu,
  Eye,
  FileText,
  History,
  Home,
  Info,
  Library,
  MessageSquarePlus,
  MessageSquareText,
  Settings,
  ShieldCheck,
  Sparkles,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import type { AppSettings, NavSection } from "@/lib/types";

interface SidebarNavProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  onNewChat: () => void;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  effectiveOnline: boolean;
  settings: AppSettings;
  ollamaConnected: boolean;
  counts: {
    documents: number;
    library: number;
    conversations: number;
    weakGaps: number;
  };
}

export function SidebarNav({
  activeSection,
  onSelectSection,
  onNewChat,
  isOpenMobile,
  onCloseMobile,
  effectiveOnline,
  settings,
  ollamaConnected,
  counts,
}: SidebarNavProps) {
  const navGroups: {
    heading: string;
    items: {
      id: NavSection;
      label: string;
      icon: React.ComponentType<{ className?: string }>;
      badge?: string | number;
    }[];
  }[] = [
    {
      heading: "Core Intelligence",
      items: [
        { id: "home", label: "Home", icon: Home },
        { id: "chat", label: "AI Chat", icon: MessageSquareText },
        { id: "vision", label: "Edge Vision", icon: Eye, badge: "VLM" },
        {
          id: "documents",
          label: "Document Intelligence",
          icon: FileText,
          badge: counts.documents > 0 ? counts.documents : undefined,
        },
      ],
    },
    {
      heading: "Academic Studio",
      items: [
        {
          id: "studio",
          label: "Study Studio",
          icon: BrainCircuit,
          badge: counts.weakGaps > 0 ? `${counts.weakGaps} Gap${counts.weakGaps > 1 ? "s" : ""}` : undefined,
        },
        { id: "math", label: "Mathematics Assistant", icon: Calculator },
        { id: "paths", label: "Learning Paths", icon: Compass },
      ],
    },
    {
      heading: "Knowledge & System",
      items: [
        {
          id: "library",
          label: "My Library",
          icon: Library,
          badge: counts.library > 0 ? counts.library : undefined,
        },
        {
          id: "history",
          label: "Chat History",
          icon: History,
          badge: counts.conversations > 0 ? counts.conversations : undefined,
        },
        { id: "settings", label: "Settings", icon: Settings },
        { id: "about", label: "About Edge Gallery", icon: Info },
      ],
    },
  ];

  const runtimeLabel =
    settings.preferredRuntime === "local-ollama"
      ? ollamaConnected
        ? `Ollama (${settings.selectedModelId})`
        : "Ollama Fallback → Edge Core"
      : settings.preferredRuntime === "local-webgpu"
      ? "Browser WebGPU Pack"
      : settings.preferredRuntime === "cloud-api" && !settings.privacyLocalOnly && effectiveOnline
      ? `Cloud API (${settings.cloudProvider.toUpperCase()})`
      : "Edge Pedagogical Core";

  const content = (
    <aside className="flex h-full w-72 flex-col bg-[#081529] text-slate-100 border-r border-slate-800/90 select-none">
      {/* Brand Header */}
      <div className="flex items-center justify-between px-5 pt-5 pb-4 border-b border-slate-800/80">
        <button
          onClick={() => {
            onSelectSection("home");
            onCloseMobile();
          }}
          className="flex items-center gap-3 text-left group"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 via-blue-600 to-sky-400 shadow-lg shadow-blue-600/30 ring-1 ring-white/20 transition-transform group-hover:scale-105">
            <Sparkles className="h-5 w-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-base font-extrabold tracking-tight text-white">
                Edge Gallery
              </span>
              <span className="rounded-full bg-blue-500/20 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-sky-300 border border-sky-400/25">
                v2.4
              </span>
            </div>
            <p className="text-[11px] font-medium text-sky-300/80">
              Intelligence Beyond Connectivity
            </p>
          </div>
        </button>
        <button
          onClick={onCloseMobile}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Primary Bright Blue Action CTA */}
      <div className="px-4 pt-4 pb-2">
        <button
          onClick={() => {
            onNewChat();
            onCloseMobile();
          }}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 via-blue-500 to-sky-500 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-600/30 transition-all hover:brightness-110 active:scale-[0.99] cursor-pointer"
        >
          <MessageSquarePlus className="h-4 w-4" />
          <span>New AI Learning Session</span>
        </button>
      </div>

      {/* Navigation Sections */}
      <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-5">
        {navGroups.map((group) => (
          <div key={group.heading}>
            <div className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400/80">
              {group.heading}
            </div>
            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      onSelectSection(item.id);
                      onCloseMobile();
                    }}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all cursor-pointer ${
                      active
                        ? "bg-gradient-to-r from-blue-600/90 to-sky-600/80 text-white shadow-sm shadow-blue-900/50 ring-1 ring-sky-400/30"
                        : "text-slate-300 hover:bg-slate-800/75 hover:text-white"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon
                        className={`h-4 w-4 ${
                          active ? "text-white" : "text-sky-400/85"
                        }`}
                      />
                      <span>{item.label}</span>
                    </span>
                    {item.badge !== undefined && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          active
                            ? "bg-white/20 text-white"
                            : "bg-slate-800 text-sky-300 border border-slate-700"
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom Offline AI Engine Telemetry & Developer Identity */}
      <div className="border-t border-slate-800/90 p-3.5 space-y-2.5 bg-[#061020]">
        <button
          onClick={() => {
            onSelectSection("settings");
            onCloseMobile();
          }}
          className="w-full rounded-xl bg-slate-900/90 p-3 text-left border border-slate-800 hover:border-blue-500/50 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between mb-1">
            <span className="flex items-center gap-1.5 text-[11px] font-semibold text-white">
              <Cpu className="h-3.5 w-3.5 text-sky-400" />
              <span>Offline AI Engine</span>
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                effectiveOnline
                  ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                  : "bg-amber-500/20 text-amber-300 border border-amber-500/30"
              }`}
            >
              {effectiveOnline ? (
                <>
                  <Wifi className="h-2.5 w-2.5" /> Online
                </>
              ) : (
                <>
                  <WifiOff className="h-2.5 w-2.5" /> Offline Mode
                </>
              )}
            </span>
          </div>
          <p className="truncate font-mono text-[11px] text-sky-300">{runtimeLabel}</p>
          <div className="mt-1.5 flex items-center gap-1.5 text-[10px] text-slate-400">
            <ShieldCheck className="h-3 w-3 text-emerald-400 shrink-0" />
            <span className="truncate">
              {settings.privacyLocalOnly
                ? "Privacy Lock: 100% Local Vault"
                : "Hybrid Cloud Permitted"}
            </span>
          </div>
        </button>

        <div className="flex items-center justify-between px-1 text-[11px] text-slate-400">
          <span className="flex items-center gap-1.5 truncate">
            <BookOpen className="h-3.5 w-3.5 text-blue-400 shrink-0" />
            <span className="truncate font-medium text-slate-300">Kamran Hussain</span>
          </span>
          <span className="font-mono text-[10px] text-sky-400/90">ID: 929-2025</span>
        </div>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop Permanent Sidebar */}
      <div className="hidden lg:block lg:shrink-0">{content}</div>

      {/* Mobile Drawer Overlay */}
      {isOpenMobile && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 flex h-full">{content}</div>
        </div>
      )}
    </>
  );
}
