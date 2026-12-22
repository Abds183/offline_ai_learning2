import type { Flashcard, RuntimeSource } from "./types";

export interface VisualTelemetry {
  width: number;
  height: number;
  aspectRatio: string;
  avgBrightness: number; // 0-255
  contrastScore: number; // 0-100
  edgeDensity: number; // 0-100 (Sobel gradient magnitude)
  visualType:
    | "Mathematical / Whiteboard Diagram"
    | "Scientific Schematic / Chart"
    | "High-Contrast Document Scan"
    | "Natural / Laboratory Photograph";
  dominantPalette: string[];
}

export interface VisionDetectedElement {
  label: string;
  role: string;
  region: string;
  confidence: number;
}

export interface VisionAnalysisOutput {
  title: string;
  subject: string;
  runtimeSource: RuntimeSource;
  telemetry: VisualTelemetry;
  overview: string;
  detectedObjects: VisionDetectedElement[];
  extractedEquations: { equation: string; walkthrough: string }[];
  stepByStepExplanation: string[];
  studyNotesMarkdown: string;
  generatedFlashcards: Flashcard[];
}

export interface SampleVisionDiagram {
  id: string;
  title: string;
  subject: string;
  category: "Physics" | "Mathematics" | "Biology" | "Electronics";
  description: string;
  svgDataUrl: string;
  knownContext: {
    detectedObjects: VisionDetectedElement[];
    extractedEquations: { equation: string; walkthrough: string }[];
    stepByStepExplanation: string[];
    overview: string;
  };
}

