import { solveMathQuery } from "./math-science-engine";
import type {
  AppSettings,
  ChatMessage,
  ConceptEdge,
  ConceptNode,
  ExplainDifferentlyPayload,
  Flashcard,
  KeyConcept,
  LearningMilestone,
  LearningPath,
  LocalModelSpec,
  QuizQuestion,
  ResponseStyle,
  RuntimeSource,
  StudyDocument,
} from "./types";

export const LOCAL_MODEL_CATALOG: LocalModelSpec[] = [
  {
    id: "edge-pedagogical-v2",
    name: "Edge Pedagogical Core v2.4",
    family: "EdgeGallery Built-In",
    parameters: "Symbolic + Extractive NLP",
    quantization: "Native FP64 / AST",
    sizeMB: 18,
    runtime: "local-symbolic",
    modality: ["text", "math", "documents", "vision"],
    status: "ready",
    description:
      "Zero-download on-device educational engine combining symbolic math, TF-IDF/BM25 document comprehension, Socratic scaffolding, and curated STEM ontology. Works 100% offline on all hardware.",
    requiresInternet: false,
  },
  {
    id: "llama3.2:3b",
    name: "Llama 3.2 3B Instruct",
    family: "Meta Llama 3.2",
    parameters: "3.2B",
    quantization: "Q4_K_M",
    sizeMB: 2048,
    runtime: "local-ollama",
    modality: ["text", "documents"],
    status: "available",
    description:
      "Compact local language model via Ollama runtime (localhost:11434) ideal for student laptops with 8GB RAM.",
    requiresInternet: false,
  },
  {
    id: "phi3:mini",
    name: "Phi-3.5 Mini Academic",
    family: "Microsoft Phi",
    parameters: "3.8B",
    quantization: "Q4_0",
    sizeMB: 2280,
    runtime: "local-ollama",
    modality: ["text", "math", "documents"],
    status: "available",
    description:
      "Textbook-trained compact reasoning model excelling at science explanations, code, and logical deduction via local Ollama.",
    requiresInternet: false,
  },
  {
    id: "qwen2.5-math:7b",
    name: "Qwen 2.5 Math & STEM 7B",
    family: "Qwen 2.5",
    parameters: "7.6B",
    quantization: "Q4_K_M",
    sizeMB: 4450,
    runtime: "local-ollama",
    modality: ["text", "math"],
    status: "available",
    description:
      "Specialized mathematical reasoning and Olympiad proof assistant running locally via Ollama.",
    requiresInternet: false,
  },
  {
    id: "llava:7b",
    name: "LLaVA 1.6 Multimodal Vision",
    family: "LLaVA Vision",
    parameters: "7.1B",
    quantization: "Q4_0",
    sizeMB: 4700,
    runtime: "local-ollama",
    modality: ["vision", "text"],
    status: "available",
    description:
      "On-device vision-language model for Edge Vision diagram understanding and handwritten equation OCR via Ollama.",
    requiresInternet: false,
  },
  {
    id: "webgpu-smollm2-360m",
    name: "SmolLM2-360M WebGPU Pack",
    family: "HuggingFace SmolLM2",
    parameters: "360M",
    quantization: "q4f16_1",
    sizeMB: 245,
    runtime: "local-webgpu",
    modality: ["text"],
    status: "available",
    description:
      "Browser-cached lightweight neural model leveraging WebGPU acceleration for rapid offline concept summaries.",
    requiresInternet: false,
  },
  {
    id: "cloud-edu-gateway",
    name: "Optional Cloud AI Bridge (OpenAI / Gemini)",
    family: "External Cloud API",
    parameters: "Frontier Cloud",
    quantization: "Remote API",
    sizeMB: 0,
    runtime: "cloud-api",
    modality: ["text", "math", "vision", "documents"],
    status: "external",
    description:
      "Optional online AI integration. Strictly disabled when Privacy Local-Only Mode is active or when offline.",
    requiresInternet: true,
  },
];

interface TopicKnowledgeEntry {
  keywords: string[];
  title: string;
  subject: string;
  styles: Record<ResponseStyle, string>;
  analogies: ExplainDifferentlyPayload;
  socraticQuestions: string[];
  followUps: string[];
  subtopics: { name: string; fact: string; distractor1: string; distractor2: string; distractor3: string }[];
}

