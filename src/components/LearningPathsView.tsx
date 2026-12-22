"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Circle,
  Compass,
  MessageSquareText,
  Sparkles,
  Trash2,
} from "lucide-react";
import { generateLearningPathRoadmap } from "@/lib/ai-engine";
import type { LearningPath, ResponseStyle } from "@/lib/types";

interface LearningPathsViewProps {
  learningPaths: LearningPath[];
  onSaveLearningPath: (path: LearningPath) => void;
  onDeleteLearningPath: (id: string) => void;
  onLaunchMilestoneChat: (prompt: string) => void;
  onLaunchMilestoneQuiz: (topic: string) => void;
}

export function LearningPathsView({
  learningPaths,
  onSaveLearningPath,
  onDeleteLearningPath,
  onLaunchMilestoneChat,
  onLaunchMilestoneQuiz,
}: LearningPathsViewProps) {
  const [selectedPathId, setSelectedPathId] = useState<string>(
    learningPaths[0]?.id ?? ""
  );
  const [subject, setSubject] = useState("");
  const [goal, setGoal] = useState("");
  const [level, setLevel] = useState<ResponseStyle>("Intermediate");
  const [weeklyHours, setWeeklyHours] = useState(6);

  const activePath =
    learningPaths.find((p) => p.id === selectedPathId) ??
    learningPaths[0] ??
    null;

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim()) return;
    const roadmap = generateLearningPathRoadmap({
      subject,
      goal,
      level,
      weeklyHours,
    });
    onSaveLearningPath(roadmap);
    setSelectedPathId(roadmap.id);
    setSubject("");
    setGoal("");
  };

  const handleToggleMilestone = (milestoneId: string) => {
    if (!activePath) return;
    const updated = {
      ...activePath,
      milestones: activePath.milestones.map((m) =>
        m.id === milestoneId ? { ...m, completed: !m.completed } : m
      ),
    };
    onSaveLearningPath(updated);
  };

  const completionPct = activePath
    ? Math.round(
        (activePath.milestones.filter((m) => m.completed).length /
          Math.max(1, activePath.milestones.length)) *
          100
      )
    : 0;

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      <div>
        <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 dark:bg-blue-950/70 px-3 py-1 text-xs font-bold text-blue-700 dark:text-sky-300 border border-blue-200/70 dark:border-blue-800/60 mb-2">
          <Compass className="h-3.5 w-3.5" />
          <span>PERSONALIZED LEARNING PATH GENERATOR</span>
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          Structured Roadmaps From Beginner Foundations to Exam Mastery
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          Generate custom 5-week study curricula tailored to your selected subject, pace, and academic target.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Generator Form + Saved Roadmaps */}
        <div className="lg:col-span-4 space-y-4">
          <form
            onSubmit={handleGenerate}
            className="rounded-2xl bg-white dark:bg-slate-900 p-5 border border-slate-200 dark:border-slate-800 space-y-3.5"
          >
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-blue-600 dark:text-sky-400" />
              <span>Create New Learning Path</span>
            </h2>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Subject or Course
              </label>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g., Quantum Physics, Data Structures, Organic Chemistry"
                className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-xs text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Learning Goal
              </label>
              <input
                type="text"
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                placeholder="e.g., Ace university final exam & build projects"
                className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-xs text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Starting Level
                </label>
                <select
                  value={level}
                  onChange={(e) => setLevel(e.target.value as ResponseStyle)}
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700"
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                  <option value="Academic">Academic</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Hours / Week
                </label>
                <input
                  type="number"
                  min={2}
                  max={40}
                  value={weeklyHours}
                  onChange={(e) => setWeeklyHours(Number(e.target.value) || 5)}
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 py-2.5 text-xs font-bold text-white shadow-sm hover:brightness-110 cursor-pointer"
            >
              Generate Personalized Roadmap
            </button>
          </form>

          <div className="rounded-2xl bg-white dark:bg-slate-900 p-4 border border-slate-200 dark:border-slate-800 space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Your Learning Paths ({learningPaths.length})
            </h3>
            {learningPaths.map((p) => (
              <div
                key={p.id}
                onClick={() => setSelectedPathId(p.id)}
                className={`flex items-center justify-between gap-2 rounded-xl p-3 border cursor-pointer ${
                  activePath?.id === p.id
                    ? "bg-blue-50 dark:bg-blue-950/60 border-blue-500"
                    : "bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700"
                }`}
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                    {p.subject}
                  </p>
                  <p className="text-[10px] text-slate-500">
                    {p.level} · {p.weeklyHours} hrs/wk
                  </p>
                </div>
                {learningPaths.length > 1 && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteLearningPath(p.id);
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

        {/* Right: Active Roadmap Timeline */}
        <div className="lg:col-span-8">
          {activePath && (
            <div className="rounded-2xl bg-white dark:bg-slate-900 p-6 border border-slate-200 dark:border-slate-800 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
                <div>
                  <span className="rounded-md bg-blue-50 dark:bg-blue-950 px-2.5 py-0.5 text-[10px] font-bold text-blue-700 dark:text-sky-300">
                    {activePath.level} Curriculum · {activePath.weeklyHours} hrs/week
                  </span>
                  <h2 className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">
                    {activePath.subject}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Goal: {activePath.goal}
                  </p>
                </div>

                <div className="text-right">
                  <span className="text-2xl font-extrabold text-blue-600 dark:text-sky-400">
                    {completionPct}%
                  </span>
                  <p className="text-[11px] text-slate-400">Completed</p>
                </div>
              </div>

              <div className="space-y-4">
                {activePath.milestones.map((ms) => (
                  <div
                    key={ms.id}
                    className={`rounded-2xl p-4 border transition-colors ${
                      ms.completed
                        ? "bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-300/70 dark:border-emerald-800/60"
                        : "bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <button
                        onClick={() => handleToggleMilestone(ms.id)}
                        className="flex items-start gap-3 text-left cursor-pointer"
                      >
                        {ms.completed ? (
                          <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-500 shrink-0" />
                        ) : (
                          <Circle className="mt-0.5 h-5 w-5 text-blue-500 shrink-0" />
                        )}
                        <div>
                          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                            {ms.title}
                          </h3>
                          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                            {ms.description}
                          </p>
                        </div>
                      </button>
                      <span className="shrink-0 rounded-full bg-white dark:bg-slate-900 px-2.5 py-0.5 font-mono text-[10px] font-bold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                        {ms.duration}
                      </span>
                    </div>

                    <div className="mt-3 pl-8 flex flex-wrap gap-1.5">
                      {ms.topics.map((t, idx) => (
                        <span
                          key={idx}
                          className="rounded-md bg-white dark:bg-slate-900 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700"
                        >
                          {t}
                        </span>
                      ))}
                    </div>

                    <div className="mt-3.5 pl-8 flex flex-wrap gap-2">
                      <button
                        onClick={() => onLaunchMilestoneChat(ms.practicePrompt)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700 cursor-pointer"
                      >
                        <MessageSquareText className="h-3.5 w-3.5" />
                        <span>Study With AI Tutor</span>
                      </button>
                      <button
                        onClick={() => onLaunchMilestoneQuiz(activePath.subject)}
                        className="rounded-lg bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-bold text-blue-700 dark:text-sky-300 border border-blue-200 dark:border-slate-700 hover:bg-blue-50 cursor-pointer"
                      >
                        Milestone Quiz →
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