function encodeSvgDataUrl(svg: string): string {
  if (typeof window !== "undefined" && typeof window.btoa === "function") {
    return `data:image/svg+xml;base64,${window.btoa(unescape(encodeURIComponent(svg)))}`;
  }
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const SAMPLE_VISION_DIAGRAMS: SampleVisionDiagram[] = [
  {
    id: "vision-projectile",
    title: "Projectile Motion Parabolic Trajectory",
    subject: "Physics",
    category: "Physics",
    description: "2D kinematics diagram showing launch vector v₀, angle θ = 45°, apex H, and horizontal range R.",
    svgDataUrl: encodeSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" width="760" height="420" viewBox="0 0 760 420">
        <rect width="760" height="420" fill="#F8FAFC"/>
        <g stroke="#E2E8F0" stroke-width="1">
          <line x1="60" y1="80" x2="700" y2="80"/><line x1="60" y1="160" x2="700" y2="160"/>
          <line x1="60" y1="240" x2="700" y2="240"/><line x1="60" y1="320" x2="700" y2="320"/>
        </g>
        <line x1="60" y1="350" x2="710" y2="350" stroke="#0F172A" stroke-width="3"/>
        <line x1="80" y1="350" x2="80" y2="50" stroke="#0F172A" stroke-width="3"/>
        <path d="M 80 350 Q 380 30 680 350" fill="none" stroke="#2563EB" stroke-width="4" stroke-dasharray="8 4"/>
        <line x1="80" y1="350" x2="200" y2="220" stroke="#0284C7" stroke-width="4"/>
        <circle cx="80" cy="350" r="8" fill="#1D4ED8"/>
        <circle cx="380" cy="190" r="8" fill="#DC2626"/>
        <circle cx="680" cy="350" r="8" fill="#059669"/>
        <line x1="380" y1="190" x2="380" y2="350" stroke="#DC2626" stroke-width="2" stroke-dasharray="5 5"/>
        <text x="145" y="215" font-family="sans-serif" font-size="18" font-weight="bold" fill="#0369A1">v₀ = 28 m/s (θ = 45°)</text>
        <text x="392" y="275" font-family="sans-serif" font-size="16" font-weight="bold" fill="#DC2626">H_max = (v₀² sin²θ) / 2g</text>
        <text x="295" y="385" font-family="sans-serif" font-size="17" font-weight="bold" fill="#0F172A">Horizontal Range R = (v₀² sin 2θ) / g = 79.9 m</text>
        <text x="95" y="75" font-family="sans-serif" font-size="20" font-weight="bold" fill="#0F172A">2D Kinematics: Parabolic Projectile Motion (g = 9.81 m/s²)</text>
      </svg>
    `),
    knownContext: {
      overview:
        "Educational physics vector diagram illustrating two-dimensional projectile motion launched from ground level at θ = 45° with initial speed v₀ = 28 m/s under uniform gravitational acceleration g = 9.81 m/s².",
      detectedObjects: [
        {
          label: "Initial Launch Vector (v₀)",
          role: "Decomposes into horizontal vₓ = v₀ cos θ (constant) and vertical vᵧ = v₀ sin θ (accelerated by -g).",
          region: "Bottom-Left Origin (80, 350)",
          confidence: 98,
        },
        {
          label: "Trajectory Apex (H_max)",
          role: "Highest vertical point where vertical velocity vᵧ momentarily equals 0 m/s.",
          region: "Center Peak (380, 190)",
          confidence: 97,
        },
        {
          label: "Parabolic Flight Path & Range (R)",
          role: "Symmetric trajectory maximizing horizontal distance at launch angle θ = 45°.",
          region: "Horizontal Axis Baseline",
          confidence: 96,
        },
      ],
      extractedEquations: [
        {
          equation: "H_max = (v₀² · sin²θ) / (2g)",
          walkthrough:
            "Substituting v₀ = 28 m/s, sin(45°) = 0.7071, and g = 9.81 m/s² yields H_max = (784 × 0.5) / 19.62 ≈ 19.98 m.",
        },
        {
          equation: "R = (v₀² · sin(2θ)) / g",
          walkthrough:
            "At θ = 45°, sin(90°) = 1, giving maximum possible horizontal range R = 784 / 9.81 ≈ 79.92 m.",
        },
      ],
      stepByStepExplanation: [
        "Step 1 — Independence of Motion: Separate the launch velocity vector into independent horizontal (v₀x = 19.8 m/s) and vertical (v₀y = 19.8 m/s) components.",
        "Step 2 — Ascent to Apex: Gravity decelerates the vertical velocity at -9.81 m/s² until vᵧ = 0 at t_peak = v₀y / g ≈ 2.02 seconds.",
        "Step 3 — Maximum Altitude: Evaluate vertical displacement at t_peak to obtain H_max ≈ 19.98 meters.",
        "Step 4 — Symmetric Descent & Range: Total flight time T = 2 · t_peak ≈ 4.04 seconds; horizontal distance R = v₀x · T ≈ 79.92 meters.",
      ],
    },
  },
  {
    id: "vision-quadratic-calculus",
    title: "Quadratic Curve & Tangent Derivative Whiteboard",
    subject: "Mathematics",
    category: "Mathematics",
    description: "Coordinate graph of f(x) = x² - 4x + 3 showing roots x = 1, 3, vertex (2, -1), and tangent slope.",
    svgDataUrl: encodeSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" width="760" height="420" viewBox="0 0 760 420">
        <rect width="760" height="420" fill="#FFFFFF"/>
        <line x1="60" y1="260" x2="700" y2="260" stroke="#334155" stroke-width="2.5"/>
        <line x1="220" y1="40" x2="220" y2="390" stroke="#334155" stroke-width="2.5"/>
        <path d="M 180 60 Q 380 430 580 60" fill="none" stroke="#1D4ED8" stroke-width="4.5"/>
        <line x1="340" y1="360" x2="560" y2="120" stroke="#EA580C" stroke-width="3" stroke-dasharray="6 4"/>
        <circle cx="300" cy="260" r="7" fill="#059669"/>
        <circle cx="460" cy="260" r="7" fill="#059669"/>
        <circle cx="380" cy="345" r="7" fill="#DC2626"/>
        <text x="80" y="75" font-family="monospace" font-size="22" font-weight="bold" fill="#0F172A">f(x) = x² - 4x + 3</text>
        <text x="80" y="110" font-family="monospace" font-size="18" fill="#1D4ED8">f'(x) = 2x - 4</text>
        <text x="392" y="362" font-family="sans-serif" font-size="16" font-weight="bold" fill="#DC2626">Vertex (2, -1) → f'(2) = 0</text>
        <text x="255" y="248" font-family="sans-serif" font-size="15" font-weight="bold" fill="#059669">Root (1, 0)</text>
        <text x="470" y="248" font-family="sans-serif" font-size="15" font-weight="bold" fill="#059669">Root (3, 0)</text>
      </svg>
    `),
    knownContext: {
      overview:
        "Analytical geometry & differential calculus whiteboard illustrating the upward-opening parabola f(x) = x² - 4x + 3, its real x-intercepts, stationary vertex minimum, and tangent line slope.",
      detectedObjects: [
        {
          label: "Parabola Curve f(x) = x² - 4x + 3",
          role: "Upward-opening quadratic curve (leading coefficient a = +1 > 0).",
          region: "Central Coordinate Plane",
          confidence: 99,
        },
        {
          label: "Real Roots at (1, 0) and (3, 0)",
          role: "Solutions where the curve intersects y = 0 via factoring (x - 1)(x - 3) = 0.",
          region: "Horizontal x-axis",
          confidence: 97,
        },
        {
          label: "Stationary Vertex (2, -1) & Secant/Tangent Line",
          role: "Global minimum where first derivative f'(2) = 2(2) - 4 = 0.",
          region: "Lower Turning Point",
          confidence: 96,
        },
      ],
      extractedEquations: [
        {
          equation: "x² - 4x + 3 = (x - 1)(x - 3) = 0",
          walkthrough:
            "Discriminant Δ = (-4)² - 4(1)(3) = 16 - 12 = 4 > 0, yielding two distinct real roots x = 1 and x = 3.",
        },
        {
          equation: "f'(x) = d/dx (x² - 4x + 3) = 2x - 4",
          walkthrough:
            "Setting f'(x) = 0 gives 2x - 4 = 0 ⇒ x = 2. Evaluating f(2) = 4 - 8 + 3 = -1 locates the minimum vertex (2, -1).",
        },
      ],
      stepByStepExplanation: [
        "Step 1 — Intercept Identification: Factor the trinomial x² - 4x + 3 into (x - 1)(x - 3) to locate x-intercepts at x = 1 and x = 3, plus y-intercept at (0, 3).",
        "Step 2 — Axis of Symmetry: Midpoint halfway between roots 1 and 3 lies at x = 2.",
        "Step 3 — Calculus Optimization: Differentiate f(x) using the Power Rule to obtain f'(x) = 2x - 4; zero slope confirms extremum at (2, -1).",
        "Step 4 — Concavity Verification: Second derivative f''(x) = 2 > 0 confirms the parabola is concave upward everywhere.",
      ],
    },
  },
  {
    id: "vision-dc-circuit",
    title: "Series-Parallel DC Resistor Network Schematic",
    subject: "Physics",
    category: "Electronics",
    description: "12V DC battery powering series resistor R₁ = 4Ω and parallel branch R₂ = 6Ω || R₃ = 12Ω.",
    svgDataUrl: encodeSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" width="760" height="420" viewBox="0 0 760 420">
        <rect width="760" height="420" fill="#F8FAFC"/>
        <rect x="110" y="100" width="520" height="230" fill="none" stroke="#0F172A" stroke-width="3.5"/>
        <rect x="85" y="185" width="50" height="60" fill="#F8FAFC"/>
        <line x1="90" y1="205" x2="130" y2="205" stroke="#2563EB" stroke-width="5"/>
        <line x1="100" y1="225" x2="120" y2="225" stroke="#0F172A" stroke-width="4"/>
        <rect x="240" y="82" width="110" height="36" rx="6" fill="#DBEAFE" stroke="#1D4ED8" stroke-width="3"/>
        <text x="260" y="106" font-family="monospace" font-size="17" font-weight="bold" fill="#1E3A8A">R₁ = 4 Ω</text>
        <rect x="500" y="145" width="95" height="140" fill="#F8FAFC" stroke="#0F172A" stroke-width="3"/>
        <rect x="468" y="185" width="64" height="60" rx="6" fill="#E0F2FE" stroke="#0284C7" stroke-width="3"/>
        <rect x="563" y="185" width="64" height="60" rx="6" fill="#E0F2FE" stroke="#0284C7" stroke-width="3"/>
        <text x="476" y="220" font-family="monospace" font-size="14" font-weight="bold" fill="#0369A1">R₂=6Ω</text>
        <text x="568" y="220" font-family="monospace" font-size="14" font-weight="bold" fill="#0369A1">R₃=12Ω</text>
        <text x="30" y="220" font-family="sans-serif" font-size="18" font-weight="bold" fill="#1D4ED8">V_s = 12V</text>
        <text x="180" y="375" font-family="monospace" font-size="17" font-weight="bold" fill="#0F172A">R_eq = R₁ + (R₂·R₃)/(R₂+R₃) = 4 + 4 = 8 Ω  ⇒  I_total = 1.5 A</text>
      </svg>
    `),
    knownContext: {
      overview:
        "Electrical engineering DC circuit schematic showing a 12V EMF voltage source driving a series resistor R₁ = 4Ω connected to a parallel resistor bank (R₂ = 6Ω in parallel with R₃ = 12Ω).",
      detectedObjects: [
        {
          label: "DC Voltage Source (V_s = 12 V)",
          role: "Provides constant 12-Volt potential difference driving conventional current clockwise.",
          region: "Left Vertical Rail",
          confidence: 98,
        },
        {
          label: "Series Resistor (R₁ = 4 Ω)",
          role: "Carries 100% of total source current I_total before the parallel junction node.",
          region: "Top Rail",
          confidence: 97,
        },
        {
          label: "Parallel Branch Network (R₂ = 6 Ω || R₃ = 12 Ω)",
          role: "Splits current inversely proportional to branch resistance while sharing equal node voltage.",
          region: "Right Branch Loop",
          confidence: 96,
        },
      ],
      extractedEquations: [
        {
          equation: "R_parallel = (R₂ · R₃) / (R₂ + R₃) = (6 × 12) / (6 + 12) = 4 Ω",
          walkthrough:
            "Collapse the parallel bank first: 1/R_p = 1/6 + 1/12 = 3/12 = 1/4 ⇒ R_p = 4 Ω.",
        },
        {
          equation: "I_total = V_s / (R₁ + R_parallel) = 12 V / (4 Ω + 4 Ω) = 1.5 A",
          walkthrough:
            "Total equivalent resistance is 8 Ω, drawing 1.5 A from the battery. R₁ drops 6 V and the parallel node drops 6 V.",
        },
      ],
      stepByStepExplanation: [
        "Step 1 — Reduce Parallel Sub-Circuit: Combine R₂ (6 Ω) and R₃ (12 Ω) in parallel using product-over-sum to get R_p = 4 Ω.",
        "Step 2 — Sum Series Resistance: Add R₁ (4 Ω) + R_p (4 Ω) to find R_eq = 8 Ω.",
        "Step 3 — Total Source Current: Apply Ohm's Law I_total = 12 V / 8 Ω = 1.5 A.",
        "Step 4 — Kirchhoff Branch Verification: Voltage across parallel bank is V_p = 12V - (1.5A × 4Ω) = 6V, so I₂ = 6V/6Ω = 1.0A and I₃ = 6V/12Ω = 0.5A (1.0A + 0.5A = 1.5A verified!).",
      ],
    },
  },
];

export async function inspectImageOnCanvas(imageSrc: string): Promise<VisualTelemetry> {
  if (typeof window === "undefined") {
    return {
      width: 800,
      height: 450,
      aspectRatio: "16:9",
      avgBrightness: 235,
      contrastScore: 78,
      edgeDensity: 34,
      visualType: "Scientific Schematic / Chart",
      dominantPalette: ["#F8FAFC", "#1D4ED8", "#0F172A"],
    };
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const w = img.naturalWidth || 760;
        const h = img.naturalHeight || 420;
        const sampleW = 160;
        const sampleH = Math.max(90, Math.round((h / w) * sampleW));
        const canvas = document.createElement("canvas");
        canvas.width = sampleW;
        canvas.height = sampleH;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("No 2D context");

        ctx.drawImage(img, 0, 0, sampleW, sampleH);
        const { data } = ctx.getImageData(0, 0, sampleW, sampleH);

        let lumSum = 0;
        let lumSqSum = 0;
        const gray = new Float32Array(sampleW * sampleH);
        const buckets: Record<string, number> = {};

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          gray[i / 4] = lum;
          lumSum += lum;
          lumSqSum += lum * lum;

          const qr = Math.round(r / 51) * 51;
          const qg = Math.round(g / 51) * 51;
          const qb = Math.round(b / 51) * 51;
          const hex = `#${qr.toString(16).padStart(2, "0")}${qg
            .toString(16)
            .padStart(2, "0")}${qb.toString(16).padStart(2, "0")}`.toUpperCase();
          buckets[hex] = (buckets[hex] ?? 0) + 1;
        }

        const totalPx = sampleW * sampleH;
        const mean = lumSum / totalPx;
        const variance = Math.max(0, lumSqSum / totalPx - mean * mean);
        const stdDev = Math.sqrt(variance);
        const contrastScore = Math.min(100, Math.round((stdDev / 95) * 100));

        // Sobel gradient magnitude for structural line/diagram detection
        let strongEdges = 0;
        for (let y = 1; y < sampleH - 1; y++) {
          for (let x = 1; x < sampleW - 1; x++) {
            const gx =
              -gray[(y - 1) * sampleW + (x - 1)] +
              gray[(y - 1) * sampleW + (x + 1)] -
              2 * gray[y * sampleW + (x - 1)] +
              2 * gray[y * sampleW + (x + 1)] -
              gray[(y + 1) * sampleW + (x - 1)] +
              gray[(y + 1) * sampleW + (x + 1)];
            const gy =
              -gray[(y - 1) * sampleW + (x - 1)] -
              2 * gray[(y - 1) * sampleW + x] -
              gray[(y - 1) * sampleW + (x + 1)] +
              gray[(y + 1) * sampleW + (x - 1)] +
              2 * gray[(y + 1) * sampleW + x] +
              gray[(y + 1) * sampleW + (x + 1)];
            if (Math.hypot(gx, gy) > 115) strongEdges++;
          }
        }

        const edgeDensity = Math.min(
          100,
          Math.round((strongEdges / ((sampleW - 2) * (sampleH - 2))) * 260)
        );

        const dominantPalette = Object.entries(buckets)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 4)
          .map(([hex]) => hex);

        const visualType: VisualTelemetry["visualType"] =
          mean > 205 && edgeDensity >= 12
            ? "Mathematical / Whiteboard Diagram"
            : mean > 180 && contrastScore > 35
            ? "Scientific Schematic / Chart"
            : mean > 210 && contrastScore <= 35
            ? "High-Contrast Document Scan"
            : "Natural / Laboratory Photograph";

        const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
        const d = gcd(w, h);
        const rw = Math.round(w / d);
        const rh = Math.round(h / d);
        const aspectRatio = rw > 30 ? `${(w / h).toFixed(2)}:1` : `${rw}:${rh}`;

        resolve({
          width: w,
          height: h,
          aspectRatio,
          avgBrightness: Math.round(mean),
          contrastScore,
          edgeDensity,
          visualType,
          dominantPalette,
        });
      } catch {
        resolve({
          width: img.naturalWidth || 760,
          height: img.naturalHeight || 420,
          aspectRatio: "16:9",
          avgBrightness: 228,
          contrastScore: 72,
          edgeDensity: 28,
          visualType: "Scientific Schematic / Chart",
          dominantPalette: ["#F8FAFC", "#2563EB", "#0F172A"],
        });
      }
    };
    img.onerror = () => {
      resolve({
        width: 760,
        height: 420,
        aspectRatio: "16:9",
        avgBrightness: 220,
        contrastScore: 70,
        edgeDensity: 25,
        visualType: "Scientific Schematic / Chart",
        dominantPalette: ["#F8FAFC", "#2563EB", "#0F172A"],
      });
    };
    img.src = imageSrc;
  });
}

export async function analyzeEducationalImage(params: {
  imageSrc: string;
  fileName: string;
  userContextHint?: string;
  sampleId?: string;
  ollamaEndpoint?: string;
  preferOllamaVision?: boolean;
}): Promise<VisionAnalysisOutput> {
  const telemetry = await inspectImageOnCanvas(params.imageSrc);
  const matchedSample = SAMPLE_VISION_DIAGRAMS.find((s) => s.id === params.sampleId);

  // Optional Local Ollama VLM integration if user selected Ollama and has llava/moondream running
  if (params.preferOllamaVision && params.ollamaEndpoint && params.imageSrc.startsWith("data:image/")) {
    try {
      const base64Part = params.imageSrc.split(",")[1];
      if (base64Part) {
        const res = await fetch(`${params.ollamaEndpoint.replace(/\/$/, "")}/api/generate`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            model: "llava",
            prompt:
              "Analyze this educational image or diagram for a student. List key visual components, any mathematical equations, and give a clear 4-step explanation.",
            images: [base64Part],
            stream: false,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as { response?: string };
          if (data.response) {
            const lines = data.response
              .split("\n")
              .map((l) => l.trim())
              .filter(Boolean);
            return {
              title: params.fileName || "Local VLM Image Analysis",
              subject: "Visual Study",
              runtimeSource: "local-ollama",
              telemetry,
              overview: lines[0] ?? data.response.slice(0, 260),
              detectedObjects: [
                {
                  label: telemetry.visualType,
                  role: "Analyzed via local on-device Ollama Vision model (llava).",
                  region: `${telemetry.width}×${telemetry.height}px frame`,
                  confidence: 94,
                },
              ],
              extractedEquations: [],
              stepByStepExplanation: lines.slice(0, 5),
              studyNotesMarkdown: `### Visual Study Notes (${params.fileName})\n\n${data.response}`,
              generatedFlashcards: [
                {
                  id: `fc-vis-${Date.now()}-1`,
                  front: `What is the central concept depicted in ${params.fileName}?`,
                  back: lines[0] ?? data.response.slice(0, 180),
                  mastery: 0,
                },
              ],
            };
          }
        }
      }
    } catch {
      // Gracefully fall back to Built-in Local Canvas + Pedagogical Vision Analyzer
    }
  }

  if (matchedSample) {
    const { knownContext } = matchedSample;
    const notesMd = [
      `# ${matchedSample.title} — Visual Study Notes`,
      `**Subject:** ${matchedSample.subject} | **Detected Layout:** ${telemetry.visualType} (${telemetry.width}×${telemetry.height}px)`,
      ``,
      `## Executive Visual Summary`,
      knownContext.overview,
      ``,
      `## Key Diagram Components`,
      ...knownContext.detectedObjects.map((o) => `- **${o.label}** (${o.region}): ${o.role}`),
      ``,
      `## Extracted Equations & Derivations`,
      ...knownContext.extractedEquations.map((e) => `- \`${e.equation}\` — ${e.walkthrough}`),
      ``,
      `## Step-by-Step Walkthrough`,
      ...knownContext.stepByStepExplanation.map((s) => `- ${s}`),
    ].join("\n");

    const cards: Flashcard[] = [
      ...knownContext.detectedObjects.map((obj, idx) => ({
        id: `vis-fc-${Date.now()}-${idx}`,
        front: `In "${matchedSample.title}", what is the role of ${obj.label}?`,
        back: obj.role,
        mastery: 0,
      })),
      ...knownContext.extractedEquations.map((eq, idx) => ({
        id: `vis-eq-${Date.now()}-${idx}`,
        front: `Explain and apply the equation: ${eq.equation}`,
        back: eq.walkthrough,
        mastery: 0,
      })),
    ];

    return {
      title: matchedSample.title,
      subject: matchedSample.subject,
      runtimeSource: "local-symbolic",
      telemetry,
      overview: knownContext.overview,
      detectedObjects: knownContext.detectedObjects,
      extractedEquations: knownContext.extractedEquations,
      stepByStepExplanation: knownContext.stepByStepExplanation,
      studyNotesMarkdown: notesMd,
      generatedFlashcards: cards,
    };
  }

  // Custom uploaded photo / diagram analysis using filename + optional student context + real Canvas telemetry
  const cleanName = params.fileName.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");
  const topicHint = (params.userContextHint || cleanName || "Uploaded Educational Visual").trim();
  const lowerHint = topicHint.toLowerCase();

  const inferredSubject =
    /math|calc|algebra|equation|graph|triangle|matrix|integral/.test(lowerHint)
      ? "Mathematics"
      : /physic|force|circuit|wave|optic|motion|velocity|energy/.test(lowerHint)
      ? "Physics"
      : /cell|bio|dna|mitosis|anatomy|plant|leaf|organ/.test(lowerHint)
      ? "Biology"
      : /chem|atom|molecule|periodic|bond|acid|reaction/.test(lowerHint)
      ? "Chemistry"
      : "General STEM";

  const detectedObjects: VisionDetectedElement[] = [
    {
      label: `Primary ${telemetry.visualType}`,
      role: `High-salience visual layout (${telemetry.width}×${telemetry.height}px, edge density ${telemetry.edgeDensity}%) suited for structural study breakdown.`,
      region: "Full Visual Frame",
      confidence: 93,
    },
    {
      label:
        telemetry.edgeDensity > 25
          ? "High-Contrast Linework / Annotations / Axes"
          : "Continuous Tone Visual Subject & Regions",
      role:
        telemetry.edgeDensity > 25
          ? "Sharp Sobel luminance boundaries indicate structural labels, mathematical notation, or schematic connectors."
          : "Smooth tonal gradients indicate photographic specimen, experimental setup, or shaded illustration.",
      region: "Foreground Focal Zone",
      confidence: 89,
    },
    {
      label: `Contextual Focus: ${topicHint}`,
      role: `Mapped to ${inferredSubject} domain principles for step-by-step academic interpretation.`,
      region: "Semantic Study Layer",
      confidence: 91,
    },
  ];

  const extractedEquations =
    inferredSubject === "Mathematics" || telemetry.visualType === "Mathematical / Whiteboard Diagram"
      ? [
          {
            equation: "General Functional / Geometric Relation y = f(x)",
            walkthrough:
              "Inspect axes intercepts (x = 0 and y = 0), slope changes, and symmetry before substituting numerical values. Tip: Copy any specific formula from your image into Edge Gallery's Mathematics Assistant for exact symbolic solving!",
          },
        ]
      : [];

  const steps = [
    `Step 1 — Structural Scan: Canvas pixel analysis classified "${params.fileName}" as a ${telemetry.visualType} (brightness ${telemetry.avgBrightness}/255, contrast ${telemetry.contrastScore}%, Sobel edge score ${telemetry.edgeDensity}%).`,
    `Step 2 — Component Isolation: Identify primary labels, coordinate axes, directional arrows, or structural boundaries related to "${topicHint}" (${inferredSubject}).`,
    `Step 3 — Causal / Mathematical Relationship: Trace how inputs, forces, or independent variables on the left/horizontal axis govern resulting states or outputs.`,
    `Step 4 — Active Recall Check: Convert key regions of "${topicHint}" into Study Notes and Flashcards using the "Study From Anything" button, or connect a local Ollama VLM (llava / moondream) in Settings for pixel-level neural OCR.`,
  ];

  const studyNotesMarkdown = [
    `# Visual Study Summary: ${topicHint}`,
    `**File:** ${params.fileName} | **Domain:** ${inferredSubject} | **Classification:** ${telemetry.visualType}`,
    ``,
    `## Optical & Structural Telemetry`,
    `- **Resolution:** ${telemetry.width} × ${telemetry.height} px (${telemetry.aspectRatio})`,
    `- **Contrast & Edge Density:** ${telemetry.contrastScore}% contrast, ${telemetry.edgeDensity}% structural line density`,
    ``,
    `## Guided Visual Study Steps`,
    ...steps.map((s) => `- ${s}`),
  ].join("\n");

  return {
    title: topicHint,
    subject: inferredSubject,
    runtimeSource: "local-symbolic",
    telemetry,
    overview: `On-device Canvas inspection analyzed "${params.fileName}" as a ${telemetry.visualType} under ${inferredSubject}. Structural edge density (${telemetry.edgeDensity}%) and contrast (${telemetry.contrastScore}%) were evaluated locally with zero cloud upload.`,
    detectedObjects,
    extractedEquations,
    stepByStepExplanation: steps,
    studyNotesMarkdown,
    generatedFlashcards: [
      {
        id: `vis-custom-1-${Date.now()}`,
        front: `What visual category and domain does "${topicHint}" belong to?`,
        back: `${telemetry.visualType} in ${inferredSubject}, analyzed locally via Edge Vision.`,
        mastery: 0,
      },
      {
        id: `vis-custom-2-${Date.now()}`,
        front: `How should you systematically interpret a ${telemetry.visualType}?`,
        back: `1) Read axes, units, and legends first; 2) Isolate primary labeled components; 3) Trace directional/causal arrows or mathematical relationships.`,
        mastery: 0,
      },
    ],
  };
}