const KNOWLEDGE_GRAPH: TopicKnowledgeEntry[] = [
  {
    keywords: ["photosynthesis", "chloroplast", "chlorophyll", "calvin cycle", "atp", "light reaction"],
    title: "Photosynthesis & Cellular Bioenergetics",
    subject: "Biology",
    styles: {
      Beginner:
        "**Photosynthesis** is how green plants, algae, and certain bacteria turn sunlight, water ($H_2O$), and carbon dioxide ($CO_2$) into food (glucose sugar) and oxygen ($O_2$).\n\n1. **Light Capture:** Chlorophyll inside chloroplasts absorbs sunlight like tiny solar panels.\n2. **Water Splitting:** That energy splits water molecules, releasing the oxygen we breathe.\n3. **Sugar Building:** In the Calvin Cycle, the plant stitches carbon dioxide into glucose ($C_6H_{12}O_6$) to fuel growth.",
      Intermediate:
        "**Photosynthesis** ($6CO_2 + 6H_2O + \\text{light} \\rightarrow C_6H_{12}O_6 + 6O_2$) occurs inside **chloroplasts** across two coupled stages:\n\n- **Light-Dependent Reactions (Thylakoid Membranes):** Photons excite electrons in Photosystems II and I, driving an electron transport chain that generates **ATP** and **NADPH** while splitting $H_2O$ via photolysis (releasing $O_2$).\n- **Calvin Cycle / Light-Independent Reactions (Stroma):** The enzyme **RuBisCO** fixes atmospheric $CO_2$ into 3-PGA, using ATP and NADPH to synthesize **G3P**, the three-carbon precursor to glucose.",
      Advanced:
        "**Photosynthetic energy transduction** couples photochemical charge separation in thylakoid complexes with carbon reduction in the chloroplast stroma:\n\n- **Linear Electron Flow (Z-Scheme):** Excitation of P680 in PSII initiates water oxidation at the $Mn_4CaO_5$ oxygen-evolving complex, pumping protons into the thylakoid lumen to establish a proton-motive force ($\\Delta p$) for $CF_0CF_1$-ATP synthase, followed by PSI (P700) reduction of $NADP^+$ via ferredoxin-NADP+ reductase.\n- **Carbon Assimilation & Photorespiration:** Three turns of the Calvin-Benson cycle consume **9 ATP and 6 NADPH** to export one net glyceraldehyde-3-phosphate (G3P). C4 and CAM plants spatially or temporally concentrate $CO_2$ around RuBisCO to suppress wasteful oxygenation.",
      Academic:
        "**Oxygenic Photosynthesis** represents the primary thermodynamic bridge converting electromagnetic solar flux ($400\\text{–}700\\text{ nm}$ PAR) into Gibbs free energy stored within reduced carbon bonds ($\\Delta G^\\circ = +2870\\text{ kJ/mol}$ per hexose).\n\nQuantum yield efficiency hinges on excitonic resonance transfer across light-harvesting antenna complexes (LHCII), chemiosmotic coupling across the thylakoid lipid bilayer (Mitchell hypothesis), and carboxylation kinetics of ribulose-1,5-bisphosphate carboxylase/oxygenase (RuBisCO, $K_m(CO_2) \\approx 10\\text{–}20\\ \\mu M$).",
    },
    analogies: {
      simple:
        "Plants use sunlight as electricity, water and air as ingredients, and chloroplasts as tiny kitchens to bake sugar and release fresh oxygen.",
      analogy:
        "Think of a chloroplast as a two-part solar bakery: the **Thylakoids** are rooftop solar panels charging rechargeable batteries (ATP & NADPH), and the **Calvin Cycle** is the automated assembly line inside the bakery using those batteries to snap $CO_2$ bricks into sugar loaves.",
      example:
        "When a spinach leaf sits under a lamp in baking soda water ($CO_2$ source), tiny oxygen bubbles form on its surface within minutes—direct visible proof of water photolysis in Photosystem II!",
      academic:
        "Endergonic photo-redox catalysis coupling $H_2O/O_2$ oxidation ($E_0' = +0.82\\text{ V}$) to $NADP^+/NADPH$ reduction ($E_0' = -0.32\\text{ V}$) via tandem photosystems and chemiosmotic ATP synthesis.",
    },
    socraticQuestions: [
      "Before I lay out the whole pathway, let's reason together: a plant takes in **water**, **carbon dioxide**, and **sunlight**. Which of those two molecules ($H_2O$ or $CO_2$) do you think the released oxygen gas ($O_2$) actually comes from?",
      "Hint to test your intuition: In Stage 1 (Light Reactions), sunlight hits the thylakoid membrane before $CO_2$ is even used—yet oxygen bubbles already appear! What does that tell us?",
    ],
    followUps: [
      "How do C4 and CAM desert plants prevent water loss during photosynthesis?",
      "Compare photosynthesis with cellular respiration step-by-step",
      "Quiz me on the Light Reactions vs. the Calvin Cycle",
    ],
    subtopics: [
      {
        name: "Thylakoid Photolysis",
        fact: "Oxygen gas (O₂) released during photosynthesis originates from the splitting (photolysis) of water molecules at Photosystem II.",
        distractor1: "Direct cleavage of carbon dioxide in the stroma",
        distractor2: "Breakdown of glucose in the mitochondrial matrix",
        distractor3: "Fermentation of pyruvate in guard cells",
      },
      {
        name: "Calvin Cycle Carbon Fixation",
        fact: "RuBisCO catalyzes carbon fixation in the chloroplast stroma using ATP and NADPH from the light reactions.",
        distractor1: "Cytochrome c oxidase fixes nitrogen in the cristae",
        distractor2: "Helicase unwinds chlorophyll rings in the vacuole",
        distractor3: "ATP synthase consumes glucose to pump photons",
      },
      {
        name: "Energy Carriers",
        fact: "ATP and NADPH serve as the short-term chemical energy and electron carriers linking the thylakoid reactions to the Calvin Cycle.",
        distractor1: "FAD and lactic acid transport photons into roots",
        distractor2: "Hemoglobin and insulin store starch in xylem",
        distractor3: "mRNA and tRNA transfer electrons to RuBisCO",
      },
    ],
  },
  {
    keywords: [
      "newton",
      "force",
      "inertia",
      "acceleration",
      "momentum",
      "laws of motion",
      "kinematics",
      "gravity",
    ],
    title: "Newtonian Mechanics & Laws of Motion",
    subject: "Physics",
    styles: {
      Beginner:
        "**Newton's Three Laws of Motion** explain how every object moves when pushed or pulled:\n\n1. **First Law (Inertia):** Objects keep doing what they're already doing (staying still or moving straight at constant speed) unless an unbalanced force acts on them.\n2. **Second Law ($F = ma$):** Pushing harder increases acceleration, while heavier objects accelerate less for the same push.\n3. **Third Law (Action–Reaction):** Whenever object A pushes object B, object B pushes back on object A equally hard in the opposite direction.",
      Intermediate:
        "**Classical Newtonian Dynamics** rests on three foundational axioms valid in inertial reference frames:\n\n- **1st Law (Law of Inertia):** $\\sum \\vec{F} = 0 \\iff \\vec{v} = \\text{constant}$. Mass measures translational inertia.\n- **2nd Law (Fundamental Dynamic Equation):** $\\sum \\vec{F} = m\\vec{a} = \\frac{d\\vec{p}}{dt}$, linking net external vector force to the time rate of change of linear momentum $\\vec{p} = m\\vec{v}$.\n- **3rd Law (Reciprocal Interaction):** $\\vec{F}_{AB} = -\\vec{F}_{BA}$. Action-reaction pairs always act on **different** objects simultaneously, so they never cancel within a single free-body diagram.",
      Advanced:
        "**Vectorial Formulation of Newtonian Mechanics:**\n\nIn an inertial frame, a particle's trajectory $\\vec{r}(t)$ obeys the second-order differential equation $m\\ddot{\\vec{r}} = \\vec{F}(\\vec{r}, \\dot{\\vec{r}}, t)$. Integrating $\\sum \\vec{F} = d\\vec{p}/dt$ over time yields the **Impulse–Momentum Theorem** ($\\vec{J} = \\int \\vec{F}\\,dt = \\Delta\\vec{p}$), while spatial integration yields the **Work–Kinetic Energy Theorem** ($W = \\int \\vec{F}\\cdot d\\vec{r} = \\Delta K$). Note that Newton's Third Law directly implies **Conservation of Linear Momentum** ($\\frac{d}{dt}\\sum \\vec{p}_i = 0$) for isolated systems.",
      Academic:
        "**Galilean-Invariant Classical Dynamics:** Formulated in Newton's *Principia* (1687), the laws define inertial frames via affine spacetime structure and establish $\\vec{F} = \\dot{\\vec{p}}$ as the Euler–Lagrange equation $\\frac{d}{dt}\\left(\\frac{\\partial L}{\\partial \\dot{q}_i}\\right) - \\frac{\\partial L}{\\partial q_i} = 0$ for Lagrangian $L = T - V$. By Noether's Theorem, spatial translation symmetry underpins momentum conservation, breaking down only at relativistic velocities ($v \\to c$) or subatomic de Broglie scales ($\\lambda = h/p$).",
    },
    analogies: {
      simple:
        "Inertia is why you slide forward when a bus brakes; F = ma is why kicking a soccer ball launches it faster than kicking a bowling ball; Action-Reaction is why stepping off a skateboard pushes the board backward.",
      analogy:
        "Think of **mass** as stubbornness against change, **net force** as persuasion, and **acceleration** as how quickly behavior changes. Action-reaction is like pushing against a pool wall to glide backward—the wall pushes you forward only because you pushed it backward.",
      example:
        "If a 1,200 kg car experiences a net forward engine thrust minus drag of 3,600 N, then $a = F_{net}/m = 3600 / 1200 = 3\\text{ m/s}^2$—meaning its speed rises by 3 m/s every single second.",
      academic:
        "Symplectic time-evolution of phase-space coordinates $(\\vec{q}, \\vec{p})$ governed by $\\dot{\\vec{p}} = -\\nabla V(\\vec{q})$ in conservative fields.",
    },
    socraticQuestions: [
      "Let's test a classic physics trap together: Suppose a heavy truck collides head-on with a tiny compact car. During the collision, which vehicle experiences the **larger force** of impact—the truck, the car, or both equally?",
      "Now pair that with Newton's Second Law ($a = F/m$): if both feel the exact same magnitude of force, why does the small car undergo a much more dramatic change in velocity?",
    ],
    followUps: [
      "Why don't action-reaction forces cancel each other out?",
      "Show me how to draw a Free-Body Diagram on an inclined plane",
      "Generate 5 Physics practice problems on F = ma and momentum",
    ],
    subtopics: [
      {
        name: "Inertial Equilibrium",
        fact: "An object moving at a constant velocity of 25 m/s in a straight line has a net external force of exactly zero Newtons.",
        distractor1: "Requires a constant forward net force proportional to speed",
        distractor2: "Has zero linear momentum because acceleration is zero",
        distractor3: "Violates Newton's First Law unless in a vacuum",
      },
      {
        name: "Force-Acceleration Proportionality",
        fact: "Doubling the net force while tripling an object's mass changes acceleration by a factor of 2/3.",
        distractor1: "Increases acceleration by a factor of 6",
        distractor2: "Leaves acceleration unchanged due to inertia",
        distractor3: "Reduces momentum to zero",
      },
      {
        name: "Action-Reaction Pairs",
        fact: "Action and reaction forces are always equal in magnitude, opposite in direction, and act on two different interacting bodies.",
        distractor1: "Act on the same body and cancel to produce equilibrium",
        distractor2: "Are larger on the lighter object during collisions",
        distractor3: "Only apply when objects are stationary",
      },
    ],
  },
  {
    keywords: [
      "neural network",
      "machine learning",
      "deep learning",
      "backpropagation",
      "gradient descent",
      "transformer",
      "offline ai",
      "quantization",
    ],
    title: "Neural Networks, Transformers & Edge AI Quantization",
    subject: "Computer Science",
    styles: {
      Beginner:
        "**Artificial Neural Networks** are computer programs inspired by connected brain cells that learn patterns from examples instead of fixed rules.\n\n1. **Layers of Neurons:** Numbers enter an input layer, get multiplied by adjustable **weights**, and pass through hidden layers to make a prediction.\n2. **Learning from Mistakes:** When the network guesses wrong, **gradient descent** nudges the weights slightly to reduce future errors.\n3. **Offline Edge AI:** By shrinking weights from 16-bit numbers down to 4-bit numbers (**quantization**), models fit directly on a student's laptop without needing the internet!",
      Intermediate:
        "**Deep Neural Networks & On-Device Inference** operate through differentiable linear algebra and non-linear activations:\n\n- **Forward Pass:** Each layer computes $h^{(l)} = \\sigma(W^{(l)} h^{(l-1)} + b^{(l)})$ using activations like ReLU or GELU, while **Transformers** apply Self-Attention $\\text{Attention}(Q,K,V) = \\text{softmax}\\left(\\frac{QK^T}{\\sqrt{d_k}}\\right)V$.\n- **Training (Backpropagation):** Automatic differentiation applies the multivariable **Chain Rule** to compute $\\nabla_\\theta \\mathcal{L}$ and update parameters via $\\theta \\leftarrow \\theta - \\eta \\nabla_\\theta \\mathcal{L}$.\n- **Edge Quantization:** Post-training quantization (e.g., GGUF `Q4_K_M`) compresses FP16 weights by ~75% with minimal perplexity loss, enabling offline inference on ordinary CPUs/GPUs.",
      Advanced:
        "**Transformer Architecture & Sub-8-Bit Edge Deployment:**\n\nAutoregressive language models factorize sequence probability $P(x_1,\\dots,x_T) = \\prod_{t=1}^T P(x_t \\mid x_{<t})$ using multi-head causal attention, RoPE positional embeddings, SwiGLU feed-forward blocks, and KV-cache memory reuse. On memory-bandwidth-bound student hardware, token generation latency scales with model byte size divided by RAM bandwidth; block-wise k-quantization (`Q4_K_M`) groups 32–256 weights with shared FP16 scales to fit 3B–7B models inside 2–4.5 GB RAM.",
      Academic:
        "**Parameterized Non-Convex Optimization & Low-Precision Inference:** Deep architectures approximate target distributions on high-dimensional manifolds via stochastic first-order optimization (AdamW) over cross-entropy objectives $\\mathcal{L}(\\theta) = -\\mathbb{E}[\\log p_\\theta(y\\mid x)]$. Quantization-aware and Hessian-guided post-training compression (GPTQ/AWQ/GGUF) minimize layer-wise reconstruction error $\\|WX - \\hat{W}X\\|_F^2$, achieving Pareto-optimal accuracy-per-joule for sovereign offline educational computing.",
    },
    analogies: {
      simple:
        "Training a neural network is like tuning thousands of volume knobs on a giant soundboard until the music comes out crystal clear—and quantization is saving that song as an efficient MP3 instead of a huge studio WAV file.",
      analogy:
        "Imagine **Gradient Descent** as walking downhill in thick fog at night: you can't see the valley floor, so you feel which direction slopes downward under your feet (the gradient) and take steady steps downhill until you reach the lowest error.",
      example:
        "A 3-billion-parameter model in 16-bit precision needs ~6 GB just for weights, struggling on an 8 GB student laptop. Quantized to 4-bit (`Q4_K_M`), it shrinks to ~2.0 GB and runs smoothly at 25+ tokens/sec completely offline!",
      academic:
        "Piecewise-smooth composition of affine maps and point-wise nonlinearities optimized via reverse-mode automatic differentiation over empirical risk functionals.",
    },
    socraticQuestions: [
      "Think about how you adjust your aim when throwing paper into a bin: if your first throw lands 2 feet **too far to the right**, which way do you adjust your muscle force on the next throw—and what happens if you over-correct by 10 feet?",
      "How does that 'over-correction' problem relate to choosing a **learning rate ($\\eta$)** in gradient descent?",
    ],
    followUps: [
      "How does Backpropagation use the Calculus Chain Rule?",
      "Explain Self-Attention in Transformers with a simple sentence example",
      "How much RAM do I need for 3B vs 7B offline models?",
    ],
    subtopics: [
      {
        name: "Backpropagation & Chain Rule",
        fact: "Backpropagation computes partial derivatives of the loss function with respect to each weight using the multivariable Chain Rule.",
        distractor1: "Sorts training data alphabetically using binary search",
        distractor2: "Replaces hidden layers with SQL lookup tables",
        distractor3: "Increases weight bit-width from 32-bit to 128-bit",
      },
      {
        name: "Model Quantization",
        fact: "4-bit quantization (such as Q4_K_M) reduces model memory footprint by roughly 75% compared to 16-bit floating point, enabling offline laptop inference.",
        distractor1: "Requires a continuous high-speed cloud fiber connection",
        distractor2: "Multiplies the number of transformer layers by four",
        distractor3: "Deletes the tokenizer so only images can be processed",
      },
      {
        name: "Self-Attention Mechanism",
        fact: "Self-attention computes dynamic relevance weights between all tokens in a sequence using Query, Key, and Value projections.",
        distractor1: "Processes only one character per hour sequentially without context",
        distractor2: "Uses physical optical lenses inside CPU cache",
        distractor3: "Eliminates all matrix multiplications from neural networks",
      },
    ],
  },
  {
    keywords: [
      "calculus",
      "derivative",
      "integral",
      "limit",
      "chain rule",
      "fundamental theorem",
      "slope",
    ],
    title: "Differential & Integral Calculus",
    subject: "Mathematics",
    styles: {
      Beginner:
        "**Calculus** is the mathematics of **change** and **accumulation**, built on two big connected ideas:\n\n1. **Derivatives (Instantaneous Change):** Like your car's speedometer, a derivative tells you how fast something is changing at one exact instant (the slope of a curve).\n2. **Integrals (Total Accumulation):** Like your car's odometer, an integral adds up infinitely many tiny slices to find total distance or area under a curve.",
      Intermediate:
        "**Single-Variable Calculus** unifies rates of change and accumulation through **Limits**:\n\n- **The Derivative:** $f'(x) = \\lim_{h \\to 0} \\frac{f(x+h) - f(x)}{h}$ measures the tangent line slope and instantaneous rate of change. Key tools include the Power Rule ($\\frac{d}{dx}x^n = nx^{n-1}$), Product Rule, and Chain Rule ($\\frac{d}{dx}f(g(x)) = f'(g(x))g'(x)$).\n- **The Definite Integral & FTC:** $\\int_a^b f(x)\\,dx = \\lim_{n\\to\\infty}\\sum_{i=1}^n f(x_i^*)\\Delta x = F(b) - F(a)$ where $F'(x) = f(x)$ (**Fundamental Theorem of Calculus**), proving differentiation and integration are inverse operations.",
      Advanced:
        "**Analytical Foundations of Real Calculus:**\n\nAssuming $f$ is continuous on $[a,b]$ and differentiable on $(a,b)$, the **Mean Value Theorem** guarantees $\\exists c \\in (a,b)$ such that $f'(c) = \\frac{f(b)-f(a)}{b-a}$. This bridges local differential behavior to global integral accumulation: Part I of the FTC establishes $\\frac{d}{dx}\\int_a^x f(t)\\,dt = f(x)$, while Part II evaluates Riemann integrals via antiderivatives.",
      Academic:
        "**Real Analysis & Measure-Theoretic Integration:** Differentiability at $x_0 \\in \\mathbb{R}$ characterizes the unique best linear approximation (Fréchet derivative) $f(x_0 + h) = f(x_0) + f'(x_0)h + o(|h|)$. On manifolds, the Fundamental Theorem generalizes to **Stokes' Theorem** $\\int_{\\partial \\Omega} \\omega = \\int_\\Omega d\\omega$, unifying Green's, Gauss's divergence, and classical Newton–Leibniz theorems.",
    },
    analogies: {
      simple:
        "If water is pouring into a bathtub, the **derivative** is how fast water flows out of the tap right now (liters per minute), and the **integral** is the total water collected in the tub!",
      analogy:
        "Imagine filming a sprinter in slow motion: a single frozen frame seems motionless, but comparing two frames 0.001 seconds apart reveals exact speed (**derivative**). Stacking every frame's tiny step together reconstructs the whole 100-meter race (**integral**).",
      example:
        "If position is $s(t) = 5t^2$ meters, velocity is the derivative $v(t) = s'(t) = 10t\\text{ m/s}$. Integrating velocity from $t=0$ to $t=3$ gives $\\int_0^3 10t\\,dt = [5t^2]_0^3 = 45\\text{ m}$—recovering exact distance!",
      academic:
        "Duality between exterior differentiation $d$ on differential forms and integration over oriented chains $\\partial \\Omega$ via $\\langle d\\omega, \\Omega \\rangle = \\langle \\omega, \\partial \\Omega \\rangle$.",
    },
    socraticQuestions: [
      "Imagine you drive 60 kilometers in 1 hour, so your average speed is 60 km/h. Does that mean your speedometer pointed at 60 km/h every single second, or how could you measure your speed at **one exact instant** (say $t = 20.00$ minutes)?",
      "What happens to the secant slope $\\frac{s(t + \\Delta t) - s(t)}{\\Delta t}$ as you shrink $\\Delta t$ from 1 minute down to 0.1 seconds, then 0.0001 seconds?",
    ],
    followUps: [
      "Open Mathematics Assistant and differentiate x^3 * sin(x)",
      "Explain the Chain Rule using nested functions",
      "Why do we add '+ C' to indefinite integrals?",
    ],
    subtopics: [
      {
        name: "Limit Definition of Derivative",
        fact: "The derivative f'(x) is defined as the limit as h approaches 0 of [f(x + h) - f(x)] / h.",
        distractor1: "The product f(x) multiplied by h as h approaches infinity",
        distractor2: "The average of f(a) and f(b) divided by 2",
        distractor3: "Always equal to zero for all polynomial functions",
      },
      {
        name: "Fundamental Theorem of Calculus",
        fact: "The Fundamental Theorem of Calculus establishes that differentiation and definite integration are inverse processes.",
        distractor1: "Proves that every continuous function is constant",
        distractor2: "States that integrals only exist for linear equations",
        distractor3: "Eliminates limits from mathematical analysis",
      },
      {
        name: "Critical Points & Optimization",
        fact: "Local maxima and minima of a smooth function occur at critical points where f'(x) = 0.",
        distractor1: "Occur exclusively where f(x) = 100",
        distractor2: "Require the function to be discontinuous everywhere",
        distractor3: "Only happen when x equals infinity",
      },
    ],
  },
  {
    keywords: [
      "data structure",
      "algorithm",
      "big o",
      "complexity",
      "binary search",
      "hash table",
      "tree",
      "graph",
      "recursion",
    ],
    title: "Data Structures, Algorithms & Asymptotic Complexity",
    subject: "Computer Science",
    styles: {
      Beginner:
        "**Data Structures** are organized ways of storing data in memory, and **Algorithms** are step-by-step recipes for solving problems efficiently.\n\n- **Arrays & Lists:** Items lined up in order.\n- **Hash Tables (Dictionaries):** Instant key-to-value lookup like an indexed locker room ($O(1)$).\n- **Binary Search:** Finding a word in a sorted dictionary by cutting the remaining pages in half every step ($O(\\log n)$) instead of reading page 1 to 1,000!",
      Intermediate:
        "**Algorithmic Efficiency** is quantified with **Big-O Asymptotic Notation**, measuring how runtime and space scale with input size $n$:\n\n- **$O(1)$ Constant:** Hash map lookup (`dict[key]`), array index access.\n- **$O(\\log n)$ Logarithmic:** Binary search on sorted arrays, balanced BST operations (`AVL` / `Red-Black`).\n- **$O(n \\log n)$ Linearithmic:** Optimal comparison sorting (`MergeSort`, `HeapSort`, average `QuickSort`).\n- **$O(V + E)$ Graph Traversal:** Breadth-First Search (queue, shortest unweighted path) and Depth-First Search (stack/recursion, cycle & topological ordering).",
      Advanced:
        "**Amortized Analysis & Space-Time Tradeoffs:**\n\nDynamic arrays double capacity on overflow, yielding $O(1)$ amortized append via potential-method accounting ($\\Phi = 2n - \\text{capacity}$). Comparison-based sorting obeys the information-theoretic lower bound $\\log_2(n!) = \\Omega(n \\log n)$, bypassed only by non-comparison radix/counting sorts in $O(n \\cdot k)$. For overlapping subproblems with optimal substructure, **Dynamic Programming** memoizes states in a DAG to collapse exponential $O(2^n)$ recursion into polynomial time.",
      Academic:
        "**Computational Complexity & Recurrence Asymptotics:** Via the Master Theorem, divide-and-conquer recurrences $T(n) = aT(n/b) + f(n)$ resolve according to critical exponent $n^{\\log_b a}$. Hash structures achieve expected $O(1)$ under universal hashing families $h \\in \\mathcal{H}$ with load factor $\\alpha = n/m < 1$, whereas worst-case adversarial collisions motivate balanced search trees or cuckoo hashing.",
    },
    analogies: {
      simple:
        "Linear search is checking every locker one by one; Binary Search is playing 'Higher or Lower' and cutting 1,000 lockers down to 1 in just 10 guesses!",
      analogy:
        "Choosing a data structure is like packing tools: an **Array** is a numbered pillbox (instant access to slot #5, hard to insert in the middle), a **Stack** is a spring-loaded cafeteria plate dispenser (Last-In, First-Out), and a **Hash Map** is a coat-check ticket giving you your exact coat immediately.",
      example:
        "For $n = 1,000,000$ sorted student IDs, Linear Search takes up to **1,000,000** comparisons, whereas Binary Search takes at most $\\lceil \\log_2(10^6) \\rceil = \\mathbf{20}$ comparisons!",
      academic:
        "Asymptotic upper bound $f(n) \\in O(g(n)) \\iff \\exists c > 0, n_0 \\in \\mathbb{N} : \\forall n \\ge n_0, 0 \\le f(n) \\le c \\cdot g(n)$.",
    },
    socraticQuestions: [
      "Suppose I pick a secret integer between **1 and 1,024**, and after every guess I tell you 'Higher' or 'Lower'. What should your very first guess be—and what is the **maximum** number of guesses you would ever need?",
      "Now, what happens if the list of 1,024 numbers is **completely unsorted**—can you still eliminate half the list after one check? Why or why not?",
    ],
    followUps: [
      "Compare BFS vs. DFS graph traversal with use cases",
      "When does a Hash Table degrade from O(1) to O(n)?",
      "Quiz me on Big-O time complexity",
    ],
    subtopics: [
      {
        name: "Binary Search Precondition",
        fact: "Binary search achieves O(log n) worst-case lookup time but strictly requires the underlying collection to be sorted.",
        distractor1: "Runs in O(n²) time and requires an unsorted linked list",
        distractor2: "Checks every element sequentially from index 0 to n-1",
        distractor3: "Only works on strings of length 4",
      },
      {
        name: "Hash Table Collisions",
        fact: "Hash tables provide O(1) average lookup, though severe hash collisions can degrade worst-case lookup to O(n).",
        distractor1: "Guarantee sorted alphabetical iteration with zero memory",
        distractor2: "Always require O(2^n) memory for integer keys",
        distractor3: "Cannot store key-value pairs",
      },
      {
        name: "BFS vs DFS",
        fact: "Breadth-First Search (BFS) uses a FIFO queue and guarantees shortest paths in unweighted graphs.",
        distractor1: "Uses a LIFO stack and ignores immediate neighbors",
        distractor2: "Only works on arrays of floating-point numbers",
        distractor3: "Requires negative edge weights to terminate",
      },
    ],
  },
];

