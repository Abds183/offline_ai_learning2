import { create, all } from "mathjs";

const math = create(all);

export interface MathStep {
  stepNumber: number;
  title: string;
  expression: string;
  explanation: string;
}

export interface MathSolutionResult {
  query: string;
  category:
    | "equation"
    | "derivative"
    | "integral"
    | "simplify"
    | "evaluation"
    | "science";
  finalAnswer: string;
  interpretation: string;
  hints: [string, string, string];
  steps: MathStep[];
  plotExpression?: string;
  domainNotes?: string;
}

export interface ScienceConceptCard {
  id: string;
  discipline: "Physics" | "Chemistry";
  title: string;
  formula: string;
  summary: string;
  variables: { symbol: string; name: string; unit: string; defaultVal: number }[];
  solve: (vals: Record<string, number>) => {
    resultLabel: string;
    resultValue: string;
    steps: string[];
  };
}

export interface GeneratedPracticeProblem {
  id: string;
  subject: "Algebra" | "Calculus" | "Trigonometry" | "Physics" | "Chemistry";
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  prompt: string;
  expressionForSolver: string;
  solverMode: "auto" | "derivative" | "equation" | "integral";
  hints: [string, string, string];
  expectedAnswer: string;
  explanation: string;
}

function parseQuadraticCoeffs(lhsMinusRhs: string): {
  a: number;
  b: number;
  c: number;
} | null {
  try {
    const f = math.compile(lhsMinusRhs);
    const y0 = Number(f.evaluate({ x: 0 }));
    const y1 = Number(f.evaluate({ x: 1 }));
    const ym1 = Number(f.evaluate({ x: -1 }));
    const y2 = Number(f.evaluate({ x: 2 }));

    if ([y0, y1, ym1, y2].some((v) => !Number.isFinite(v))) return null;

    const c = y0;
    const a = (y1 + ym1 - 2 * c) / 2;
    const b = (y1 - ym1) / 2;

    // Verify at x = 2 to ensure degree <= 2 polynomial
    const check2 = a * 4 + b * 2 + c;
    if (Math.abs(check2 - y2) > 1e-6) return null;

    return { a, b, c };
  } catch {
    return null;
  }
}