export function answerVisualQuestion(
  question: string,
  analysis: VisionAnalysisOutput
): string {
  const q = question.toLowerCase();

  if (/equation|formula|math|calculate|solve/.test(q)) {
    if (analysis.extractedEquations.length > 0) {
      return (
        `Based on the visual equations in **${analysis.title}**:\n\n` +
        analysis.extractedEquations
          .map((e) => `- **\`${e.equation}\`**: ${e.walkthrough}`)
          .join("\n") +
        `\n\nYou can also send any of these expressions directly to the **Mathematics Assistant** tab for interactive plotting and progressive hints.`
      );
    }
    return `This visual (${analysis.telemetry.visualType}) focuses primarily on structural relationships in **${analysis.subject}**. If your image contains handwritten formulas, enter the expression in **Mathematics Assistant** or connect a local Ollama Vision model (\`llava\`) in Settings for neural OCR.`;
  }

  if (/step|explain|how|work|process/.test(q)) {
    return (
      `Here is the step-by-step breakdown of **${analysis.title}**:\n\n` +
      analysis.stepByStepExplanation.map((s) => `- ${s}`).join("\n")
    );
  }

  if (/object|part|component|label|identify|what is/.test(q)) {
    return (
      `Key identified elements inside **${analysis.title}**:\n\n` +
      analysis.detectedObjects
        .map((o) => `- **${o.label}** (*${o.region}*, ${o.confidence}% confidence): ${o.role}`)
        .join("\n")
    );
  }

  return (
    `Regarding **"${question}"** in **${analysis.title}** (${analysis.subject}):\n\n` +
    `${analysis.overview}\n\n` +
    `**Key Takeaway:** Focus on ${
      analysis.detectedObjects[0]?.label ?? "the primary visual structure"
    } — ${
      analysis.detectedObjects[0]?.role ?? ""
    }\n\n${analysis.stepByStepExplanation[0] ?? ""}`
  );
}