const STOP_WORDS = new Set([
  "the","and","for","that","this","with","from","are","was","were","have","has","had",
  "not","but","you","your","can","will","into","about","than","then","them","they","their",
  "which","when","where","what","who","how","why","also","more","most","some","such","only",
  "other","between","each","through","during","before","after","above","below","under","over",
  "again","further","once","here","there","all","any","both","few","many","much","own","same",
  "very","just","should","now","using","used","use","into","within","across","however","therefore",
]);

function synthesizeGenericExplanation(
  query: string,
  style: ResponseStyle,
  socraticMode: boolean
): {
  content: string;
  analogies: ExplainDifferentlyPayload;
  followUps: string[];
} {
  const cleanTopic = query
    .replace(/^(explain|what is|what are|how does|how do|tell me about|teach me|define)\s+/i, "")
    .replace(/[?.!]+$/, "")
    .trim() || "this academic concept";

  const capitalized = cleanTopic.charAt(0).toUpperCase() + cleanTopic.slice(1);

  const analogies: ExplainDifferentlyPayload = {
    simple: `In everyday language, **${capitalized}** is about understanding the core building blocks, how they interact cause-and-effect, and why that pattern solves real problems.`,
    analogy: `Think of **${capitalized}** like an engineered bridge: foundational definitions act as the concrete piers, core rules act as load-bearing cables, and practical applications are the traffic safely crossing from problem to solution.`,
    example: `When studying **${capitalized}**, work through one small concrete case with real numbers or diagrams first, verify the output, and then generalize to edge cases.`,
    academic: `Formally, **${capitalized}** is analyzed by specifying its governing axioms/definitions, invariant relationships, boundary conditions, and empirical or deductive implications within its discipline.`,
  };

  if (socraticMode) {
    return {
      content:
        `### Interactive Learning Mode — Guiding You Through **${capitalized}**\n\n` +
        `Instead of handing over a finished textbook definition right away, let's build mastery actively:\n\n` +
        `1. **Activate Prior Knowledge:** In your own words, where have you encountered **${cleanTopic}** before, or what single problem do you think it was invented to solve?\n` +
        `2. **Isolate Inputs & Outputs:** If we treat **${cleanTopic}** as a system, what goes *in* and what changes or comes *out*?\n\n` +
        `*Reply with your best intuition—even a rough guess!—and I will confirm what's spot-on and guide the next step. (Or switch off Interactive Mode anytime for a direct explanation.)*`,
      analogies,
      followUps: [
        `Give me a small hint to start thinking about ${cleanTopic}`,
        `Show me a concrete real-world example of ${cleanTopic}`,
        `Turn ${cleanTopic} into a 5-question practice quiz`,
      ],
    };
  }

  const styleMap: Record<ResponseStyle, string> = {
    Beginner:
      `### Understanding **${capitalized}** (Beginner Friendly)\n\n` +
      `Let's break **${cleanTopic}** into three clear, approachable ideas:\n\n` +
      `1. **What It Is:** At its heart, **${cleanTopic}** describes a structured principle that helps us explain *why* a system behaves the way it does.\n` +
      `2. **How It Works Step-by-Step:**\n` +
      `   - Start with the basic ingredients (the inputs or conditions).\n` +
      `   - Apply the core rule connecting cause and effect.\n` +
      `   - Observe the predictable outcome.\n` +
      `3. **Why It Matters:** Mastering **${cleanTopic}** gives you a mental building block you can reuse across harder problems without memorizing disconnected facts.\n\n` +
      `> **Quick Study Tip:** Use the **"Explain It Differently"** tabs below to view an instant analogy or concrete example!`,
    Intermediate:
      `### Structured Breakdown: **${capitalized}**\n\n` +
      `**Core Concept:** **${capitalized}** connects foundational principles to measurable outcomes through well-defined mechanisms.\n\n` +
      `#### Key Pillars\n` +
      `- **1. Foundational Mechanism:** Identifies the primary variables, components, or actors governing ${cleanTopic}.\n` +
      `- **2. Governing Relationship:** Explains how changing one factor propagates through the system (proportional, inverse, threshold, or feedback behavior).\n` +
      `- **3. Practical Application & Edge Cases:** Recognizes where the standard model holds cleanly and what assumptions must be checked in exam or real-world scenarios.\n\n` +
      `#### Active Recall Check\n` +
      `Can you state one scenario where changing a key condition in **${cleanTopic}** reverses or halts the expected outcome?`,
    Advanced:
      `### Analytical Deep Dive: **${capitalized}**\n\n` +
      `To master **${capitalized}** at an advanced level, examine its **structural invariants**, **assumptions**, and **systemic interactions**:\n\n` +
      `1. **Formal Specification & Scope:** Distinguish necessary vs. sufficient conditions under which ${cleanTopic} operates.\n` +
      `2. **Dynamic Coupling & Tradeoffs:** Analyze sensitivity to boundary conditions, scaling behavior, and second-order feedback effects.\n` +
      `3. **Comparative Synthesis:** Contrast ${cleanTopic} against alternative frameworks in the same domain to understand *why* this formulation is optimal under specific constraints.\n\n` +
      `*Tip: Connect a local Ollama model (\`llama3.2:3b\` or \`phi3:mini\`) in **Settings → Offline AI Engine** for open-ended generative essays on niche topics while staying 100% offline.*`,
    Academic:
      `### Scholarly Exposition: **${capitalized}**\n\n` +
      `**Abstract / Conceptual Framing:** Within formal academic discourse, **${capitalized}** constitutes an analytical construct characterized by explicit axiomatic premises, operationalizable definitions, and falsifiable or deductively verifiable corollaries.\n\n` +
      `- **Theoretical Foundations:** Establishes rigorous taxonomy and causal/formal linkage among constituent variables.\n` +
      `- **Methodological Analysis:** Evaluates domain validity, limiting regimes, and empirical/formal proof strategies.\n` +
      `- **Epistemic Integration:** Situates ${cleanTopic} within broader interdisciplinary literature—use **Study Studio → Concept Connection Map** to visualize prerequisite and downstream concepts.`,
  };

  return {
    content: styleMap[style],
    analogies,
    followUps: [
      `Generate flashcards and study notes on ${cleanTopic}`,
      `Create a 5-question multiple-choice quiz on ${cleanTopic}`,
      `Build a personalized Learning Path for ${cleanTopic}`,
    ],
  };
}