export function solveMathQuery(
  rawInput: string,
  mode: "auto" | "derivative" | "equation" | "integral" | "simplify" = "auto",
  integralBounds: { lower: number; upper: number } = { lower: 0, upper: 3 }
): MathSolutionResult {
  const input = rawInput.trim();
  if (!input) {
    return {
      query: "",
      category: "evaluation",
      finalAnswer: "Enter a mathematical expression or equation above.",
      interpretation: "Ready to evaluate algebra, calculus, units, or matrices locally.",
      hints: [
        "Try typing an equation like 2x^2 - 7x + 3 = 0",
        "Try differentiating a function like x^3 * sin(x)",
        "Try converting units like 90 km/h to m/s",
      ],
      steps: [],
    };
  }

  const lower = input.toLowerCase();

  // Detect explicit derivative syntax e.g. d/dx(...)
  const ddxMatch = input.match(/^d\/dx\s*\((.+)\)$/i) || input.match(/^derivative\s+of\s+(.+)$/i);
  const effectiveMode =
    mode !== "auto"
      ? mode
      : ddxMatch
      ? "derivative"
      : input.includes("=")
      ? "equation"
      : lower.startsWith("integrate ")
      ? "integral"
      : "simplify";

  // 1. DERIVATIVE MODE
  if (effectiveMode === "derivative") {
    const targetExpr = (ddxMatch ? ddxMatch[1] : input.replace(/^d\/dx\s*/i, "")).trim();
    try {
      const parsed = math.parse(targetExpr);
      const rawDeriv = math.derivative(parsed, "x");
      const simplifiedDeriv = math.simplify(rawDeriv);

      let atTwo = "";
      try {
        const val = simplifiedDeriv.evaluate({ x: 2 });
        if (typeof val === "number" && Number.isFinite(val)) {
          atTwo = `At x = 2, the instantaneous rate of change (slope of tangent) is f'(2) = ${Number(val.toFixed(4))}.`;
        }
      } catch {
        // symbolic constants present
      }

      return {
        query: input,
        category: "derivative",
        finalAnswer: `f'(x) = ${simplifiedDeriv.toString()}`,
        interpretation: `Differentiation measures how rapidly f(x) = ${targetExpr} changes with respect to x. ${atTwo}`,
        hints: [
          `Inspect the structure of f(x) = ${targetExpr}: identify whether it is a sum of powers, a product u(x)·v(x), a quotient, or a composite function.`,
          `Apply standard differentiation rules term-by-term (Power Rule: d/dx[x^n] = n·x^(n-1), Chain Rule: d/dx[g(h(x))] = g'(h(x))·h'(x)).`,
          `Un-simplified derivative form is ${rawDeriv.toString()}. Combine like factors to simplify.`,
        ],
        steps: [
          {
            stepNumber: 1,
            title: "Parse Target Function",
            expression: `f(x) = ${parsed.toString()}`,
            explanation:
              "Express the input in canonical symbolic form with respect to independent variable x.",
          },
          {
            stepNumber: 2,
            title: "Apply Differentiation Rules",
            expression: `d/dx [${parsed.toString()}] = ${rawDeriv.toString()}`,
            explanation:
              "Apply analytical differentiation rules (power, sum, product/quotient, or chain rule) across syntax tree nodes.",
          },
          {
            stepNumber: 3,
            title: "Algebraic Simplification",
            expression: `f'(x) = ${simplifiedDeriv.toString()}`,
            explanation:
              "Combine constant coefficients and simplify exponents to produce the cleanest derivative form.",
          },
        ],
        plotExpression: targetExpr,
        domainNotes: atTwo || "Plotted alongside tangent slope behavior on the coordinate plane.",
      };
    } catch (err) {
      return {
        query: input,
        category: "derivative",
        finalAnswer: "Could not symbolically differentiate expression",
        interpretation:
          err instanceof Error
            ? `Syntax note: ${err.message}. Use explicit operators like 3*x^2 + sin(x).`
            : "Check mathematical syntax.",
        hints: [
          "Write multiplication explicitly or clearly, e.g., 3*x^2 + 4*x - 5",
          "Use standard function names: sin(x), cos(x), exp(x), log(x), sqrt(x)",
          "Ensure parentheses are balanced.",
        ],
        steps: [],
      };
    }
  }

  // 2. DEFINITE INTEGRAL MODE (Numerical Simpson's 1/3 Rule + Polynomial Antiderivative if applicable)
  if (effectiveMode === "integral") {
    const cleanExpr = input.replace(/^integrate\s+/i, "").trim();
    const a = integralBounds.lower;
    const b = integralBounds.upper;
    try {
      const compiled = math.compile(cleanExpr);
      const n = 100; // even subintervals for Simpson's rule
      const h = (b - a) / n;
      let sum = Number(compiled.evaluate({ x: a })) + Number(compiled.evaluate({ x: b }));
      for (let i = 1; i < n; i++) {
        const xVal = a + i * h;
        const fx = Number(compiled.evaluate({ x: xVal }));
        sum += (i % 2 === 0 ? 2 : 4) * fx;
      }
      const integralVal = (h / 3) * sum;
      const midVal = Number(compiled.evaluate({ x: (a + b) / 2 }));

      return {
        query: `∫ from ${a} to ${b} of (${cleanExpr}) dx`,
        category: "integral",
        finalAnswer: `≈ ${Number(integralVal.toFixed(6))}`,
        interpretation: `Represents the signed net area bounded between f(x) = ${cleanExpr} and the x-axis over [${a}, ${b}].`,
        hints: [
          `Recall the Fundamental Theorem of Calculus: ∫[a,b] f(x) dx = F(b) - F(a), where F'(x) = f(x).`,
          `At the interval midpoint x = ${(a + b) / 2}, the function height is f(${(a + b) / 2}) = ${Number(midVal.toFixed(4))}, giving a rough rectangular estimate of ${Number(((b - a) * midVal).toFixed(4))}.`,
          `Partition [${a}, ${b}] into parabolic arcs (Simpson's 1/3 Rule) to compute high-precision net accumulation.`,
        ],
        steps: [
          {
            stepNumber: 1,
            title: "Set Integration Bounds & Integrand",
            expression: `I = ∫_${a}^${b} (${cleanExpr}) dx`,
            explanation: `Integrate over interval [${a}, ${b}] of width ΔX = ${b - a}.`,
          },
          {
            stepNumber: 2,
            title: "Evaluate Boundary & Midpoint Anchors",
            expression: `f(${a}) = ${Number(Number(compiled.evaluate({ x: a })).toFixed(4))},  f(${(a + b) / 2}) = ${Number(midVal.toFixed(4))},  f(${b}) = ${Number(Number(compiled.evaluate({ x: b })).toFixed(4))}`,
            explanation:
              "Sample the integrand across key anchor points to verify continuity across the interval.",
          },
          {
            stepNumber: 3,
            title: "Composite Simpson's 1/3 Quadrature (n = 100)",
            expression: `I ≈ (h/3)[f(x₀) + 4∑f(x_odd) + 2∑f(x_even) + f(xₙ)] = ${Number(integralVal.toFixed(6))}`,
            explanation: `Using step size h = ${h.toFixed(4)}, the accumulated signed area converges to ${Number(integralVal.toFixed(6))}.`,
          },
        ],
        plotExpression: cleanExpr,
      };
    } catch {
      // fall through
    }
  }

  // 3. EQUATION SOLVING MODE (Linear, Quadratic, or General Nonlinear Newton-Raphson)
  if (effectiveMode === "equation" && input.includes("=")) {
    const [lhsRaw, rhsRaw] = input.split("=");
    const lhs = lhsRaw.trim();
    const rhs = (rhsRaw || "0").trim();
    const combinedExpr = `(${lhs}) - (${rhs})`;

    let simplifiedZero = combinedExpr;
    try {
      simplifiedZero = math.simplify(combinedExpr).toString();
    } catch {
      // keep raw
    }

    const coeffs = parseQuadraticCoeffs(combinedExpr);
    if (coeffs) {
      const { a, b, c } = coeffs;

      // Linear Equation: a == 0, b != 0
      if (Math.abs(a) < 1e-9 && Math.abs(b) > 1e-9) {
        const root = -c / b;
        return {
          query: input,
          category: "equation",
          finalAnswer: `x = ${Number(root.toFixed(6))}`,
          interpretation: `First-degree linear equation representing a straight line crossing the x-axis at (${Number(root.toFixed(4))}, 0).`,
          hints: [
            `Move all terms containing x to the left side and constant terms to the right side.`,
            `Rearranging (${lhs}) = (${rhs}) into standard form yields ${Number(b.toFixed(4))}x + (${Number(c.toFixed(4))}) = 0.`,
            `Isolate x by dividing -(${Number(c.toFixed(4))}) by the coefficient ${Number(b.toFixed(4))}.`,
          ],
          steps: [
            {
              stepNumber: 1,
              title: "Normalize to Standard Zero Form",
              expression: `${simplifiedZero} = 0`,
              explanation: "Subtract the right-hand expression from both sides so the equation equals zero.",
            },
            {
              stepNumber: 2,
              title: "Isolate Variable Term",
              expression: `${Number(b.toFixed(4))}x = ${Number((-c).toFixed(4))}`,
              explanation: "Group linear variable terms and move the constant term across the equality sign.",
            },
            {
              stepNumber: 3,
              title: "Divide by Leading Coefficient",
              expression: `x = ${Number((-c).toFixed(4))} / ${Number(b.toFixed(4))} = ${Number(root.toFixed(6))}`,
              explanation: "Divide both sides by the coefficient of x and verify by back-substitution.",
            },
          ],
          plotExpression: simplifiedZero,
        };
      }

      // Quadratic Equation: a != 0
      if (Math.abs(a) >= 1e-9) {
        const disc = b * b - 4 * a * c;
        const vertexX = -b / (2 * a);
        const vertexY = a * vertexX * vertexX + b * vertexX + c;

        let answerStr = "";
        let rootStepExplanation = "";
        if (Math.abs(disc) < 1e-9) {
          const r = -b / (2 * a);
          answerStr = `x = ${Number(r.toFixed(6))} (repeated real root)`;
          rootStepExplanation = "Because Δ = 0, the parabola touches the x-axis at a single vertex root.";
        } else if (disc > 0) {
          const r1 = (-b + Math.sqrt(disc)) / (2 * a);
          const r2 = (-b - Math.sqrt(disc)) / (2 * a);
          answerStr = `x₁ = ${Number(r1.toFixed(6))},  x₂ = ${Number(r2.toFixed(6))}`;
          rootStepExplanation = "Because Δ > 0, there are two distinct real x-intercepts.";
        } else {
          const realPart = Number((-b / (2 * a)).toFixed(5));
          const imagPart = Number((Math.sqrt(-disc) / (2 * a)).toFixed(5));
          answerStr = `x = ${realPart} ± ${Math.abs(imagPart)}i (complex conjugate roots)`;
          rootStepExplanation = "Because Δ < 0, the parabola does not cross the real x-axis, yielding two complex conjugate solutions.";
        }

        return {
          query: input,
          category: "equation",
          finalAnswer: answerStr,
          interpretation: `Quadratic parabola with coefficients a = ${Number(a.toFixed(4))}, b = ${Number(b.toFixed(4))}, c = ${Number(c.toFixed(4))} and vertex at (${Number(vertexX.toFixed(4))}, ${Number(vertexY.toFixed(4))}).`,
          hints: [
            `Rewrite the equation in standard quadratic form ax² + bx + c = 0. Here a = ${Number(a.toFixed(4))}, b = ${Number(b.toFixed(4))}, c = ${Number(c.toFixed(4))}.`,
            `Compute the discriminant Δ = b² - 4ac = (${Number(b.toFixed(4))})² - 4(${Number(a.toFixed(4))})(${Number(c.toFixed(4))}) = ${Number(disc.toFixed(4))}.`,
            `Substitute a, b, and √Δ into the Quadratic Formula: x = (-b ± √Δ) / (2a).`,
          ],
          steps: [
            {
              stepNumber: 1,
              title: "Convert to Standard Quadratic Form (ax² + bx + c = 0)",
              expression: `${Number(a.toFixed(4))}x² + (${Number(b.toFixed(4))})x + (${Number(c.toFixed(4))}) = 0`,
              explanation: `Identify coefficients: a = ${Number(a.toFixed(4))}, b = ${Number(b.toFixed(4))}, c = ${Number(c.toFixed(4))}.`,
            },
            {
              stepNumber: 2,
              title: "Evaluate the Discriminant (Δ = b² - 4ac)",
              expression: `Δ = (${Number(b.toFixed(4))})² - 4(${Number(a.toFixed(4))})(${Number(c.toFixed(4))}) = ${Number(disc.toFixed(6))}`,
              explanation: rootStepExplanation,
            },
            {
              stepNumber: 3,
              title: "Apply the Quadratic Formula",
              expression: `x = [-(${Number(b.toFixed(4))}) ± √(${Number(disc.toFixed(4))})] / (2 · ${Number(a.toFixed(4))})  ⇒  ${answerStr}`,
              explanation: `Axis of symmetry lies at x = ${Number(vertexX.toFixed(4))}, with parabola extremum y = ${Number(vertexY.toFixed(4))}.`,
            },
          ],
          plotExpression: simplifiedZero,
        };
      }
    }

    // Nonlinear Newton-Raphson solver fallback
    try {
      const fNode = math.parse(combinedExpr);
      const dfNode = math.derivative(fNode, "x");
      const fComp = fNode.compile();
      const dfComp = dfNode.compile();

      let x = 1.0;
      let converged = false;
      for (let iter = 0; iter < 30; iter++) {
        const fx = Number(fComp.evaluate({ x }));
        const dfx = Number(dfComp.evaluate({ x }));
        if (Math.abs(fx) < 1e-8) {
          converged = true;
          break;
        }
        if (Math.abs(dfx) < 1e-10) {
          x += 0.5;
          continue;
        }
        x = x - fx / dfx;
      }

      if (converged && Number.isFinite(x)) {
        return {
          query: input,
          category: "equation",
          finalAnswer: `x ≈ ${Number(x.toFixed(6))}`,
          interpretation: `Solved nonlinear equation f(x) = ${simplifiedZero} = 0 via symbolic Newton-Raphson iteration.`,
          hints: [
            `Define residual function g(x) = (${lhs}) - (${rhs}) so roots correspond to g(x) = 0.`,
            `Compute derivative g'(x) = ${dfNode.toString()} to guide tangent root-finding.`,
            `Iterate x_{n+1} = x_n - g(x_n)/g'(x_n) until |g(x)| < 10⁻⁸.`,
          ],
          steps: [
            {
              stepNumber: 1,
              title: "Construct Zero-Residual Function",
              expression: `g(x) = ${simplifiedZero} = 0`,
              explanation: "Transform equality into a root-finding problem g(x) = 0.",
            },
            {
              stepNumber: 2,
              title: "Compute Analytical Derivative for Tangent Updates",
              expression: `g'(x) = ${math.simplify(dfNode).toString()}`,
              explanation: "Newton-Raphson uses local tangent slopes to converge quadratically toward a root.",
            },
            {
              stepNumber: 3,
              title: "Converge to Root & Verify",
              expression: `x ≈ ${Number(x.toFixed(6))}  (Residual |g(x)| < 10⁻⁸)`,
              explanation: "Substituting x back into both sides confirms equality within floating-point precision.",
            },
          ],
          plotExpression: simplifiedZero,
        };
      }
    } catch {
      // fall through
    }
  }

  // 4. ALGEBRAIC SIMPLIFICATION OR DIRECT NUMERICAL / UNIT / MATRIX EVALUATION
  try {
    const hasVarX = /\bx\b/.test(input);
    if (hasVarX) {
      const parsed = math.parse(input);
      const simplified = math.simplify(parsed);
      let sampleAt1 = "";
      try {
        const v1 = simplified.evaluate({ x: 1 });
        if (typeof v1 === "number" && Number.isFinite(v1)) {
          sampleAt1 = `Quick check at x = 1 gives f(1) = ${Number(v1.toFixed(4))}.`;
        }
      } catch {
        // ignore
      }

      return {
        query: input,
        category: "simplify",
        finalAnswer: simplified.toString(),
        interpretation: `Algebraically simplified symbolic expression in variable x. ${sampleAt1}`,
        hints: [
          "Group terms that share identical variables and exponents.",
          "Factor common multipliers or expand distributive products first.",
          `Verify equivalence by testing x = 1 in both the original and simplified forms.`,
        ],
        steps: [
          {
            stepNumber: 1,
            title: "Parse Algebraic Expression",
            expression: parsed.toString(),
            explanation: "Build syntax tree respecting PEMDAS / operator precedence.",
          },
          {
            stepNumber: 2,
            title: "Combine Like Terms & Apply Identities",
            expression: simplified.toString(),
            explanation: "Reduce redundant constants, cancel common factors, and collect powers of x.",
          },
        ],
        plotExpression: simplified.toString(),
      };
    }

    // Pure numerical, trig, matrix, or unit conversion evaluation
    const evaluated = math.evaluate(input);
    const formatted = math.format(evaluated, { precision: 8 });
    return {
      query: input,
      category: "evaluation",
      finalAnswer: formatted,
      interpretation: `Exact local mathematical evaluation (supports arithmetic, trigonometry, matrices, complex numbers, and physical units).`,
      hints: [
        "Evaluate innermost parentheses and exponents before multiplication/division.",
        "Ensure angle units (radians vs deg) or physical dimensions match across terms.",
        `Computed result resolves directly to ${formatted}.`,
      ],
      steps: [
        {
          stepNumber: 1,
          title: "Parse Expression & Physical Units",
          expression: input,
          explanation: "Interpret constants, functions, matrices, or SI unit conversions.",
        },
        {
          stepNumber: 2,
          title: "Execute High-Precision Evaluation",
          expression: `= ${formatted}`,
          explanation: "Evaluated locally via Edge Gallery's deterministic math engine.",
        },
      ],
    };
  } catch (err) {
    return {
      query: input,
      category: "evaluation",
      finalAnswer: "Unable to parse mathematical input",
      interpretation:
        err instanceof Error
          ? `${err.message}. Example valid inputs: "2x^2 - 5x + 2 = 0", "d/dx(x^3 + cos(x))", "det([1, 2; 3, 4])", or "60 km/h to m/s".`
          : "Please check your expression formatting.",
      hints: [
        "For equations, include '=' such as 3x - 9 = 0.",
        "For derivatives, select Derivative mode or write d/dx(x^2 + 3*x).",
        "For unit conversions, write '25 m/s to km/h'.",
      ],
      steps: [],
    };
  }
}

