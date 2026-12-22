"use client";

import React, { useEffect, useState } from "react";
import {
  Atom,
  Calculator,
  Check,
  Eye,
  Lightbulb,
  Play,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import {
  evaluateFunctionPoints,
  generateMathPracticeProblem,
  SCIENCE_CONCEPT_CARDS,
  solveMathQuery,
  type GeneratedPracticeProblem,
} from "@/lib/math-science-engine";

interface MathAssistantViewProps {
  initialExpression?: string;
  onSaveToLibrary: (
    title: string,
    content: string,
    subject: string,
    category: "formula" | "note"
  ) => void;
}

export function MathAssistantView({
  initialExpression = "",
  onSaveToLibrary,
}: MathAssistantViewProps) {
  const [expression, setExpression] = useState(
    initialExpression || "2x^2 - 7x + 3 = 0"
  );
  const [solverMode, setSolverMode] = useState<
    "auto" | "equation" | "derivative" | "integral" | "simplify"
  >("auto");
  const [hintFirstMode, setHintFirstMode] = useState(true);
  const [revealedHintsCount, setRevealedHintsCount] = useState(1);
  const [answerRevealed, setAnswerRevealed] = useState(false);

  // Science Concept Lab state
  const [selectedScienceId, setSelectedScienceId] = useState(
    SCIENCE_CONCEPT_CARDS[0].id
  );
  const [scienceInputs, setScienceInputs] = useState<Record<string, number>>({
    v0: 12,
    a: 3.5,
    t: 4,
  });

  // Practice Problem Generator state
  const [practiceSubject, setPracticeSubject] = useState<
    GeneratedPracticeProblem["subject"]
  >("Algebra");
  const [practiceDiff, setPracticeDiff] = useState<
    GeneratedPracticeProblem["difficulty"]
  >("Intermediate");
  const [practiceProblem, setPracticeProblem] =
    useState<GeneratedPracticeProblem>(() =>
      generateMathPracticeProblem("Algebra", "Intermediate")
    );
  const [practiceHintIndex, setPracticeHintIndex] = useState(0);
  const [practiceShowAnswer, setPracticeShowAnswer] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    if (initialExpression) {
      setExpression(initialExpression);
      setSolverMode("auto");
      setRevealedHintsCount(1);
      setAnswerRevealed(!hintFirstMode);
    }
  }, [initialExpression, hintFirstMode]);

  const solution = solveMathQuery(expression, solverMode);
  const plotPts = solution.plotExpression
    ? evaluateFunctionPoints(solution.plotExpression, -6, 6, 100)
    : [];

  const activeScience =
    SCIENCE_CONCEPT_CARDS.find((c) => c.id === selectedScienceId) ??
    SCIENCE_CONCEPT_CARDS[0];

  useEffect(() => {
    const defaults: Record<string, number> = {};
    for (const v of activeScience.variables) {
      defaults[v.symbol] = v.defaultVal;
    }
    setScienceInputs(defaults);
  }, [activeScience]);

  const scienceResult = activeScience.solve(scienceInputs);

  // Map plot points to SVG coordinates (width 420, height 220)
  const buildSvgPath = () => {
    if (plotPts.length < 2) return "";
    const ys = plotPts.map((p) => p.y);
    const minY = Math.min(-2, ...ys);
    const maxY = Math.max(2, ...ys);
    const spanY = Math.max(1, maxY - minY);

    return plotPts
      .map((pt, idx) => {
        const sx = ((pt.x + 6) / 12) * 380 + 20;
        const sy = 200 - ((pt.y - minY) / spanY) * 180;
        return `${idx === 0 ? "M" : "L"} ${sx.toFixed(1)} ${sy.toFixed(1)}`;
      })
      .join(" ");
  };

  const PRESET_EXAMPLES = [
    { label: "Quadratic Roots", expr: "2x^2 - 7x + 3 = 0", mode: "equation" as const },
    { label: "Calculus Derivative", expr: "x^3 * sin(x)", mode: "derivative" as const },
    { label: "Definite Integral [0,3]", expr: "x^2 + 2*x", mode: "integral" as const },
    { label: "Unit Conversion", expr: "90 km/h to m/s", mode: "auto" as const },
    { label: "Matrix Determinant", expr: "det([2, -1; 4, 3])", mode: "auto" as const },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 dark:bg-blue-950/70 px-3 py-1 text-xs font-bold text-blue-700 dark:text-sky-300 border border-blue-200/70 dark:border-blue-800/60 mb-2">
            <Calculator className="h-3.5 w-3.5" />
            <span>MATHEMATICS &amp; SCIENCE ASSISTANT · 100% LOCAL SYMBOLIC ENGINE</span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Step-by-Step Equation Solver, Calculus &amp; Science Lab
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Solve algebra and calculus with intermediate derivations, progressive hints before answers, live curve plotting, and interactive physics/chemistry models.
          </p>
        </div>

        <button
          onClick={() => {
            const next = !hintFirstMode;
            setHintFirstMode(next);
            setAnswerRevealed(!next);
            setRevealedHintsCount(1);
          }}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold border transition-all cursor-pointer ${
            hintFirstMode
              ? "bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-400/50"
              : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700"
          }`}
        >
          <Lightbulb className="h-4 w-4 text-amber-500" />
          <span>Hints Before Answer: {hintFirstMode ? "ON" : "OFF"}</span>
        </button>
      </div>

      {/* Main Solver + Graph Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Input & Solution Steps */}
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-2xl bg-white dark:bg-slate-900 p-5 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ["auto", "Smart Auto"],
                  ["equation", "Solve Equation (=)"],
                  ["derivative", "Derivative d/dx"],
                  ["integral", "Definite Integral ∫[0,3]"],
                  ["simplify", "Simplify / Units"],
                ] as const
              ).map(([m, label]) => (
                <button
                  key={m}
                  onClick={() => {
                    setSolverMode(m);
                    if (hintFirstMode) {
                      setAnswerRevealed(false);
                      setRevealedHintsCount(1);
                    }
                  }}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                    solverMode === m
                      ? "bg-blue-600 text-white"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={expression}
                onChange={(e) => {
                  setExpression(e.target.value);
                  if (hintFirstMode) {
                    setAnswerRevealed(false);
                    setRevealedHintsCount(1);
                  }
                }}
                placeholder="Enter equation or expression e.g. 2x^2 - 7x + 3 = 0"
                className="flex-1 rounded-xl bg-slate-50 dark:bg-slate-800 px-4 py-3 font-mono text-sm text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 focus:border-blue-500 focus:outline-none"
              />
              <button
                onClick={() => setAnswerRevealed(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 px-4 py-3 text-xs font-bold text-white shadow-sm hover:brightness-110 cursor-pointer"
              >
                <Play className="h-3.5 w-3.5" />
                <span>Solve</span>
              </button>
            </div>

            {/* Quick Presets */}
            <div className="flex flex-wrap gap-1.5">
              {PRESET_EXAMPLES.map((ex) => (
                <button
                  key={ex.label}
                  onClick={() => {
                    setExpression(ex.expr);
                    setSolverMode(ex.mode);
                    if (hintFirstMode) {
                      setAnswerRevealed(false);
                      setRevealedHintsCount(1);
                    } else {
                      setAnswerRevealed(true);
                    }
                  }}
                  className="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-blue-950 hover:text-blue-700 dark:hover:text-sky-300 cursor-pointer"
                >
                  {ex.label}
                </button>
              ))}
            </div>
          </div>

          {/* Progressive Hints Card ("Provide hints before revealing answers") */}
          {hintFirstMode && !answerRevealed && (
            <div className="rounded-2xl bg-amber-50/80 dark:bg-amber-950/35 p-5 border border-amber-300/70 dark:border-amber-800/70 space-y-3">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                  <Lightbulb className="h-4 w-4" />
                  <span>Progressive Guided Hints ({revealedHintsCount}/3)</span>
                </span>
                <button
                  onClick={() => setAnswerRevealed(true)}
                  className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700 cursor-pointer"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>Reveal Full Solution &amp; Steps</span>
                </button>
              </div>

              <div className="space-y-2">
                {solution.hints.slice(0, revealedHintsCount).map((hint, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl bg-white dark:bg-slate-900 p-3 text-xs leading-relaxed text-slate-800 dark:text-slate-200 border border-amber-200 dark:border-amber-900"
                  >
                    <strong>Hint {idx + 1}:</strong> {hint}
                  </div>
                ))}
              </div>

              {revealedHintsCount < 3 && (
                <button
                  onClick={() => setRevealedHintsCount((c) => Math.min(3, c + 1))}
                  className="rounded-lg bg-amber-500/20 px-3 py-1.5 text-xs font-bold text-amber-900 dark:text-amber-200 hover:bg-amber-500/30 cursor-pointer"
                >
                  Show Next Hint ({revealedHintsCount + 1}/3) →
                </button>
              )}
            </div>
          )}

          {/* Full Intermediate Calculation Steps & Final Answer */}
          {(!hintFirstMode || answerRevealed) && (
            <div className="rounded-2xl bg-white dark:bg-slate-900 p-5 border border-slate-200 dark:border-slate-800 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-sky-600 p-4 text-white">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-sky-200">
                    Verified Result ({solution.category})
                  </span>
                  <p className="mt-0.5 font-mono text-base sm:text-lg font-extrabold">
                    {solution.finalAnswer}
                  </p>
                </div>
                <button
                  onClick={() => {
                    onSaveToLibrary(
                      `Math Solution: ${solution.query}`,
                      `# ${solution.query}\n**Answer:** \`${solution.finalAnswer}\`\n\n${solution.interpretation}\n\n` +
                        solution.steps
                          .map((s) => `### Step ${s.stepNumber}: ${s.title}\n\`${s.expression}\`\n${s.explanation}`)
                          .join("\n\n"),
                      "Mathematics",
                      "formula"
                    );
                    setSavedToast(true);
                    setTimeout(() => setSavedToast(false), 2000);
                  }}
                  className="rounded-lg bg-white/15 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/25 cursor-pointer"
                >
                  {savedToast ? (
                    <span className="inline-flex items-center gap-1">
                      <Check className="h-3.5 w-3.5" /> Saved
                    </span>
                  ) : (
                    "Save Derivation"
                  )}
                </button>
              </div>

              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                <strong>Equation Interpretation:</strong> {solution.interpretation}
              </p>

              <div className="space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Intermediate Calculation Steps
                </h3>
                {solution.steps.map((step) => (
                  <div
                    key={step.stepNumber}
                    className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3.5 border border-slate-200/80 dark:border-slate-700 space-y-1"
                  >
                    <p className="text-xs font-bold text-blue-700 dark:text-sky-300">
                      Step {step.stepNumber} — {step.title}
                    </p>
                    <code className="block font-mono text-xs sm:text-sm font-semibold text-slate-900 dark:text-white">
                      {step.expression}
                    </code>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {step.explanation}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Function Coordinate Plotter + Practice Problem Generator */}
        <div className="lg:col-span-5 space-y-5">
          {/* Interactive SVG Coordinate Graph */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 p-5 border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Coordinate Function Graph y = f(x)
              </h3>
              <span className="font-mono text-[11px] text-blue-600 dark:text-sky-400">
                x ∈ [-6, 6]
              </span>
            </div>

            {plotPts.length > 2 ? (
              <svg
                viewBox="0 0 420 220"
                className="w-full rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800"
              >
                <line x1="20" y1="110" x2="400" y2="110" stroke="#94A3B8" strokeWidth="1.2" />
                <line x1="210" y1="15" x2="210" y2="205" stroke="#94A3B8" strokeWidth="1.2" />
                <path
                  d={buildSvgPath()}
                  fill="none"
                  stroke="#2563EB"
                  strokeWidth="3"
                />
              </svg>
            ) : (
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 p-8 text-center text-xs text-slate-500">
                Enter an expression containing variable <code>x</code> to plot its live coordinate curve.
              </div>
            )}
          </div>

          {/* Practice Problem Generator */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 p-5 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-blue-600 dark:text-sky-400" />
                <span>Practice Problem Generator</span>
              </h3>
              <button
                onClick={() => {
                  setPracticeProblem(
                    generateMathPracticeProblem(practiceSubject, practiceDiff)
                  );
                  setPracticeHintIndex(0);
                  setPracticeShowAnswer(false);
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-blue-700 cursor-pointer"
              >
                <RefreshCw className="h-3 w-3" /> New Problem
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <select
                value={practiceSubject}
                onChange={(e) => {
                  const subj = e.target
                    .value as GeneratedPracticeProblem["subject"];
                  setPracticeSubject(subj);
                  setPracticeProblem(
                    generateMathPracticeProblem(subj, practiceDiff)
                  );
                  setPracticeHintIndex(0);
                  setPracticeShowAnswer(false);
                }}
                className="rounded-xl bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700"
              >
                <option value="Algebra">Algebra</option>
                <option value="Calculus">Calculus</option>
                <option value="Trigonometry">Trigonometry</option>
                <option value="Physics">Physics</option>
                <option value="Chemistry">Chemistry</option>
              </select>

              <select
                value={practiceDiff}
                onChange={(e) => {
                  const diff = e.target
                    .value as GeneratedPracticeProblem["difficulty"];
                  setPracticeDiff(diff);
                  setPracticeProblem(
                    generateMathPracticeProblem(practiceSubject, diff)
                  );
                  setPracticeHintIndex(0);
                  setPracticeShowAnswer(false);
                }}
                className="rounded-xl bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>

            <div className="rounded-xl bg-blue-50/70 dark:bg-blue-950/40 p-3.5 border border-blue-200/70 dark:border-blue-800/60">
              <p className="text-xs font-bold text-slate-900 dark:text-white leading-relaxed">
                {practiceProblem.prompt}
              </p>
            </div>

            {practiceHintIndex > 0 && (
              <div className="space-y-1.5">
                {practiceProblem.hints.slice(0, practiceHintIndex).map((h, i) => (
                  <p
                    key={i}
                    className="rounded-lg bg-amber-50 dark:bg-amber-950/40 p-2.5 text-xs text-amber-900 dark:text-amber-200 border border-amber-200 dark:border-amber-800"
                  >
                    <strong>Hint {i + 1}:</strong> {h}
                  </p>
                ))}
              </div>
            )}

            {practiceShowAnswer && (
              <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 p-3 border border-emerald-200 dark:border-emerald-800 text-xs space-y-1">
                <p className="font-bold text-emerald-800 dark:text-emerald-300">
                  Answer: {practiceProblem.expectedAnswer}
                </p>
                <p className="text-slate-700 dark:text-slate-300">
                  {practiceProblem.explanation}
                </p>
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              {practiceHintIndex < 3 && (
                <button
                  onClick={() => setPracticeHintIndex((h) => h + 1)}
                  className="rounded-lg bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-800 dark:text-amber-300 cursor-pointer"
                >
                  Give Hint ({practiceHintIndex + 1}/3)
                </button>
              )}
              <button
                onClick={() => setPracticeShowAnswer((s) => !s)}
                className="rounded-lg bg-slate-100 dark:bg-slate-800 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                {practiceShowAnswer ? "Hide Answer" : "Reveal Answer"}
              </button>
              <button
                onClick={() => {
                  setExpression(practiceProblem.expressionForSolver);
                  setSolverMode(practiceProblem.solverMode);
                  setAnswerRevealed(true);
                }}
                className="rounded-lg bg-blue-50 dark:bg-blue-950 px-3 py-1.5 text-xs font-bold text-blue-700 dark:text-sky-300 cursor-pointer"
              >
                Load in Main Solver ↑
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Physics & Chemistry Concept & Formula Lab */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 p-6 border border-slate-200 dark:border-slate-800 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Atom className="h-5 w-5 text-blue-600 dark:text-sky-400" />
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Physics &amp; Chemistry Interactive Concept Lab
              </h2>
              <p className="text-xs text-slate-500">
                Adjust physical variables to inspect real-time equations and intermediate unit steps
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {SCIENCE_CONCEPT_CARDS.map((card) => (
              <button
                key={card.id}
                onClick={() => setSelectedScienceId(card.id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold border transition-colors cursor-pointer ${
                  selectedScienceId === card.id
                    ? "bg-blue-600 text-white border-blue-600"
                    : "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700"
                }`}
              >
                {card.discipline}: {card.title.split(" ")[0]} {card.title.split(" ")[1]}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-3">
            <span className="rounded-md bg-blue-50 dark:bg-blue-950 px-2 py-0.5 text-[10px] font-bold text-blue-700 dark:text-sky-300">
              {activeScience.discipline}
            </span>
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              {activeScience.title}
            </h3>
            <code className="block rounded-xl bg-slate-100 dark:bg-slate-800 p-3 font-mono text-xs font-bold text-blue-800 dark:text-sky-300">
              {activeScience.formula}
            </code>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {activeScience.summary}
            </p>

            <div className="space-y-2.5 pt-2">
              {activeScience.variables.map((v) => (
                <div key={v.symbol}>
                  <label className="flex justify-between text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    <span>{v.name}</span>
                    <span className="font-mono text-slate-400">{v.unit}</span>
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={scienceInputs[v.symbol] ?? v.defaultVal}
                    onChange={(e) =>
                      setScienceInputs((prev) => ({
                        ...prev,
                        [v.symbol]: Number(e.target.value) || 0,
                      }))
                    }
                    className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 px-3 py-2 font-mono text-xs text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 rounded-2xl bg-slate-50 dark:bg-slate-800/60 p-5 border border-slate-200 dark:border-slate-700 space-y-4">
            <div className="rounded-xl bg-blue-600 p-4 text-white">
              <p className="text-[11px] font-semibold text-sky-200">
                {scienceResult.resultLabel}
              </p>
              <p className="mt-0.5 font-mono text-lg font-extrabold">
                {scienceResult.resultValue}
              </p>
            </div>
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Step-by-Step Scientific Calculation
              </h4>
              {scienceResult.steps.map((st, idx) => (
                <div
                  key={idx}
                  className="rounded-xl bg-white dark:bg-slate-900 p-3 font-mono text-xs text-slate-800 dark:text-slate-200 border border-slate-200/70 dark:border-slate-700"
                >
                  {st}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