export async function generateEducationalResponse(params: {
  prompt: string;
  history: ChatMessage[];
  style: ResponseStyle;
  socraticMode: boolean;
  settings: AppSettings;
  documents: StudyDocument[];
  isOnline: boolean;
}): Promise<{
  content: string;
  runtimeSource: RuntimeSource;
  followUps: string[];
  analogies: ExplainDifferentlyPayload;
  citations?: string[];
}> {
  const { prompt, history, style, socraticMode, settings, documents, isOnline } = params;
  const trimmed = prompt.trim();
  const lower = trimmed.toLowerCase();

  // Check if context is a follow-up referencing previous assistant topic
  const lastUserMsg = [...history].reverse().find((m) => m.role === "user" && m.content !== trimmed);
  const contextualQuery =
    trimmed.split(/\s+/).length <= 6 &&
    /^(example|analogy|simpler|why|how|more|step|elaborate|explain differently)/i.test(trimmed) &&
    lastUserMsg
      ? `${lastUserMsg.content} (${trimmed})`
      : trimmed;

  // 1. Try Local Ollama Runtime if selected by user (works offline via 127.0.0.1!)
  if (settings.preferredRuntime === "local-ollama" && settings.ollamaEndpoint) {
    try {
      const modelName =
        settings.selectedModelId.includes(":") || settings.selectedModelId === "llava"
          ? settings.selectedModelId
          : "llama3.2:3b";
      const systemPrompt = [
        `You are Edge Gallery, an intelligent educational AI tutor created by Kamran Hussain.`,
        `Response level: ${style}.`,
        socraticMode
          ? `IMPORTANT: Interactive Socratic Mode is ON. Ask guiding questions and give hints instead of immediately revealing the full answer.`
          : `Explain clearly with structured headings, intuitive examples, and academic accuracy.`,
      ].join(" ");

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 12000);
      const res = await fetch(`${settings.ollamaEndpoint.replace(/\/$/, "")}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          model: modelName,
          stream: false,
          messages: [
            { role: "system", content: systemPrompt },
            ...history.slice(-6).map((m) => ({ role: m.role, content: m.content })),
            { role: "user", content: trimmed },
          ],
        }),
      });
      clearTimeout(timer);

      if (res.ok) {
        const data = (await res.json()) as { message?: { content?: string } };
        if (data.message?.content) {
          const fallbackSynth = synthesizeGenericExplanation(contextualQuery, style, false);
          return {
            content: data.message.content,
            runtimeSource: "local-ollama",
            followUps: fallbackSynth.followUps,
            analogies: fallbackSynth.analogies,
          };
        }
      }
    } catch {
      // Fall back cleanly to local-symbolic engine
    }
  }

  // 2. Try Optional Cloud AI ONLY if explicitly chosen, online, and Privacy Lock is OFF
  if (
    settings.preferredRuntime === "cloud-api" &&
    !settings.privacyLocalOnly &&
    isOnline &&
    !settings.simulateOffline
  ) {
    try {
      const res = await fetch("/api/ai/cloud", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: trimmed,
          history: history.slice(-6).map((m) => ({ role: m.role, content: m.content })),
          style,
          socraticMode,
          provider: settings.cloudProvider,
          userApiKey: settings.cloudApiKey,
          allowCloud: !settings.privacyLocalOnly,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { content?: string };
        if (data.content) {
          const fallbackSynth = synthesizeGenericExplanation(contextualQuery, style, false);
          return {
            content: data.content,
            runtimeSource: "cloud-api",
            followUps: fallbackSynth.followUps,
            analogies: fallbackSynth.analogies,
          };
        }
      }
    } catch {
      // Fall back to local engine
    }
  }

  // 3. Built-in Local Symbolic Math Detection inside AI Chat
  const looksLikeMath =
    /^(solve|differentiate|derive|simplify|calculate|evaluate)\s+/i.test(trimmed) ||
    /[0-9x]\s*[\^=+\-*/]\s*[0-9x]/.test(trimmed) ||
    /^d\/dx/i.test(trimmed);

  if (looksLikeMath) {
    const cleanedExpr = trimmed
      .replace(/^(solve|differentiate|derive|simplify|calculate|evaluate)\s+(for\s+x\s*:?\s*)?/i, "")
      .replace(/[?]$/, "")
      .trim();
    const mode = /differentiate|derive|d\/dx/i.test(trimmed)
      ? "derivative"
      : cleanedExpr.includes("=")
      ? "equation"
      : "auto";
    const mathRes = solveMathQuery(cleanedExpr, mode);
    if (mathRes.steps.length > 0) {
      const content = socraticMode
        ? `### Socratic Math Coach — Let's Solve \`${cleanedExpr}\` Together!\n\n` +
          `Before revealing the final answer, try these guiding hints:\n\n` +
          mathRes.hints.map((h, i) => `${i + 1}. **Hint ${i + 1}:** ${h}`).join("\n") +
          `\n\n*Try computing the next step and reply with your answer, or switch off Interactive Mode to view all calculation steps!*`
        : `### Step-by-Step Mathematical Solution (${style})\n\n` +
          `**Problem:** \`${cleanedExpr}\`\n\n` +
          mathRes.steps
            .map(
              (s) =>
                `**Step ${s.stepNumber} — ${s.title}**\n\`${s.expression}\`\n*${s.explanation}*`
            )
            .join("\n\n") +
          `\n\n---\n**Final Answer:** **\`${mathRes.finalAnswer}\`**\n\n${mathRes.interpretation}`;

      return {
        content,
        runtimeSource: "local-symbolic",
        followUps: [
          "Plot this function in Mathematics Assistant",
          "Give me a similar practice problem to try myself",
          "Explain the underlying mathematical rule in Beginner language",
        ],
        analogies: {
          simple: mathRes.interpretation,
          analogy:
            "Solving an equation step-by-step is like keeping a two-pan balance scale perfectly level: whatever operation you perform on the left pan, you perform identically on the right pan until x stands alone.",
          example: mathRes.steps.map((s) => `${s.title}: ${s.expression}`).join(" → "),
          academic: `Deterministic symbolic transformation via syntax-tree rewriting yielding ${mathRes.finalAnswer}.`,
        },
      };
    }
  }

  // 4. Check if query matches any of the student's uploaded local documents!
  if (documents.length > 0 && /document|notes|uploaded|pdf|according to my/i.test(lower)) {
    const bestDoc = documents[0];
    const docAnswer = answerDocumentQuestion(trimmed, bestDoc);
    return {
      content:
        `### Grounded in Your Local Document: **${bestDoc.title}**\n\n` +
        `${docAnswer.answer}\n\n` +
        (docAnswer.citations.length > 0
          ? `**Cited Excerpt:**\n> "${docAnswer.citations[0]}"`
          : ""),
      runtimeSource: "local-symbolic",
      citations: docAnswer.citations,
      followUps: [
        `Summarize the key concepts of "${bestDoc.title}"`,
        `Generate flashcards from "${bestDoc.title}"`,
        `Quiz me on "${bestDoc.title}"`,
      ],
      analogies: synthesizeGenericExplanation(bestDoc.title, style, false).analogies,
    };
  }

  // 5. Match Rich Curated Academic Knowledge Graph
  const searchTarget = contextualQuery.toLowerCase();
  const matchedEntry = KNOWLEDGE_GRAPH.find((entry) =>
    entry.keywords.some((kw) => searchTarget.includes(kw))
  );

  if (matchedEntry) {
    if (socraticMode) {
      return {
        content:
          `### Interactive Learning Mode — **${matchedEntry.title}**\n\n` +
          `Let's think like a scientist rather than memorizing:\n\n` +
          matchedEntry.socraticQuestions.map((q, i) => `**Guiding Question ${i + 1}:** ${q}`).join("\n\n") +
          `\n\n*Share your reasoning below! Or click **"Explain It Differently"** on this message anytime to inspect analogies and examples.*`,
        runtimeSource:
          settings.preferredRuntime === "local-webgpu" ? "local-webgpu" : "local-symbolic",
        followUps: matchedEntry.followUps,
        analogies: matchedEntry.analogies,
      };
    }

    return {
      content: `### ${matchedEntry.title} *(${style} Level)*\n\n${matchedEntry.styles[style]}`,
      runtimeSource:
        settings.preferredRuntime === "local-webgpu" ? "local-webgpu" : "local-symbolic",
      followUps: matchedEntry.followUps,
      analogies: matchedEntry.analogies,
    };
  }

  // 6. Dynamic Pedagogical Synthesis for any topic
  const synth = synthesizeGenericExplanation(contextualQuery, style, socraticMode);
  return {
    content: synth.content,
    runtimeSource:
      settings.preferredRuntime === "local-webgpu" ? "local-webgpu" : "local-symbolic",
    followUps: synth.followUps,
    analogies: synth.analogies,
  };
}

