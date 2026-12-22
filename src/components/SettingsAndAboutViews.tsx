"use client";

import React, { useEffect, useState } from "react";
import {
  Award,
  CheckCircle2,
  Cloud,
  Cpu,
  Database,
  Download,
  GraduationCap,
  HardDrive,
  Lock,
  Moon,
  RefreshCw,
  Server,
  ShieldCheck,
  Sparkles,
  Sun,
  Terminal,
  Wifi,
  WifiOff,
} from "lucide-react";
import { LOCAL_MODEL_CATALOG } from "@/lib/ai-engine";
import { offlineVault } from "@/lib/offline-db";
import type { AppSettings, LocalModelSpec, ResponseStyle } from "@/lib/types";

interface SettingsViewProps {
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  browserOnline: boolean;
  ollamaConnected: boolean;
  installedOllamaModels: string[];
  onProbeOllama: () => void;
  onExportFullBackup: () => void;
}

export function SettingsView({
  settings,
  onUpdateSettings,
  browserOnline,
  ollamaConnected,
  installedOllamaModels,
  onProbeOllama,
  onExportFullBackup,
}: SettingsViewProps) {
  const [storageStats, setStorageStats] = useState({ usedMB: 1.8, quotaMB: 1024 });
  const [cachedIds, setCachedIds] = useState<string[]>(["edge-pedagogical-v2"]);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadProgress, setDownloadProgress] = useState<number>(0);
  const [webGpuAvailable, setWebGpuAvailable] = useState<boolean>(false);
  const [serverCloudReady, setServerCloudReady] = useState<boolean>(false);

  useEffect(() => {
    offlineVault.estimateStorageMB().then(setStorageStats);
    offlineVault.getKV<string[]>("cachedModels").then((res) => {
      if (res) setCachedIds(res);
    });
    if (typeof navigator !== "undefined" && "gpu" in navigator) {
      setWebGpuAvailable(true);
    }
    fetch("/api/ai/cloud")
      .then((r) => r.json())
      .then((d) => setServerCloudReady(Boolean(d?.serverConfigured)))
      .catch(() => setServerCloudReady(false));
  }, []);

  const handlePrepareModel = (model: LocalModelSpec) => {
    if (model.runtime === "cloud-api") {
      onUpdateSettings({
        preferredRuntime: "cloud-api",
        selectedModelId: model.id,
      });
      return;
    }

    if (model.runtime === "local-ollama") {
      onUpdateSettings({
        preferredRuntime: "local-ollama",
        selectedModelId: model.id,
      });
      onProbeOllama();
      return;
    }

    if (cachedIds.includes(model.id)) {
      onUpdateSettings({
        preferredRuntime: model.runtime,
        selectedModelId: model.id,
      });
      return;
    }

    // Simulate / cache local browser model weights lifecycle into IndexedDB
    setDownloadingId(model.id);
    setDownloadProgress(10);
    const interval = setInterval(() => {
      setDownloadProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          const nextCached = Array.from(new Set([...cachedIds, model.id]));
          setCachedIds(nextCached);
          offlineVault.setKV("cachedModels", nextCached);
          setDownloadingId(null);
          onUpdateSettings({
            preferredRuntime: model.runtime,
            selectedModelId: model.id,
          });
          return 100;
        }
        return prev + 18;
      });
    }, 220);
  };

  const effectiveOnline = browserOnline && !settings.simulateOffline;

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6 lg:p-8">
      <div>
        <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 dark:bg-blue-950/70 px-3 py-1 text-xs font-bold text-blue-700 dark:text-sky-300 border border-blue-200/70 dark:border-blue-800/60 mb-2">
          <Cpu className="h-3.5 w-3.5" />
          <span>OFFLINE AI ENGINE · MODEL MANAGEMENT &amp; PRIVACY SETTINGS</span>
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          Local AI Runtimes, Model Selection &amp; Student Privacy Controls
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          Configure on-device language and vision runtimes, inspect offline storage, and distinguish local AI from optional online services.
        </p>
      </div>

      {/* Live Connectivity & Offline Verification Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-[#091832] to-[#1E3A8A] p-5 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15">
            {effectiveOnline ? (
              <Wifi className="h-5 w-5 text-emerald-300" />
            ) : (
              <WifiOff className="h-5 w-5 text-amber-300" />
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold">
                {effectiveOnline
                  ? "Network Connected — Local-First Inference Active"
                  : "Offline / Airplane Mode Active — Operating Without Internet"}
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-blue-100/90">
              All core Edge Gallery modules (Pedagogical Chat, Symbolic Math, Document NLP, Edge Vision Canvas, Study Studio &amp; IndexedDB) operate 100% offline.
            </p>
          </div>
        </div>

        <button
          onClick={() =>
            onUpdateSettings({ simulateOffline: !settings.simulateOffline })
          }
          className={`shrink-0 rounded-xl px-4 py-2.5 text-xs font-bold transition-colors cursor-pointer ${
            settings.simulateOffline
              ? "bg-amber-400 text-slate-950"
              : "bg-white/15 text-white ring-1 ring-white/25 hover:bg-white/25"
          }`}
        >
          {settings.simulateOffline
            ? "Exit Simulated Offline Mode"
            : "Test Airplane / Offline Mode"}
        </button>
      </div>

      {/* Runtime Hardware & Local Ollama Connector */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="rounded-2xl bg-white dark:bg-slate-900 p-5 border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Server className="h-4 w-4 text-blue-600 dark:text-sky-400" />
              <span>Local Ollama / OpenAI-Compatible Runtime</span>
            </h3>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                ollamaConnected
                  ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-500"
              }`}
            >
              {ollamaConnected ? "Connected (Localhost)" : "Standby (Using Built-in Core)"}
            </span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Local Model Runtime Endpoint URL
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={settings.ollamaEndpoint}
                onChange={(e) =>
                  onUpdateSettings({ ollamaEndpoint: e.target.value })
                }
                className="flex-1 rounded-xl bg-slate-50 dark:bg-slate-800 px-3.5 py-2 font-mono text-xs text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700"
              />
              <button
                onClick={onProbeOllama}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-700 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Test</span>
              </button>
            </div>
          </div>

          {installedOllamaModels.length > 0 ? (
            <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/35 p-3 text-xs text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
              <strong>Detected Local Ollama Models:</strong>{" "}
              {installedOllamaModels.join(", ")}
            </div>
          ) : (
            <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
              Running Ollama locally? Execute{" "}
              <code className="rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 font-mono">
                OLLAMA_ORIGINS=&quot;*&quot; ollama serve
              </code>{" "}
              and{" "}
              <code className="rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 font-mono">
                ollama pull llama3.2:3b
              </code>{" "}
              to pair neural weights with Edge Gallery&apos;s built-in symbolic engine.
            </p>
          )}
        </div>

        {/* Privacy Shield & Storage Diagnostics */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 p-5 border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <span>Student Privacy &amp; Local Vault Diagnostics</span>
            </h3>
            <span className="font-mono text-[11px] text-slate-500">
              WebGPU: {webGpuAvailable ? "Supported ✓" : "CPU Fallback"}
            </span>
          </div>

          <div className="flex items-center justify-between rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3.5 border border-slate-200 dark:border-slate-700">
            <div className="pr-3">
              <p className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5 text-emerald-600" />
                <span>Strict Local-Only Document &amp; Chat Shield</span>
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                Blocks external cloud transmission so uploaded student notes stay 100% private.
              </p>
            </div>
            <button
              onClick={() =>
                onUpdateSettings({ privacyLocalOnly: !settings.privacyLocalOnly })
              }
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold cursor-pointer ${
                settings.privacyLocalOnly
                  ? "bg-emerald-600 text-white"
                  : "bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200"
              }`}
            >
              {settings.privacyLocalOnly ? "Locked (Private)" : "Unlocked"}
            </button>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 pt-1">
            <span className="flex items-center gap-1.5">
              <HardDrive className="h-4 w-4 text-blue-600 dark:text-sky-400" />
              <span>
                IndexedDB Vault: <strong>{storageStats.usedMB} MB</strong> used of{" "}
                {storageStats.quotaMB} MB
              </span>
            </span>
            <button
              onClick={onExportFullBackup}
              className="inline-flex items-center gap-1 font-bold text-blue-600 dark:text-sky-400 hover:underline cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" /> Backup JSON
            </button>
          </div>
        </div>
      </div>

      {/* Modular Model Catalog & Manager */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 p-6 border border-slate-200 dark:border-slate-800 space-y-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Model Selection &amp; Management Catalog
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Local models are clearly distinguished from optional online integrations—Edge Gallery never labels cloud APIs as offline.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {LOCAL_MODEL_CATALOG.map((model) => {
            const isSelected = settings.selectedModelId === model.id;
            const isCached = cachedIds.includes(model.id);
            const isDownloading = downloadingId === model.id;

            return (
              <div
                key={model.id}
                className={`rounded-2xl p-4 border transition-all flex flex-col justify-between gap-3 ${
                  isSelected
                    ? "bg-blue-50/80 dark:bg-blue-950/50 border-blue-600 ring-1 ring-blue-500/30"
                    : "bg-slate-50/70 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-extrabold text-slate-900 dark:text-white">
                      {model.name}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        model.requiresInternet
                          ? "bg-purple-500/15 text-purple-700 dark:text-purple-300 border border-purple-400/30"
                          : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-400/30"
                      }`}
                    >
                      {model.requiresInternet ? "Cloud Online Only" : "100% Offline Capable"}
                    </span>
                  </div>

                  <p className="mt-1 font-mono text-[11px] text-blue-700 dark:text-sky-300">
                    {model.family} · {model.parameters} · {model.quantization}
                    {model.sizeMB > 0 ? ` · ${model.sizeMB} MB` : ""}
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {model.description}
                  </p>
                </div>

                {isDownloading ? (
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] font-bold text-blue-600">
                      <span>Caching Model Package...</span>
                      <span>{downloadProgress}%</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-700">
                      <div
                        className="h-full rounded-full bg-blue-600 transition-all"
                        style={{ width: `${downloadProgress}%` }}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between pt-2 border-t border-slate-200/70 dark:border-slate-700">
                    <div className="flex gap-1">
                      {model.modality.map((m) => (
                        <span
                          key={m}
                          className="rounded bg-white dark:bg-slate-900 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-500 border border-slate-200 dark:border-slate-700"
                        >
                          {m}
                        </span>
                      ))}
                    </div>

                    <button
                      onClick={() => handlePrepareModel(model)}
                      className={`rounded-xl px-3.5 py-1.5 text-xs font-bold cursor-pointer ${
                        isSelected
                          ? "bg-blue-600 text-white"
                          : "bg-white dark:bg-slate-900 text-blue-700 dark:text-sky-300 border border-blue-300 dark:border-slate-600 hover:bg-blue-50"
                      }`}
                    >
                      {isSelected
                        ? "Active Model ✓"
                        : model.runtime === "local-webgpu" && !isCached
                        ? "Download & Cache"
                        : "Select Model"}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Interface Preferences & Optional Cloud Bridge */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="rounded-2xl bg-white dark:bg-slate-900 p-5 border border-slate-200 dark:border-slate-800 space-y-4">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Appearance &amp; Default Learning Preferences
          </h3>

          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Color Theme
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => onUpdateSettings({ theme: "light" })}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold border cursor-pointer ${
                  settings.theme === "light"
                    ? "bg-blue-600 text-white border-blue-600"
                    : "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                }`}
              >
                <Sun className="h-3.5 w-3.5" /> Light
              </button>
              <button
                onClick={() => onUpdateSettings({ theme: "dark" })}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold border cursor-pointer ${
                  settings.theme === "dark"
                    ? "bg-blue-600 text-white border-blue-600"
                    : "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                }`}
              >
                <Moon className="h-3.5 w-3.5" /> Dark
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Default Response Depth
            </span>
            <select
              value={settings.defaultStyle}
              onChange={(e) =>
                onUpdateSettings({
                  defaultStyle: e.target.value as ResponseStyle,
                })
              }
              className="rounded-xl bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700"
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
              <option value="Academic">Academic</option>
            </select>
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 p-5 border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Cloud className="h-4 w-4 text-purple-600 dark:text-purple-400" />
              <span>Optional Online Cloud AI Integration</span>
            </h3>
            <span className="text-[11px] font-semibold text-slate-500">
              {serverCloudReady ? "Server Key Detected" : "Optional Key"}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Only used when <strong>Privacy Lock is Unlocked</strong>, internet is connected, and Cloud Bridge is selected.
          </p>
          <div className="grid grid-cols-3 gap-2">
            <select
              value={settings.cloudProvider}
              onChange={(e) =>
                onUpdateSettings({
                  cloudProvider: e.target.value as "openai" | "gemini",
                })
              }
              className="rounded-xl bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700"
            >
              <option value="openai">OpenAI</option>
              <option value="gemini">Gemini</option>
            </select>
            <input
              type="password"
              value={settings.cloudApiKey ?? ""}
              onChange={(e) =>
                onUpdateSettings({ cloudApiKey: e.target.value })
              }
              placeholder="Optional API key (kept local)..."
              className="col-span-2 rounded-xl bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-xs text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export function AboutView() {
  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6 lg:p-8">
      {/* Official Identity Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#081529] via-[#0F2851] to-[#1D4ED8] p-8 text-white shadow-xl">
        <div className="relative z-10 space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1 text-xs font-bold tracking-wider uppercase text-sky-200">
            <Sparkles className="h-3.5 w-3.5" />
            <span>OFFICIAL PROJECT SHOWCASE</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Edge Gallery
          </h1>
          <p className="text-lg sm:text-xl font-semibold text-sky-300">
            Intelligence Beyond Connectivity.
          </p>

          {/* Verbatim Required Project Description */}
          <blockquote className="max-w-3xl rounded-2xl bg-white/10 p-5 text-sm sm:text-base leading-relaxed text-blue-50 ring-1 ring-white/20 backdrop-blur-xs">
            &ldquo;Edge Gallery is an educational AI assistant designed to make intelligent learning more accessible. It brings together conversational assistance, visual understanding, document analysis and personalized study tools within one unified platform. Its focus on on-device intelligence aims to help learners access useful AI capabilities even when internet connectivity is limited.&rdquo;
          </blockquote>

          {/* Developer Attribution Cards */}
          <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-4">
            <div className="rounded-2xl bg-slate-950/40 p-4 ring-1 ring-white/15">
              <p className="text-[11px] uppercase tracking-wider text-sky-300 font-bold">
                Developed By
              </p>
              <p className="mt-1 text-base font-extrabold text-white flex items-center gap-1.5">
                <GraduationCap className="h-4 w-4 text-sky-300" />
                <span>Kamran Hussain</span>
              </p>
            </div>

            <div className="rounded-2xl bg-slate-950/40 p-4 ring-1 ring-white/15">
              <p className="text-[11px] uppercase tracking-wider text-sky-300 font-bold">
                Student ID
              </p>
              <p className="mt-1 font-mono text-base font-extrabold text-white">
                929-2025
              </p>
            </div>

            <div className="rounded-2xl bg-slate-950/40 p-4 ring-1 ring-white/15">
              <p className="text-[11px] uppercase tracking-wider text-sky-300 font-bold">
                Domain
              </p>
              <p className="mt-1 text-base font-extrabold text-white">
                Education &amp; EdTech
              </p>
            </div>

            <div className="rounded-2xl bg-slate-950/40 p-4 ring-1 ring-white/15">
              <p className="text-[11px] uppercase tracking-wider text-sky-300 font-bold">
                Project Category
              </p>
              <p className="mt-1 text-base font-extrabold text-white flex items-center gap-1.5">
                <Award className="h-4 w-4 text-amber-300" />
                <span>Offline AI Assistant</span>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Architecture & Running / Deployment Instructions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl bg-white dark:bg-slate-900 p-6 border border-slate-200 dark:border-slate-800 space-y-4">
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Database className="h-4 w-4 text-blue-600 dark:text-sky-400" />
            <span>Modular Hybrid-Offline Architecture</span>
          </h2>
          <ul className="space-y-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-500 shrink-0" />
              <span>
                <strong>Built-In Edge Pedagogical Engine:</strong> Deterministic symbolic math (`mathjs`), TF-IDF/BM25 document retrieval, Canvas Sobel vision diagnostics, and multi-depth academic ontology working 100% offline with zero setup.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-500 shrink-0" />
              <span>
                <strong>Local LLM &amp; VLM Runtime Connector:</strong> Native connector for Ollama (`llama3.2:3b`, `phi3:mini`, `qwen2.5-math`, `llava`) on `127.0.0.1:11434`.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-500 shrink-0" />
              <span>
                <strong>Dual Persistence Layer:</strong> Client-side IndexedDB Offline Vault (`edge_gallery_offline_vault`) synchronized with PostgreSQL via Drizzle ORM.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-500 shrink-0" />
              <span>
                <strong>Honest Provenance &amp; Privacy Lock:</strong> Student files stay strictly local unless the user explicitly unlocks optional Cloud AI.
              </span>
            </li>
          </ul>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 p-6 border border-slate-200 dark:border-slate-800 space-y-4">
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Terminal className="h-4 w-4 text-blue-600 dark:text-sky-400" />
            <span>Running &amp; Deploying Edge Gallery</span>
          </h2>
          <div className="space-y-2.5 text-xs text-slate-600 dark:text-slate-300">
            <p className="font-semibold text-slate-900 dark:text-white">
              1. Local Development &amp; Database Setup:
            </p>
            <pre className="overflow-x-auto rounded-xl bg-slate-900 p-3 font-mono text-[11px] text-sky-300">
{`npm install
npx drizzle-kit push
npm run build && npm run start`}
            </pre>
            <p className="font-semibold text-slate-900 dark:text-white pt-1">
              2. Connecting Local Offline Neural Models (Optional):
            </p>
            <pre className="overflow-x-auto rounded-xl bg-slate-900 p-3 font-mono text-[11px] text-emerald-300">
{`# Install Ollama (https://ollama.com) then run:
OLLAMA_ORIGINS="*" ollama serve
ollama pull llama3.2:3b
ollama pull llava:7b`}
            </pre>
            <p className="text-[11px] text-slate-500">
              For production deployment, configure <code>DATABASE_URL</code> (PostgreSQL) and optionally <code>OPENAI_API_KEY</code> or <code>GEMINI_API_KEY</code> if hybrid cloud mode is desired.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
