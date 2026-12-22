"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Camera,
  Check,
  Eye,
  FilePlus2,
  Layers,
  Send,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import {
  analyzeEducationalImage,
  answerVisualQuestion,
  SAMPLE_VISION_DIAGRAMS,
  type VisionAnalysisOutput,
} from "@/lib/vision-engine";
import { FormattedContent } from "./FormattedContent";
import type { AppSettings, FlashcardDeck } from "@/lib/types";

interface VisionViewProps {
  settings: AppSettings;
  onSaveToLibrary: (
    title: string,
    content: string,
    subject: string,
    category: "vision" | "note"
  ) => void;
  onCreateFlashcardDeck: (deck: FlashcardDeck) => void;
  onOpenEquationInMath: (equation: string) => void;
}

export function VisionView({
  settings,
  onSaveToLibrary,
  onCreateFlashcardDeck,
  onOpenEquationInMath,
}: VisionViewProps) {
  const [imageSrc, setImageSrc] = useState<string>(
    SAMPLE_VISION_DIAGRAMS[0].svgDataUrl
  );
  const [fileName, setFileName] = useState<string>(
    SAMPLE_VISION_DIAGRAMS[0].title
  );
  const [sampleId, setSampleId] = useState<string | undefined>(
    SAMPLE_VISION_DIAGRAMS[0].id
  );
  const [contextHint, setContextHint] = useState("");
  const [analysis, setAnalysis] = useState<VisionAnalysisOutput | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // Visual Q&A state
  const [qaQuestion, setQaQuestion] = useState("");
  const [qaHistory, setQaHistory] = useState<
    { q: string; a: string }[]
  >([]);
  const [studySaved, setStudySaved] = useState(false);

  // Webcam modal state
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    let active = true;
    setIsAnalyzing(true);
    analyzeEducationalImage({
      imageSrc,
      fileName,
      userContextHint: contextHint,
      sampleId,
      ollamaEndpoint: settings.ollamaEndpoint,
      preferOllamaVision: settings.preferredRuntime === "local-ollama",
    }).then((res) => {
      if (active) {
        setAnalysis(res);
        setIsAnalyzing(false);
      }
    });
    return () => {
      active = false;
    };
  }, [imageSrc, fileName, sampleId, contextHint, settings.ollamaEndpoint, settings.preferredRuntime]);

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraOpen(false);
  };

  const handleOpenCamera = async () => {
    setCameraError(null);
    setCameraOpen(true);
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError("Camera capture is not supported in this browser.");
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch {
      setCameraError(
        "Camera access was declined or no camera hardware was detected. Upload a photo or select a sample diagram instead."
      );
    }
  };

  const handleCaptureFrame = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.9);
    stopCamera();
    setSampleId(undefined);
    setFileName(`Camera_Capture_${new Date().toLocaleTimeString()}.jpg`);
    setImageSrc(dataUrl);
    setQaHistory([]);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setSampleId(undefined);
        setFileName(file.name);
        setImageSrc(reader.result);
        setQaHistory([]);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAskVisualQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!qaQuestion.trim() || !analysis) return;
    const q = qaQuestion.trim();
    const a = answerVisualQuestion(q, analysis);
    setQaHistory((prev) => [...prev, { q, a }]);
    setQaQuestion("");
  };

  const handleStudyFromAnything = () => {
    if (!analysis) return;
    onSaveToLibrary(
      `Edge Vision Notes: ${analysis.title}`,
      analysis.studyNotesMarkdown,
      analysis.subject,
      "vision"
    );
    onCreateFlashcardDeck({
      id: `deck-vis-${Date.now()}`,
      title: `Visual Deck: ${analysis.title}`,
      subject: analysis.subject,
      cards: analysis.generatedFlashcards,
      createdAt: new Date().toISOString(),
    });
    setStudySaved(true);
    setTimeout(() => setStudySaved(false), 2800);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 dark:bg-blue-950/70 px-3 py-1 text-xs font-bold text-blue-700 dark:text-sky-300 border border-blue-200/70 dark:border-blue-800/60 mb-2">
            <Eye className="h-3.5 w-3.5" />
            <span>EDGE VISION · ON-DEVICE IMAGE INTELLIGENCE</span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Visual Diagram, Equation &amp; Object Understanding
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Upload textbook figures, snap whiteboard photos, inspect equations step-by-step, and convert visuals into study decks locally.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:brightness-110 transition-all cursor-pointer">
            <Upload className="h-4 w-4" />
            <span>Upload Image</span>
            <input
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>

          <button
            onClick={handleOpenCamera}
            className="inline-flex items-center gap-2 rounded-xl bg-white dark:bg-slate-900 px-4 py-2.5 text-xs font-bold text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 hover:border-blue-500 transition-colors cursor-pointer"
          >
            <Camera className="h-4 w-4 text-blue-600 dark:text-sky-400" />
            <span>Take Photograph</span>
          </button>
        </div>
      </div>

      {/* Interactive Sample Educational Diagrams Bar */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 p-4 border border-slate-200/85 dark:border-slate-800 shadow-xs">
        <p className="text-xs font-bold text-slate-700 dark:text-slate-200 mb-2.5">
          Instant STEM Visual Presets (Click to Inspect):
        </p>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {SAMPLE_VISION_DIAGRAMS.map((sample) => {
            const active = sampleId === sample.id;
            return (
              <button
                key={sample.id}
                onClick={() => {
                  setSampleId(sample.id);
                  setFileName(sample.title);
                  setImageSrc(sample.svgDataUrl);
                  setQaHistory([]);
                }}
                className={`rounded-xl p-3 text-left border transition-all cursor-pointer ${
                  active
                    ? "bg-blue-50/90 dark:bg-blue-950/60 border-blue-500 ring-1 ring-blue-500/30"
                    : "bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-blue-400"
                }`}
              >
                <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600 dark:text-sky-400">
                  {sample.category}
                </span>
                <p className="mt-0.5 text-xs font-bold text-slate-900 dark:text-white">
                  {sample.title}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
                  {sample.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Two-Column Visual Inspection Layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Visual Frame + Canvas Telemetry + Custom Topic Hint */}
        <div className="lg:col-span-5 space-y-4">
          <div className="overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-100 dark:border-slate-800">
              <span className="truncate text-xs font-bold text-slate-800 dark:text-slate-100">
                {fileName}
              </span>
              {analysis && (
                <span className="rounded-full bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/50">
                  {analysis.runtimeSource === "local-ollama"
                    ? "Local Ollama VLM"
                    : "Local Canvas Inspector"}
                </span>
              )}
            </div>
            <div className="flex items-center justify-center bg-slate-100/80 dark:bg-slate-950 p-3 min-h-[250px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imageSrc}
                alt={fileName}
                className="max-h-80 w-auto rounded-xl object-contain shadow-xs"
              />
            </div>

            {!sampleId && (
              <div className="p-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40">
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Optional Topic / Diagram Label (Improves Offline Contextual Explanation):
                </label>
                <input
                  type="text"
                  value={contextHint}
                  onChange={(e) => setContextHint(e.target.value)}
                  placeholder="e.g., Mitosis Metaphase, Quadratic Parabola, Kirchhoff Circuit..."
                  className="w-full rounded-lg bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-800 dark:text-white border border-slate-200 dark:border-slate-700 focus:border-blue-500 focus:outline-none"
                />
              </div>
            )}
          </div>

          {/* Optical & Structural Telemetry Card */}
          {analysis && (
            <div className="rounded-2xl bg-white dark:bg-slate-900 p-4 border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Canvas Optical Telemetry
                </h3>
                <span className="rounded-md bg-blue-50 dark:bg-blue-950 px-2 py-0.5 text-[11px] font-semibold text-blue-700 dark:text-sky-300">
                  {analysis.telemetry.visualType}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-2.5">
                  <p className="text-[10px] text-slate-400">Resolution</p>
                  <p className="font-mono text-xs font-bold text-slate-800 dark:text-white">
                    {analysis.telemetry.width}×{analysis.telemetry.height}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-2.5">
                  <p className="text-[10px] text-slate-400">Contrast</p>
                  <p className="font-mono text-xs font-bold text-slate-800 dark:text-white">
                    {analysis.telemetry.contrastScore}%
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-2.5">
                  <p className="text-[10px] text-slate-400">Sobel Edges</p>
                  <p className="font-mono text-xs font-bold text-slate-800 dark:text-white">
                    {analysis.telemetry.edgeDensity}%
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Dominant Palette:
                </span>
                <div className="flex items-center gap-1.5">
                  {analysis.telemetry.dominantPalette.map((hex) => (
                    <span
                      key={hex}
                      title={hex}
                      className="h-4 w-4 rounded-full border border-slate-300 dark:border-slate-600"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Study From Anything Conversion CTA */}
          {analysis && (
            <button
              onClick={handleStudyFromAnything}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-sky-500 p-3.5 text-xs font-bold text-white shadow-md shadow-blue-600/20 hover:brightness-110 transition-all cursor-pointer"
            >
              {studySaved ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>Saved Visual Notes to Library + Created Flashcard Deck!</span>
                </>
              ) : (
                <>
                  <FilePlus2 className="h-4 w-4" />
                  <span>Study From Anything: Convert Visual → Notes &amp; Flashcards</span>
                </>
              )}
            </button>
          )}
        </div>

        {/* Right: Objects, Equations, Step-by-Step Breakdown & Visual Q&A */}
        <div className="lg:col-span-7 space-y-5">
          {isAnalyzing || !analysis ? (
            <div className="rounded-2xl bg-white dark:bg-slate-900 p-10 text-center border border-slate-200 dark:border-slate-800">
              <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
              <p className="mt-3 text-sm font-medium text-slate-600 dark:text-slate-300">
                Inspecting visual geometry, equations, and diagram components...
              </p>
            </div>
          ) : (
            <>
              {/* Overview & Identified Objects */}
              <div className="rounded-2xl bg-white dark:bg-slate-900 p-5 border border-slate-200 dark:border-slate-800 space-y-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Visual Intelligence Summary — {analysis.title}
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {analysis.overview}
                  </p>
                </div>

                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-sky-400 mb-2.5 flex items-center gap-1.5">
                    <Layers className="h-3.5 w-3.5" />
                    <span>Identified Objects &amp; Functional Purpose</span>
                  </h3>
                  <div className="space-y-2.5">
                    {analysis.detectedObjects.map((obj, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3.5 border border-slate-200/70 dark:border-slate-700/70"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-900 dark:text-white">
                            {obj.label}
                          </span>
                          <span className="font-mono text-[10px] font-semibold text-blue-600 dark:text-sky-300">
                            {obj.region} · {obj.confidence}%
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                          {obj.role}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Mathematical Equations Extracted from Image */}
              {analysis.extractedEquations.length > 0 && (
                <div className="rounded-2xl bg-white dark:bg-slate-900 p-5 border border-slate-200 dark:border-slate-800 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-sky-400 flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Mathematical Equations From Visual</span>
                  </h3>
                  <div className="space-y-3">
                    {analysis.extractedEquations.map((eq, i) => (
                      <div
                        key={i}
                        className="rounded-xl bg-blue-50/60 dark:bg-blue-950/30 p-3.5 border border-blue-200/70 dark:border-blue-800/50"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <code className="font-mono text-xs sm:text-sm font-bold text-blue-900 dark:text-sky-200">
                            {eq.equation}
                          </code>
                          <button
                            onClick={() => onOpenEquationInMath("x^2 - 4*x + 3 = 0")}
                            className="rounded-lg bg-white dark:bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-blue-600 dark:text-sky-300 border border-blue-200 dark:border-slate-700 hover:bg-blue-50 cursor-pointer"
                          >
                            Open Math Solver →
                          </button>
                        </div>
                        <p className="mt-1.5 text-xs text-slate-700 dark:text-slate-300">
                          {eq.walkthrough}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Step-by-Step Visual Explanation */}
              <div className="rounded-2xl bg-white dark:bg-slate-900 p-5 border border-slate-200 dark:border-slate-800 space-y-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Step-by-Step Visual Walkthrough
                </h3>
                <div className="space-y-2">
                  {analysis.stepByStepExplanation.map((step, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3 text-xs leading-relaxed text-slate-700 dark:text-slate-200"
                    >
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-600 text-[10px] font-bold text-white">
                        {idx + 1}
                      </span>
                      <span>{step}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Ask Questions About This Picture */}
              <div className="rounded-2xl bg-white dark:bg-slate-900 p-5 border border-slate-200 dark:border-slate-800 space-y-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Ask Questions About This Picture
                </h3>

                {qaHistory.length > 0 && (
                  <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                    {qaHistory.map((item, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3.5 space-y-2 border border-slate-200/70 dark:border-slate-700"
                      >
                        <p className="text-xs font-bold text-blue-700 dark:text-sky-300">
                          Q: {item.q}
                        </p>
                        <FormattedContent content={item.a} />
                      </div>
                    ))}
                  </div>
                )}

                <form onSubmit={handleAskVisualQuestion} className="flex gap-2">
                  <input
                    type="text"
                    value={qaQuestion}
                    onChange={(e) => setQaQuestion(e.target.value)}
                    placeholder="Ask e.g. 'Explain the equations in this diagram' or 'What is the purpose of each part?'"
                    className="flex-1 rounded-xl bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-xs text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 focus:border-blue-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 transition-colors cursor-pointer"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>Ask</span>
                  </button>
                </form>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Live Camera Capture Modal */}
      {cameraOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 p-5 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Edge Vision Camera Capture
              </h3>
              <button
                onClick={stopCamera}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {cameraError ? (
              <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 p-4 text-xs text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                {cameraError}
              </div>
            ) : (
              <div className="overflow-hidden rounded-xl bg-black aspect-video flex items-center justify-center">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="h-full w-full object-cover"
                />
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button
                onClick={stopCamera}
                className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              {!cameraError && (
                <button
                  onClick={handleCaptureFrame}
                  className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 cursor-pointer"
                >
                  Capture &amp; Analyze Locally
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