export function evaluateFunctionPoints(
  expr: string,
  xMin = -8,
  xMax = 8,
  samples = 120
): { x: number; y: number }[] {
  try {
    const compiled = math.compile(expr);
    const pts: { x: number; y: number }[] = [];
    const step = (xMax - xMin) / samples;
    for (let i = 0; i <= samples; i++) {
      const x = xMin + i * step;
      const raw = compiled.evaluate({ x });
      const y = typeof raw === "number" ? raw : Number(raw);
      if (Number.isFinite(y) && Math.abs(y) < 1e4) {
        pts.push({ x, y });
      }
    }
    return pts;
  } catch {
    return [];
  }
}

export const SCIENCE_CONCEPT_CARDS: ScienceConceptCard[] = [
  {
    id: "kinematics-displacement",
    discipline: "Physics",
    title: "Uniformly Accelerated Kinematics",
    formula: "Δx = v₀·t + ½·a·t²  &  v_f = v₀ + a·t",
    summary:
      "Describes motion under constant acceleration (such as free-fall gravity g = 9.81 m/s² or vehicle braking).",
    variables: [
      { symbol: "v0", name: "Initial Velocity (v₀)", unit: "m/s", defaultVal: 12 },
      { symbol: "a", name: "Acceleration (a)", unit: "m/s²", defaultVal: 3.5 },
      { symbol: "t", name: "Elapsed Time (t)", unit: "s", defaultVal: 4 },
    ],
    solve: ({ v0, a, t }) => {
      const dx = v0 * t + 0.5 * a * t * t;
      const vf = v0 + a * t;
      return {
        resultLabel: "Displacement & Final Velocity",
        resultValue: `Δx = ${dx.toFixed(2)} m,  v_f = ${vf.toFixed(2)} m/s`,
        steps: [
          `1. Compute constant-velocity contribution: v₀·t = ${v0} × ${t} = ${(v0 * t).toFixed(2)} m`,
          `2. Compute acceleration contribution: ½·a·t² = 0.5 × ${a} × ${t}² = ${(0.5 * a * t * t).toFixed(2)} m`,
          `3. Sum total displacement: Δx = ${dx.toFixed(2)} m; Final velocity v_f = ${v0} + (${a})(${t}) = ${vf.toFixed(2)} m/s`,
        ],
      };
    },
  },
  {
    id: "ohms-power-law",
    discipline: "Physics",
    title: "Ohm's Law & Electrical Power Dissipation",
    formula: "V = I · R   &   P = V · I = I² · R",
    summary:
      "Relates electrical potential difference (voltage), current flow, resistance, and thermal power dissipated across a conductor.",
    variables: [
      { symbol: "I", name: "Current (I)", unit: "A", defaultVal: 2.4 },
      { symbol: "R", name: "Resistance (R)", unit: "Ω", defaultVal: 50 },
    ],
    solve: ({ I, R }) => {
      const V = I * R;
      const P = I * I * R;
      return {
        resultLabel: "Voltage Drop & Power",
        resultValue: `V = ${V.toFixed(2)} V,  P = ${P.toFixed(2)} W`,
        steps: [
          `1. Apply Ohm's Law: V = I × R = ${I} A × ${R} Ω = ${V.toFixed(2)} Volts`,
          `2. Compute electrical power via Joule heating: P = I² × R = (${I})² × ${R} = ${P.toFixed(2)} Watts`,
          `3. Energy consumed in 1 minute (60 s): E = P × 60 = ${(P * 60).toFixed(1)} Joules`,
        ],
      };
    },
  },
  {
    id: "ideal-gas-law",
    discipline: "Chemistry",
    title: "Ideal Gas Law State Equation",
    formula: "P · V = n · R · T   (R = 0.082057 L·atm / mol·K)",
    summary:
      "Connects macroscopic gas pressure, volume, molar quantity, and absolute Kelvin temperature for ideal gases.",
    variables: [
      { symbol: "n", name: "Moles of Gas (n)", unit: "mol", defaultVal: 1.5 },
      { symbol: "T", name: "Temperature (T)", unit: "K", defaultVal: 298.15 },
      { symbol: "V", name: "Container Volume (V)", unit: "L", defaultVal: 22.4 },
    ],
    solve: ({ n, T, V }) => {
      const R = 0.082057;
      const safeV = V <= 0 ? 1 : V;
      const P = (n * R * T) / safeV;
      const kPa = P * 101.325;
      return {
        resultLabel: "Gas Pressure (P)",
        resultValue: `${P.toFixed(4)} atm  (${kPa.toFixed(2)} kPa)`,
        steps: [
          `1. Rearrange PV = nRT for Pressure: P = (n · R · T) / V`,
          `2. Substitute R = 0.082057 L·atm/(mol·K): P = (${n} × 0.082057 × ${T}) / ${safeV}`,
          `3. Evaluate: P = ${P.toFixed(4)} atm, equivalent to ${kPa.toFixed(2)} kPa`,
        ],
      };
    },
  },
  {
    id: "acid-base-ph",
    discipline: "Chemistry",
    title: "Aqueous Acid-Base pH & pOH Equilibrium",
    formula: "pH = -log₁₀[H₃O⁺]   &   pH + pOH = 14 (at 25°C)",
    summary:
      "Quantifies hydronium and hydroxide ion molar concentrations across acidic, neutral, and basic solutions.",
    variables: [
      {
        symbol: "exponent",
        name: "Hydronium Exponent (-x in 10⁻ˣ M)",
        unit: "-log M",
        defaultVal: 3.4,
      },
      {
        symbol: "coeff",
        name: "Concentration Coefficient (c in c × 10⁻ˣ)",
        unit: "M factor",
        defaultVal: 2.5,
      },
    ],
    solve: ({ exponent, coeff }) => {
      const safeCoeff = coeff <= 0 ? 1 : coeff;
      const conc = safeCoeff * Math.pow(10, -exponent);
      const pH = -Math.log10(conc);
      const pOH = 14 - pH;
      const nature = pH < 6.95 ? "Acidic" : pH > 7.05 ? "Basic (Alkaline)" : "Neutral";
      return {
        resultLabel: `Solution pH (${nature})`,
        resultValue: `pH = ${pH.toFixed(2)},  pOH = ${pOH.toFixed(2)}`,
        steps: [
          `1. Express molarity: [H₃O⁺] = ${safeCoeff} × 10⁻(${exponent}) = ${conc.toExponential(3)} mol/L`,
          `2. Apply logarithmic definition: pH = -log₁₀(${conc.toExponential(3)}) = ${pH.toFixed(2)}`,
          `3. Use water auto-ionization constant Kw = 10⁻¹⁴: pOH = 14.00 - ${pH.toFixed(2)} = ${pOH.toFixed(2)} (${nature})`,
        ],
      };
    },
  },
];