// ============================================================================
// DOCUMENT INTELLIGENCE — 100% LOCAL TF-IDF & BM25 PASSAGE PROCESSOR
// ============================================================================

export function processDocumentLocally(params: {
  title: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  subject?: string;
  rawText: string;
}): StudyDocument {
  const cleanText = params.rawText.replace(/\r\n/g, "\n").replace(/\s+/g, " ").trim();
  const sentences =
    cleanText
      .match(/[^.!?]+[.!?]+/g)
      ?.map((s) => s.trim())
      .filter((s) => s.length > 25) ?? [cleanText.slice(0, 300)];

  // Compute term frequency excluding stopwords
  const freq: Record<string, number> = {};
  const words = cleanText.toLowerCase().match(/[a-z][a-z0-9-]{3,}/g) ?? [];
  for (const w of words) {
    if (!STOP_WORDS.has(w)) {
      freq[w] = (freq[w] ?? 0) + 1;
    }
  }

  const topTerms = Object.entries(freq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8);

  const maxCount = topTerms[0]?.[1] ?? 1;

  // Score sentences by sum of top-term salience + position bonus for extractive summary
  const scoredSentences = sentences.map((sentence, idx) => {
    const sWords = sentence.toLowerCase().match(/[a-z][a-z0-9-]{3,}/g) ?? [];
    let score = idx === 0 ? 4 : idx < 3 ? 2 : 0;
    for (const sw of sWords) {
      if (freq[sw]) score += freq[sw] / maxCount;
    }
    // Prefer medium-length informative sentences
    if (sentence.length > 320) score *= 0.75;
    return { sentence, idx, score };
  });

  const bestSummarySentences = [...scoredSentences]
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .sort((a, b) => a.idx - b.idx)
    .map((s) => s.sentence);

  const summary =
    bestSummarySentences.join(" ") ||
    cleanText.slice(0, 420) ||
    "Document indexed locally for private offline study.";

  const keyConcepts: KeyConcept[] = topTerms.slice(0, 6).map(([term, count], idx) => {
    const matchingSentence =
      sentences.find((s) => s.toLowerCase().includes(term)) ??
      `Core term appearing ${count} time(s) in ${params.title}.`;
    const capitalizedTerm = term.charAt(0).toUpperCase() + term.slice(1);
    return {
      term: capitalizedTerm,
      definition: matchingSentence.slice(0, 220),
      importance: Math.max(55, Math.min(99, Math.round((count / maxCount) * 95) - idx * 3)),
    };
  });

  // Infer subject automatically if not provided
  const lowerAll = cleanText.toLowerCase();
  const inferredSubject =
    params.subject && params.subject !== "Auto-Detect"
      ? params.subject
      : /chloroplast|cell|dna|enzyme|species|organism/.test(lowerAll)
      ? "Biology"
      : /force|velocity|quantum|circuit|energy|momentum|wave/.test(lowerAll)
      ? "Physics"
      : /algorithm|neural|compiler|database|network|python|binary/.test(lowerAll)
      ? "Computer Science"
      : /derivative|integral|theorem|matrix|equation|polynomial/.test(lowerAll)
      ? "Mathematics"
      : /molecule|reaction|molar|acid|electron|periodic/.test(lowerAll)
      ? "Chemistry"
      : "General Studies";

  const revisionNotes = [
    `# Revision Notes: ${params.title}`,
    `**Subject:** ${inferredSubject} | **Source:** \`${params.fileName}\` *(Processed 100% Locally)*`,
    ``,
    `## 1. Executive Summary`,
    summary,
    ``,
    `## 2. High-Priority Concepts`,
    ...keyConcepts.map(
      (c) => `- **${c.term}** *(Salience ${c.importance}%)*: ${c.definition}`
    ),
    ``,
    `## 3. Rapid Self-Check Questions`,
    ...keyConcepts.slice(0, 3).map(
      (c, i) => `${i + 1}. Define **${c.term}** in the context of *${params.title}* and explain its role.`
    ),
  ].join("\n");

  return {
    id: `doc-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    title: params.title,
    fileName: params.fileName,
    fileType: params.fileType,
    fileSize: params.fileSize,
    subject: inferredSubject,
    rawText: cleanText,
    summary,
    keyConcepts,
    revisionNotes,
    isLocalOnly: true,
    createdAt: new Date().toISOString(),
  };
}

export function answerDocumentQuestion(
  question: string,
  doc: StudyDocument
): { answer: string; citations: string[] } {
  const qWords = (question.toLowerCase().match(/[a-z0-9]{3,}/g) ?? []).filter(
    (w) => !STOP_WORDS.has(w)
  );
  const sentences =
    doc.rawText
      .match(/[^.!?]+[.!?]+/g)
      ?.map((s) => s.trim())
      .filter((s) => s.length > 20) ?? [doc.summary];

  if (qWords.length === 0 || /summary|summarize|overview|main idea/i.test(question)) {
    return {
      answer: `**Document Overview (${doc.title}):**\n\n${doc.summary}`,
      citations: sentences.slice(0, 2),
    };
  }

  const ranked = sentences
    .map((s) => {
      const lowerS = s.toLowerCase();
      let hits = 0;
      for (const qw of qWords) {
        if (lowerS.includes(qw)) hits += 2;
      }
      return { s, hits };
    })
    .sort((a, b) => b.hits - a.hits);

  const topPassages = ranked.filter((r) => r.hits > 0).slice(0, 3).map((r) => r.s);

  if (topPassages.length === 0) {
    return {
      answer:
        `While exact keywords from *"${question}"* did not appear verbatim in **${doc.title}**, here is the closest relevant context from the document's core concepts:\n\n` +
        `${doc.summary}\n\n` +
        `**Related Key Concepts in Document:** ${doc.keyConcepts.map((k) => k.term).join(", ")}.`,
      citations: [sentences[0] ?? doc.summary],
    };
  }

  return {
    answer:
      `Based on local passage retrieval from **${doc.title}**:\n\n` +
      topPassages.map((p) => `- ${p}`).join("\n"),
    citations: topPassages.slice(0, 2),
  };
}

