# Edge Gallery – Intelligence Beyond Connectivity

**Developer:** Kamran Hussain  
**Student ID:** 929-2025  
**Project Domain:** Education & EdTech  
**Project Category:** Offline AI Assistant  
**Application Name:** Edge Gallery  

---

## Project Vision

> *"Edge Gallery is an educational AI assistant designed to make intelligent learning more accessible. It brings together conversational assistance, visual understanding, document analysis and personalized study tools within one unified platform. Its focus on on-device intelligence aims to help learners access useful AI capabilities even when internet connectivity is limited."*

---

## Core Modules & Capabilities

1. **Intelligent AI Chat** — Multi-depth academic explanations (*Beginner, Intermediate, Advanced, Academic*), **Interactive Socratic Mode**, **4-Lens Explain It Differently** (*Simple Language, Real-World Analogy, Concrete Example, Academic Terminology*), searchable conversations, pinning, and `.md` transcript export.
2. **Edge Vision – Image Intelligence** — Upload diagrams/photos, capture live webcam photographs, or inspect STEM diagram presets with Canvas Sobel edge/contrast diagnostics, object identification, equation extraction, visual Q&A, and one-click **Study From Anything** conversion into Study Notes & Flashcards.
3. **Document Intelligence** — Private, zero-cloud ingestion of `.pdf`, `.txt`, `.md`, and `.csv` study materials with TF-IDF concept extraction, executive summarization, Cornell revision notes, and passage-cited Q&A.
4. **Smart Study Studio** — AI Quiz & MCQ Generator, Timed Practice Examination Mode, Flashcard Creator with Spaced Repetition mastery tracking, Topic Simplifier, Automatic Study Notes, Vocabulary Builder, Study Planner, Smart Revision Assistant, Knowledge Gap Detector, and interactive SVG Concept Connection Map.
5. **Mathematics & Science Assistant** — Powered by `mathjs` for symbolic differentiation, step-by-step linear/quadratic/nonlinear equation solving, definite quadrature integration, progressive 3-stage **Hints Before Answers**, live coordinate curve plotting, Physics/Chemistry formula calculators, and randomized practice problems.
6. **Offline AI Engine** — Modular local-first inference supporting the built-in Edge Pedagogical Core (100% offline on any student device), Local Ollama LLMs/VLMs (`http://127.0.0.1:11434`), Browser WebGPU model packs, and an optional Student-Privacy-Gated Cloud AI Bridge.

---

## Running Locally

Needs Node.js 20+. No database: data is saved in your browser.

```bash
npm install
npm run dev
```

### 3. Connecting Optional Local Neural Models (Ollama)
Edge Gallery works immediately out of the box with its built-in Symbolic & Extractive Pedagogical Engine. To pair local neural LLMs and Vision-Language Models completely offline:
```bash
# Install Ollama from https://ollama.com, then allow browser localhost CORS:
OLLAMA_ORIGINS="*" ollama serve

# Pull compact student-friendly models:
ollama pull llama3.2:3b
ollama pull phi3:mini
ollama pull llava:7b
```
Then open **Settings → Offline AI Engine** inside Edge Gallery and click **Test** next to `http://127.0.0.1:11434`.

### 4. Deploying Edge Gallery
- Deploy the Next.js application to any Node.js server, Docker container, campus intranet server, or cloud host (Vercel / Railway / Render).
- Even if a student loses internet connectivity after opening the app, client-side **IndexedDB** (`edge_gallery_offline_vault`) preserves conversations, study tasks, flashcards, and local AI features offline.
