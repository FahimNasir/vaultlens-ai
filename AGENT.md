# AGENT.md — VaultLens AI Context Guide

This file provides structured context for AI coding assistants working in the `vaultlens-ai` repository.

## Project Overview

**VaultLens AI** is a privacy-first hybrid document and field intelligence web app built for the **#BuildHybridAI 2026 Hackathon**. It combines **on-device inference** (Gemini Nano 4 via Chrome's Prompt API and Firebase AI Logic) with **sanitized cloud escalation** (Gemini 3.5 Flash with Google Search Grounding) and **offline-first persistence** (IndexedDB).

### Tech Stack
- **Frontend**: React 19, TypeScript (~5.7), Vite 6, Tailwind CSS v4 (`@tailwindcss/vite`), `lucide-react`
- **AI & Backend**: `firebase` (`^13.4.0` — `firebase/app`, `firebase/app-check`, `firebase/ai`)
- **Offline Storage**: `idb` (`^8.0.1`) wrapping browser IndexedDB

---

## Core Architecture

### 1. Two-Tier Hybrid AI Routing (`src/services/hybridRouter.ts`)
- **Tier 1 — On-Device Privacy Shield (`analyzeDocumentLocally`)**:
  - Uses `getGenerativeModel` with `InferenceMode.ONLY_ON_DEVICE` (when `strictLocalOnly` is `true`) or `InferenceMode.PREFER_ON_DEVICE`.
  - Cloud fallback model (when not strictly locked): `gemini-3.5-flash-lite`.
  - Uses `Schema.object` (`localExtractionSchema`) for deterministic JSON extraction (`documentType`, `riskLevel`, `summary`, `detectedPiiTypes`, `redactedText`, `actionItems`, `extractedFields`).
  - Supports optional multimodal image input (`imageBase64` + `imageMimeType` as `InlineDataPart`).
- **Tier 2 — Sanitized Cloud Escalation (`escalateSanitizedToCloud`)**:
  - **Privacy invariant**: Accepts **only** `redactedText` produced by Tier 1—never raw unredacted input.
  - Uses `InferenceMode.PREFER_IN_CLOUD` targeting `gemini-3.5-flash`, with optional Google Search Grounding (`tools: [{ googleSearch: {} }]`).
  - Uses `Schema.object` (`cloudVerificationSchema`) returning `complianceAnalysis`, `verifiedClaims`, and `recommendations`.
  - Gracefully degrades to Gemini Nano 4 if connectivity drops.
- **Nano Availability & Warmup**:
  - `checkNanoAvailability()` and `triggerNanoWarmup()` inspect and initialize `globalThis.LanguageModel` (Chrome Prompt API).
- **Telemetry**:
  - Reads `result.response.inferenceSource` (`"ON_DEVICE" | "IN_CLOUD" | "UNKNOWN"`) to populate `HybridTelemetry` for the UI HUD.

### 2. Firebase & App Check (`src/services/firebase.ts`)
- Initializes Firebase from `VITE_FIREBASE_*` environment variables (see `.env.example`).
- Sets `FIREBASE_APPCHECK_DEBUG_TOKEN` when `VITE_APPCHECK_DEBUG_TOKEN` is configured.
- Initializes Firebase App Check (`ReCaptchaEnterpriseProvider` with `VITE_RECAPTCHA_SITE_KEY`) and Firebase AI Logic (`getAI(app, { backend: new GoogleAIBackend() })`).

### 3. Local Vault Persistence (`src/services/vaultDb.ts`)
- IndexedDB database: `vaultlens-hybrid-db` (version `1`), object store `records` (keyPath `"id"`, index `"by-date"` on `"createdAt"`).
- Exports `saveVaultRecord`, `listVaultRecords` (newest first), and `deleteVaultRecord`.

### 4. Types, Data & UI
- `src/types/vault.ts`: Core domain types (`InferenceSourceType`, `RoutingStrategy`, `HybridTelemetry`, `LocalExtractionResult`, `CloudVerificationResult`, `VaultRecord`, `NanoAvailabilityStatus`).
- `src/data/sampleDocs.ts`: Prebuilt `SAMPLE_SCENARIOS` for quick testing.
- `src/App.tsx`: Top-level state, online/offline listeners, Nano warmup, Tier 1/Tier 2 handlers, and IndexedDB sync.
- `src/components/NanoStatusBanner.tsx`: Displays Gemini Nano 4 readiness, download progress, warmup trigger, and online/offline badge.
- `src/components/DocumentWorkspace.tsx`: Document text/image input, sample loader, privacy/grounding toggles, Tier 1 & Tier 2 actions, redacted/raw toggle, and structured output view.
- `src/components/TelemetryHud.tsx`: Live X-Ray Telemetry HUD comparing Tier 1 and Tier 2 routing, latency, and estimated cloud cost.
- `src/components/VaultHistorySidebar.tsx`: Offline IndexedDB record list with select and delete controls.

---

## Commands

```bash
npm install          # Install dependencies
npm run dev          # Start Vite dev server
npm run build        # Type-check (tsc -b) and build production bundle
npm run preview      # Preview production build
npx tsc --noEmit     # Run TypeScript compiler check without emitting files
```

---

## Conventions & Implementation Notes

1. **Strict TypeScript**: `tsconfig.json` enforces `strict: true`, `noUnusedLocals: true`, `noUnusedParameters: true`, and `types: ["vite/client"]` (required for `import.meta.env`).
2. **Firebase AI `Part` Typing**: In `firebase@^13.4.0` (`@firebase/ai`), `InlineDataPart` requires `type: "inlineData"` alongside `inlineData: { data, mimeType }`.
3. **Privacy Boundary**: Never pass `rawInput` or unredacted PII into `escalateSanitizedToCloud`.
4. **Hosting Headers**: `firebase.json` configures `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp` for all routes.
5. **Chrome Nano Flags**: On-device execution requires Chrome with `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input` enabled.