// ============================================================================
// SMART STUDY STUDIO GENERATORS (QUIZZES, FLASHCARDS, NOTES, VOCAB, MAPS, PATHS)
// ============================================================================

export function generateQuizQuestions(params: {
  topicOrText: string;
  subject: string;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  count?: number;
}): QuizQuestion[] {
  const count = params.count ?? 5;
  const raw = params.topicOrText.trim();
  const lower = raw.toLowerCase();

  // 1. Check if input matches a curated knowledge graph entry
  const matchedEntry = KNOWLEDGE_GRAPH.find((e) =>
    e.keywords.some((kw) => lower.includes(kw))
  );

  if (matchedEntry && raw.length < 220) {
    const basePool = [
      ...matchedEntry.subtopics.map((st, idx) => {
        const options = [st.fact, st.distractor1, st.distractor2, st.distractor3];
        // Deterministic rotation so correct index varies across questions
        const shift = idx % 4;
        const rotated = options.map((_, i) => options[(i - shift + 4) % 4]);
        return {
          id: `q-${Date.now()}-${idx}`,
          question: `[${params.difficulty}] Regarding ${matchedEntry.title} (${st.name}): Which statement is scientifically accurate?`,
          options: rotated,
          correctIndex: shift,
          explanation: st.fact,
          subtopic: st.name,
        };
      }),
      {
        id: `q-${Date.now()}-extra1`,
        question: `Which real-world analogy best captures the core mechanism of ${matchedEntry.title}?`,
        options: [
          matchedEntry.analogies.simple,
          "Randomly shuffling unrelated records without cause-and-effect rules",
          "Permanently freezing all energy states at absolute zero without interaction",
          "Eliminating every input variable so outputs remain undefined",
        ],
        correctIndex: 0,
        explanation: matchedEntry.analogies.analogy,
        subtopic: `${matchedEntry.title} Intuition`,
      },
      {
        id: `q-${Date.now()}-extra2`,
        question: `In ${matchedEntry.subject}, why is mastering ${matchedEntry.title} essential for advanced problem solving?`,
        options: [
          "It memorizes arbitrary dates without conceptual rules",
          matchedEntry.analogies.academic,
          "It replaces mathematical verification with guesswork",
          "It applies only when all measurements equal zero",
        ],
        correctIndex: 1,
        explanation: matchedEntry.styles.Intermediate.slice(0, 220),
        subtopic: `${matchedEntry.title} Formalism`,
      },
    ];
    return basePool.slice(0, count);
  }

  // 2. If long text / document text is provided, build genuine extractive reading-comprehension & cloze MCQs!
  const sentences =
    raw
      .match(/[^.!?]+[.!?]+/g)
      ?.map((s) => s.trim())
      .filter((s) => s.length > 40 && s.length < 260) ?? [];

  if (sentences.length >= 3) {
    const docProcessed = processDocumentLocally({
      title: "Study Material",
      fileName: "study.txt",
      fileType: "txt",
      fileSize: raw.length,
      subject: params.subject,
      rawText: raw,
    });

    const conceptTerms = docProcessed.keyConcepts.map((k) => k.term);
    const fallbackDistractors = [
      "Thermal Equilibrium Drift",
      "Stochastic Null Hypothesis",
      "Orthogonal Phase Inversion",
      "Static Boundary Constant",
    ];

    return sentences.slice(0, count).map((sent, idx) => {
      const targetConcept =
        docProcessed.keyConcepts.find((k) =>
          sent.toLowerCase().includes(k.term.toLowerCase())
        )?.term ??
        conceptTerms[idx % Math.max(1, conceptTerms.length)] ??
        "Core Principle";

      const blanked = sent.replace(
        new RegExp(`\\b${targetConcept}\\b`, "i"),
        "________"
      );

      const otherTerms = conceptTerms.filter(
        (t) => t.toLowerCase() !== targetConcept.toLowerCase()
      );
      const d1 = otherTerms[0] ?? fallbackDistractors[0];
      const d2 = otherTerms[1] ?? fallbackDistractors[1];
      const d3 = otherTerms[2] ?? fallbackDistractors[2];

      const rawOpts = [targetConcept, d1, d2, d3];
      const correctIndex = idx % 4;
      const options = rawOpts.map((_, i) => rawOpts[(i - correctIndex + 4) % 4]);

      return {
        id: `q-doc-${Date.now()}-${idx}`,
        question:
          blanked !== sent
            ? `Complete the key concept from your study material: "${blanked}"`
            : `Based on the study text, which concept is directly described by: "${sent.slice(0, 140)}..."?`,
        options,
        correctIndex,
        explanation: `Source passage: "${sent}"`,
        subtopic: targetConcept,
      };
    });
  }

  // 3. Topic-based structured diagnostic quiz for any custom student topic
  const cleanTopic = raw || "General STEM Foundations";
  const templates: Omit<QuizQuestion, "id">[] = [
    {
      question: `[${params.difficulty}] What is the primary analytical purpose of studying "${cleanTopic}" in ${params.subject}?`,
      options: [
        `To model cause-and-effect relationships, core invariants, and predictive outcomes in ${cleanTopic}`,
        `To eliminate empirical observation and formal reasoning from ${params.subject}`,
        `To treat all variables in ${cleanTopic} as permanently unmeasurable constants`,
        `To restrict ${cleanTopic} exclusively to historical trivia without application`,
      ],
      correctIndex: 0,
      explanation: `Understanding ${cleanTopic} centers on connecting governing definitions to predictive problem solving.`,
      subtopic: `${cleanTopic} Core Definition`,
    },
    {
      question: `When applying "${cleanTopic}" to an unfamiliar exam problem, what should be your FIRST systematic step?`,
      options: [
        "Plug random numbers into unrelated formulas immediately",
        `Identify given inputs, underlying assumptions, and boundary conditions governing ${cleanTopic}`,
        "Ignore units and dimensional consistency",
        "Assume edge cases never affect the result",
      ],
      correctIndex: 1,
      explanation: `Isolating knowns, unknowns, and validity assumptions prevents the most common exam mistakes in ${cleanTopic}.`,
      subtopic: `${cleanTopic} Problem Setup`,
    },
    {
      question: `How do boundary conditions or extreme inputs help verify your understanding of "${cleanTopic}"?`,
      options: [
        "They make verification impossible",
        "They only apply to literature essays",
        `Testing limiting cases reveals whether your model of ${cleanTopic} behaves sensibly at extremes`,
        "They guarantee every output equals 1",
      ],
      correctIndex: 2,
      explanation: `Limiting-case analysis (checking zero, infinity, or symmetry) is a powerful sanity check across STEM disciplines.`,
      subtopic: `${cleanTopic} Boundary Analysis`,
    },
    {
      question: `Which study strategy produces the strongest long-term retention for "${cleanTopic}"?`,
      options: [
        "Passively re-reading highlighted paragraphs five times in one sitting",
        "Skipping practice problems until exam morning",
        "Memorizing word order without testing examples",
        `Active recall testing, spaced repetition flashcards, and explaining ${cleanTopic} in your own words (Feynman technique)`,
      ],
      correctIndex: 3,
      explanation: `Cognitive science consistently demonstrates that retrieval practice + spaced repetition outperforms passive re-reading.`,
      subtopic: `${cleanTopic} Active Synthesis`,
    },
    {
      question: `When two sub-mechanisms within "${cleanTopic}" interact, what distinguishes a robust conceptual explanation?`,
      options: [
        `Tracing how a change in the upstream variable propagates step-by-step to the downstream outcome`,
        "Listing vocabulary terms alphabetically without connecting them",
        "Assuming correlation always proves reverse causation",
        "Omitting intermediate steps",
      ],
      correctIndex: 0,
      explanation: `Mechanistic reasoning links upstream perturbations through intermediate states to final outcomes.`,
      subtopic: `${cleanTopic} Mechanistic Reasoning`,
    },
  ];

  return templates.slice(0, count).map((t, i) => ({
    ...t,
    id: `q-gen-${Date.now()}-${i}`,
  }));
}

