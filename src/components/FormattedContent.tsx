"use client";

import React from "react";

interface FormattedContentProps {
  content: string;
  className?: string;
}

function renderInline(text: string): React.ReactNode[] {
  // Tokenize bold (**...**), inline code (`...`), math ($...$), and italic (*...*)
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\$[^$]+\$|\*[^*\n]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={idx} className="font-semibold text-slate-900 dark:text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={idx}
          className="rounded-md bg-blue-50 px-1.5 py-0.5 font-mono text-[0.86em] font-medium text-blue-700 dark:bg-blue-950/70 dark:text-blue-300"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith("$") && part.endsWith("$") && part.length > 2) {
      const cleanMath = part
        .slice(1, -1)
        .replace(/\\rightarrow|\\to/g, "→")
        .replace(/\\iff/g, "⟺")
        .replace(/\\Delta/g, "Δ")
        .replace(/\\nabla/g, "∇")
        .replace(/\\sum/g, "∑")
        .replace(/\\int/g, "∫")
        .replace(/\\cdot/g, "·")
        .replace(/\\times/g, "×")
        .replace(/\\approx/g, "≈")
        .replace(/\\le/g, "≤")
        .replace(/\\ge/g, "≥")
        .replace(/\\infty/g, "∞")
        .replace(/\\theta/g, "θ")
        .replace(/\\eta/g, "η")
        .replace(/\\lambda/g, "λ")
        .replace(/\\text\{([^}]+)\}/g, "$1")
        .replace(/\\mathbf\{([^}]+)\}/g, "$1");
      return (
        <span
          key={idx}
          className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[0.88em] text-indigo-700 dark:bg-slate-800 dark:text-sky-300"
        >
          {cleanMath}
        </span>
      );
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return (
        <em key={idx} className="italic text-slate-600 dark:text-slate-300">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export function FormattedContent({ content, className = "" }: FormattedContentProps) {
  const lines = content.split("\n");
  const elements: React.ReactNode[] = [];
  let idx = 0;

  while (idx < lines.length) {
    const line = lines[idx].trimEnd();
    const trimmed = line.trim();

    if (!trimmed) {
      idx++;
      continue;
    }

    if (trimmed === "---") {
      elements.push(
        <hr key={idx} className="my-3 border-slate-200 dark:border-slate-700/80" />
      );
      idx++;
      continue;
    }

    if (trimmed.startsWith("### ")) {
      elements.push(
        <h3
          key={idx}
          className="mt-3 mb-1.5 text-base font-bold tracking-tight text-slate-900 dark:text-white first:mt-0"
        >
          {renderInline(trimmed.slice(4))}
        </h3>
      );
      idx++;
      continue;
    }

    if (trimmed.startsWith("## ")) {
      elements.push(
        <h2
          key={idx}
          className="mt-4 mb-2 text-lg font-bold tracking-tight text-slate-900 dark:text-white first:mt-0"
        >
          {renderInline(trimmed.slice(3))}
        </h2>
      );
      idx++;
      continue;
    }

    if (trimmed.startsWith("# ")) {
      elements.push(
        <h1
          key={idx}
          className="mt-2 mb-2 text-xl font-extrabold tracking-tight text-blue-950 dark:text-white"
        >
          {renderInline(trimmed.slice(2))}
        </h1>
      );
      idx++;
      continue;
    }

    if (trimmed.startsWith("> ")) {
      elements.push(
        <blockquote
          key={idx}
          className="my-2.5 rounded-r-xl border-l-4 border-blue-500 bg-blue-50/70 px-3.5 py-2 text-sm text-slate-700 dark:bg-blue-950/40 dark:text-slate-200"
        >
          {renderInline(trimmed.slice(2))}
        </blockquote>
      );
      idx++;
      continue;
    }

    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (idx < lines.length && /^[-*]\s+/.test(lines[idx].trim())) {
        items.push(lines[idx].trim().replace(/^[-*]\s+/, ""));
        idx++;
      }
      elements.push(
        <ul key={`ul-${idx}`} className="my-2 space-y-1.5 pl-5 list-disc marker:text-blue-500">
          {items.map((item, i) => (
            <li key={i} className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">
              {renderInline(item)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (idx < lines.length && /^\d+\.\s+/.test(lines[idx].trim())) {
        items.push(lines[idx].trim().replace(/^\d+\.\s+/, ""));
        idx++;
      }
      elements.push(
        <ol key={`ol-${idx}`} className="my-2 space-y-1.5 pl-5 list-decimal marker:font-semibold marker:text-blue-600 dark:marker:text-sky-400">
          {items.map((item, i) => (
            <li key={i} className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">
              {renderInline(item)}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    elements.push(
      <p key={idx} className="my-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
        {renderInline(trimmed)}
      </p>
    );
    idx++;
  }

  return <div className={className}>{elements}</div>;
}