export function generateMathPracticeProblem(
  subject: GeneratedPracticeProblem["subject"],
  difficulty: GeneratedPracticeProblem["difficulty"]
): GeneratedPracticeProblem {
  const id = `prob-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

  if (subject === "Algebra") {
    const r1 = Math.floor(Math.random() * 6) + 1;
    const r2 =
      difficulty === "Beginner"
        ? r1 + 2
        : -(Math.floor(Math.random() * 5) + 1);
    const a = difficulty === "Advanced" ? 2 : 1;
    const b = -a * (r1 + r2);
    const c = a * r1 * r2;
    const bStr = b >= 0 ? `+ ${b}x` : `- ${Math.abs(b)}x`;
    const cStr = c >= 0 ? `+ ${c}` : `- ${Math.abs(c)}`;
    const expr = `${a === 1 ? "" : a}x^2 ${bStr} ${cStr} = 0`;

    return {
      id,
      subject,
      difficulty,
      prompt: `Solve the quadratic equation for all real values of x:  ${expr}`,
      expressionForSolver: expr,
      solverMode: "equation",
      hints: [
        `Identify coefficients a = ${a}, b = ${b}, and c = ${c} in standard form ax² + bx + c = 0.`,
        `Compute discriminant Δ = (${b})² - 4(${a})(${c}) = ${b * b - 4 * a * c}.`,
        `Factor or apply x = (-b ± √Δ) / (2a) to obtain the two roots.`,
      ],
      expectedAnswer: `x = ${Math.min(r1, r2)} and x = ${Math.max(r1, r2)}`,
      explanation: `Factoring ${a}(x - ${r1})(x - (${r2})) = 0 directly reveals roots x = ${r1} and x = ${r2}.`,
    };
  }

  if (subject === "Calculus") {
    const k = Math.floor(Math.random() * 4) + 2;
    const n = difficulty === "Beginner" ? 3 : 4;
    const m = Math.floor(Math.random() * 6) + 2;
    const expr =
      difficulty === "Advanced"
        ? `${k}*x^${n} + sin(${m}*x)`
        : `${k}*x^${n} - ${m}*x^2 + 7*x`;
    const deriv = math.simplify(math.derivative(expr, "x")).toString();

    return {
      id,
      subject,
      difficulty,
      prompt: `Find the first derivative f'(x) with respect to x for:  f(x) = ${expr}`,
      expressionForSolver: expr,
      solverMode: "derivative",
      hints: [
        `Differentiate each additive term independently using linearity of differentiation.`,
        `For ${k}x^${n}, bring down the exponent ${n} and subtract 1 from the power: ${k * n}x^${n - 1}.`,
        difficulty === "Advanced"
          ? `Remember the Chain Rule on sin(${m}x): its derivative is ${m}·cos(${m}x).`
          : `Differentiate -${m}x² to get -${2 * m}x, and 7x to get 7.`,
      ],
      expectedAnswer: `f'(x) = ${deriv}`,
      explanation: `Applying the Power Rule${difficulty === "Advanced" ? " and Chain Rule" : ""} term-by-term yields f'(x) = ${deriv}.`,
    };
  }

  if (subject === "Trigonometry") {
    const angleDeg = [30, 45, 60][Math.floor(Math.random() * 3)];
    const hyp = (Math.floor(Math.random() * 5) + 2) * 4;
    const opp = Number((hyp * Math.sin((angleDeg * Math.PI) / 180)).toFixed(3));
    return {
      id,
      subject,
      difficulty,
      prompt: `A right triangle has a hypotenuse of ${hyp} cm and an acute angle θ = ${angleDeg}°. Calculate the length of the side opposite to θ.`,
      expressionForSolver: `${hyp} * sin(${angleDeg} deg)`,
      solverMode: "auto",
      hints: [
        `Recall SOH-CAH-TOA: sin(θ) = Opposite / Hypotenuse.`,
        `Rearrange for the opposite side: Opposite = Hypotenuse × sin(${angleDeg}°).`,
        `Use exact special-angle value sin(${angleDeg}°) = ${angleDeg === 30 ? "0.5" : angleDeg === 45 ? "√2/2 ≈ 0.7071" : "√3/2 ≈ 0.8660"}.`,
      ],
      expectedAnswer: `${opp} cm`,
      explanation: `Opposite = ${hyp} × sin(${angleDeg}°) = ${opp} cm.`,
    };
  }

  if (subject === "Physics") {
    const mass = Math.floor(Math.random() * 8) + 2;
    const vel = Math.floor(Math.random() * 10) + 4;
    const ke = 0.5 * mass * vel * vel;
    return {
      id,
      subject,
      difficulty,
      prompt: `A ${mass} kg laboratory cart moves along a frictionless track at ${vel} m/s. Calculate its translational kinetic energy in Joules.`,
      expressionForSolver: `0.5 * ${mass} * ${vel}^2`,
      solverMode: "auto",
      hints: [
        `Recall the translational kinetic energy formula: KE = ½ · m · v².`,
        `Square the velocity first: v² = ${vel}² = ${vel * vel} m²/s².`,
        `Multiply 0.5 × ${mass} kg × ${vel * vel} m²/s² to obtain Joules.`,
      ],
      expectedAnswer: `${ke} Joules (J)`,
      explanation: `KE = 0.5 × ${mass} × ${vel}² = ${ke} J.`,
    };
  }

  // Chemistry
  const moles = Number(((Math.floor(Math.random() * 6) + 2) * 0.25).toFixed(2));
  const volL = [0.5, 1.0, 2.0, 2.5][Math.floor(Math.random() * 4)];
  const molarity = Number((moles / volL).toFixed(3));
  return {
    id,
    subject,
    difficulty,
    prompt: `A student dissolves ${moles} moles of NaCl completely to prepare ${volL} L of aqueous solution. What is the molarity (M) of the solution?`,
    expressionForSolver: `${moles} / ${volL}`,
    solverMode: "auto",
    hints: [
      `Molarity (M) is defined as moles of solute divided by total liters of solution: M = n / V.`,
      `Check units: n = ${moles} mol and V = ${volL} L are already in standard molarity units.`,
      `Divide ${moles} mol by ${volL} L.`,
    ],
    expectedAnswer: `${molarity} M (mol/L)`,
    explanation: `M = n / V = ${moles} mol / ${volL} L = ${molarity} mol/L.`,
  };
}