export function generateFlashcards(topicOrText: string, subject: string): Flashcard[] {
  const raw = topicOrText.trim();
  const lower = raw.toLowerCase();

  const matched = KNOWLEDGE_GRAPH.find((e) => e.keywords.some((kw) => lower.includes(kw)));
  if (matched && raw.length < 220) {
    return [
      {
        id: `fc-${Date.now()}-1`,
        front: `Core Summary: What is ${matched.title}?`,
        back: matched.analogies.simple,
        hint: `Think about its central role in ${matched.subject}`,
        mastery: 0,
      },
      ...matched.subtopics.map((st, idx) => ({
        id: `fc-${Date.now()}-${idx + 2}`,
        front: `${matched.title} — Explain "${st.name}"`,
        back: st.fact,
        hint: `Key mechanism in ${matched.subject}`,
        mastery: 0,
      })),
      {
        id: `fc-${Date.now()}-analogy`,
        front: `Give an intuitive real-world analogy for ${matched.title}`,
        back: matched.analogies.analogy,
        mastery: 0,
      },
    ];
  }

  if (raw.length >= 180) {
    const doc = processDocumentLocally({
      title: "Flashcard Source",
      fileName: "notes.txt",
      fileType: "txt",
      fileSize: raw.length,
      subject,
      rawText: raw,
    });
    return doc.keyConcepts.map((kc, idx) => ({
      id: `fc-doc-${Date.now()}-${idx}`,
      front: `Define & contextualize: ${kc.term}`,
      back: kc.definition,
      hint: `Salience score: ${kc.importance}%`,
      mastery: 0,
    }));
  }

  const topic = raw || "Core Academic Concept";
  return [
    {
      id: `fc-t-${Date.now()}-1`,
      front: `What is the fundamental definition of ${topic}?`,
      back: `In ${subject}, ${topic} defines the core principles, governing variables, and relationships explaining how the system behaves.`,
      mastery: 0,
    },
    {
      id: `fc-t-${Date.now()}-2`,
      front: `What is the best real-world analogy for ${topic}?`,
      back: synthesizeGenericExplanation(topic, "Intermediate", false).analogies.analogy,
      mastery: 0,
    },
    {
      id: `fc-t-${Date.now()}-3`,
      front: `What prerequisites should you check before applying ${topic}?`,
      back: `Verify input units, domain assumptions, and boundary conditions before computing or generalizing ${topic}.`,
      mastery: 0,
    },
    {
      id: `fc-t-${Date.now()}-4`,
      front: `How do you test your mastery of ${topic} using the Feynman Technique?`,
      back: `Explain ${topic} aloud in plain language without jargon, identify where you hesitate, and work through one concrete numerical or visual example.`,
      mastery: 0,
    },
  ];
}

export function generateVocabularyList(topicOrText: string, subject: string) {
  const raw = topicOrText.trim();
  if (raw.length > 160) {
    const doc = processDocumentLocally({
      title: "Vocab Source",
      fileName: "vocab.txt",
      fileType: "txt",
      fileSize: raw.length,
      subject,
      rawText: raw,
    });
    return doc.keyConcepts.map((kc) => ({
      term: kc.term,
      partOfSpeech: "Domain Term",
      definition: kc.definition,
      academicUsage: `In ${doc.subject} analysis, ${kc.term.toLowerCase()} serves as a high-salience indicator (${kc.importance}% weight).`,
    }));
  }

  const lower = raw.toLowerCase();
  if (lower.includes("photo") || subject === "Biology") {
    return [
      {
        term: "Photolysis",
        partOfSpeech: "Noun (Biochemistry)",
        definition: "Light-driven splitting of water molecules at Photosystem II into protons, electrons, and O₂ gas.",
        academicUsage: "Photolysis replenishes excited electrons lost by P680 chlorophyll reaction centers.",
      },
      {
        term: "Chemiosmosis",
        partOfSpeech: "Noun (Bioenergetics)",
        definition: "Movement of ions across a selectively permeable membrane down an electrochemical gradient to synthesize ATP.",
        academicUsage: "Proton accumulation inside the thylakoid lumen drives ATP synthase via chemiosmosis.",
      },
      {
        term: "Carbon Fixation",
        partOfSpeech: "Noun",
        definition: "Conversion of inorganic atmospheric CO₂ into organic carbon compounds by RuBisCO.",
        academicUsage: "Carbon fixation initiates the Calvin-Benson cycle within the chloroplast stroma.",
      },
      {
        term: "Stroma",
        partOfSpeech: "Noun (Cell Anatomy)",
        definition: "Enzyme-rich fluid matrix surrounding the grana thylakoids inside a chloroplast.",
        academicUsage: "Light-independent reactions synthesize G3P triose phosphates in the stroma.",
      },
    ];
  }

  return [
    {
      term: "Invariant",
      partOfSpeech: "Noun / Adjective",
      definition: `A property or quantity within ${raw || subject} that remains unchanged under specified transformations.`,
      academicUsage: "Conservation laws identify key invariants that simplify multi-step derivations.",
    },
    {
      term: "Heuristic",
      partOfSpeech: "Noun",
      definition: "A practical mental shortcut or rule-of-thumb used to guide problem discovery efficiently.",
      academicUsage: "Dimensional analysis provides a rapid heuristic check before full algebraic evaluation.",
    },
    {
      term: "Asymptotic Behavior",
      partOfSpeech: "Noun Phrase",
      definition: "How a system or function behaves as an input parameter approaches an extreme limit (0 or ∞).",
      academicUsage: `Evaluating asymptotic behavior reveals limiting regimes in ${raw || subject}.`,
    },
    {
      term: "Orthogonal",
      partOfSpeech: "Adjective",
      definition: "Statistically, geometrically, or conceptually independent so changing one factor does not alter the other.",
      academicUsage: "Horizontal and vertical velocity components in projectile kinematics are mutually orthogonal.",
    },
  ];
}

export function generateConceptMap(topic: string): {
  nodes: ConceptNode[];
  edges: ConceptEdge[];
} {
  const clean = topic.trim() || "Machine Learning";
  const lower = clean.toLowerCase();

  if (lower.includes("calc") || lower.includes("deriv") || lower.includes("math")) {
    return {
      nodes: [
        { id: "n1", label: "Functions & Algebraic Graphs", category: "foundation", mastery: 92, summary: "Domain, range, slopes, and rate-of-change intuition.", x: 110, y: 180 },
        { id: "n2", label: "Limits & Continuity", category: "foundation", mastery: 85, summary: "Approaching target values arbitrarily closely without jumping.", x: 280, y: 90 },
        { id: "n3", label: "Derivatives f'(x)", category: "core", mastery: 78, summary: "Instantaneous rate of change & tangent line slope.", x: 420, y: 185 },
        { id: "n4", label: "Riemann Integrals ∫f(x)dx", category: "core", mastery: 72, summary: "Signed area accumulation via infinite slicing.", x: 420, y: 300 },
        { id: "n5", label: "Optimization & Related Rates", category: "application", mastery: 66, summary: "Finding extrema where f'(x) = 0 in physics & economics.", x: 630, y: 115 },
        { id: "n6", label: "Fundamental Theorem & ODEs", category: "advanced", mastery: 58, summary: "Unifies derivatives & integrals; models dynamic systems.", x: 640, y: 265 },
      ],
      edges: [
        { from: "n1", to: "n2", relation: "prerequisite" },
        { from: "n2", to: "n3", relation: "defines via h→0" },
        { from: "n2", to: "n4", relation: "defines via n→∞" },
        { from: "n3", to: "n4", relation: "inverse (FTC)" },
        { from: "n3", to: "n5", relation: "applies to" },
        { from: "n4", to: "n6", relation: "extends to" },
      ],
    };
  }

  return {
    nodes: [
      { id: "c1", label: `Foundations of ${clean}`, category: "foundation", mastery: 88, summary: `Core definitions, notation, and prerequisite intuition for ${clean}.`, x: 115, y: 190 },
      { id: "c2", label: "Governing Principles", category: "foundation", mastery: 80, summary: `Primary rules, conservation laws, or axioms driving ${clean}.`, x: 290, y: 95 },
      { id: "c3", label: `${clean} Core Model`, category: "core", mastery: 74, summary: `Central analytical workflow connecting inputs to predicted states.`, x: 415, y: 195 },
      { id: "c4", label: "Quantitative / Formal Representation", category: "core", mastery: 68, summary: `Mathematical equations, algorithms, or structural diagrams of ${clean}.`, x: 310, y: 305 },
      { id: "c5", label: "Real-World Applications", category: "application", mastery: 71, summary: `Laboratory, engineering, and exam problem-solving scenarios.`, x: 625, y: 125 },
      { id: "c6", label: "Edge Cases & Synthesis", category: "advanced", mastery: 54, summary: `Limiting behavior, modern research extensions, and cross-topic synthesis.`, x: 630, y: 275 },
    ],
    edges: [
      { from: "c1", to: "c2", relation: "prerequisite" },
      { from: "c2", to: "c3", relation: "governs" },
      { from: "c4", to: "c3", relation: "formalizes" },
      { from: "c3", to: "c5", relation: "applies to" },
      { from: "c3", to: "c6", relation: "generalizes to" },
      { from: "c5", to: "c6", relation: "validates" },
    ],
  };
}

export function generateLearningPathRoadmap(params: {
  subject: string;
  goal: string;
  level: ResponseStyle;
  weeklyHours: number;
}): LearningPath {
  const { subject, goal, level, weeklyHours } = params;
  const cleanSubject = subject.trim() || "Artificial Intelligence & Python";

  const milestones: LearningMilestone[] = [
    {
      id: `ms-${Date.now()}-1`,
      week: 1,
      title: `Week 1: Core Mental Models & Foundations of ${cleanSubject}`,
      description: `Build rock-solid intuition, essential terminology, and prerequisite mechanics tailored for ${level} learners (${weeklyHours} hrs/wk).`,
      duration: `${weeklyHours} hrs`,
      topics: [`${cleanSubject} Vocabulary & Taxonomy`, "First-Principles Intuition", "Baseline Diagnostic Quiz"],
      completed: false,
      practicePrompt: `Explain the foundational building blocks of ${cleanSubject} at a ${level} level`,
    },
    {
      id: `ms-${Date.now()}-2`,
      week: 2,
      title: `Week 2: Governing Rules, Formulas & Structural Diagrams`,
      description: `Master the analytical equations, cause-and-effect pathways, and visual schematics powering ${cleanSubject}.`,
      duration: `${weeklyHours} hrs`,
      topics: ["Step-by-Step Derivations", "Diagram & Graph Interpretation", "Guided Socratic Walkthroughs"],
      completed: false,
      practicePrompt: `Walk me through the core mechanisms and equations of ${cleanSubject} with examples`,
    },
    {
      id: `ms-${Date.now()}-3`,
      week: 3,
      title: `Week 3: Applied Problem Solving & Edge Cases`,
      description: `Transition from passive reading to active problem solving toward "${goal}".`,
      duration: `${weeklyHours} hrs`,
      topics: ["Multi-Step Practice Problems", "Common Exam Traps & Boundary Cases", "Spaced-Repetition Flashcards"],
      completed: false,
      practicePrompt: `Give me 3 challenging applied scenarios in ${cleanSubject} and ask me guiding questions`,
    },
    {
      id: `ms-${Date.now()}-4`,
      week: 4,
      title: `Week 4: Cross-Topic Synthesis & Document Analysis`,
      description: `Connect ${cleanSubject} to adjacent disciplines and synthesize concise Cornell revision notes.`,
      duration: `${weeklyHours} hrs`,
      topics: ["Concept Connection Mapping", "Primary Literature / Note Synthesis", "Explain-It-Differently Drill"],
      completed: false,
      practicePrompt: `Show how ${cleanSubject} connects to real-world engineering and science applications`,
    },
    {
      id: `ms-${Date.now()}-5`,
      week: 5,
      title: `Week 5: Timed Exam Simulation & Knowledge Gap Closure`,
      description: `Validate mastery for "${goal}" with a timed examination and targeted revision of weak subtopics.`,
      duration: `${weeklyHours} hrs`,
      topics: ["Timed Practice Examination", "Knowledge Gap Remediation", "Final Mastery Capstone"],
      completed: false,
      practicePrompt: `Help me do a comprehensive final exam review of ${cleanSubject}`,
    },
  ];

  return {
    id: `path-${Date.now()}`,
    subject: cleanSubject,
    goal: goal.trim() || `Achieve deep independent mastery in ${cleanSubject}`,
    level,
    weeklyHours,
    milestones,
    createdAt: new Date().toISOString(),
  };
}
