# VaultLens AI — Privacy-First Hybrid Document & Field Intelligence

Built for the **#BuildHybridAI 2026 Hackathon** using **Firebase AI Logic**, **Firebase App Check**, **Gemini Nano 4** (on-device in Chrome), and **Gemini 3.5 Flash-Lite** (cloud).

VaultLens AI solves a core enterprise and field-operations dilemma: **how to get deep AI compliance auditing and live web-grounded verification without ever leaking raw PII (names, MRNs, phone numbers, addresses, or tax IDs) to the cloud.**

---

## Key Features

- **Tier 1 — On-Device Privacy Shield (`ONLY_ON_DEVICE` / `PREFER_ON_DEVICE`)**:
  - Uses `firebase/ai` (`getGenerativeModel` + `Schema.object`) to run structured entity extraction, multimodal image/receipt inspection (`image/jpeg`, `image/png`), and PII redaction locally on **Gemini Nano 4** via Chrome's Prompt API.
  - Works **100% offline** with `$0.00` cloud inference cost and a **Strict Local Privacy Lock** toggle (`InferenceMode.ONLY_ON_DEVICE`).
  - Gracefully falls back to `gemini-3.5-flash-lite` in the cloud when Strict Local Lock is disabled and Nano is unavailable.
- **Tier 2 — Sanitized Cloud Escalation (`ONLY_IN_CLOUD` / `PREFER_IN_CLOUD` + Google Search Grounding)**:
  - Escalates **only the locally redacted payload** (`redactedText`) to `gemini-3.5-flash-lite` via Firebase AI Logic for regulatory, clinical, and market compliance auditing.
  - Supports **Google Search Grounding** (`tools: [{ googleSearch: {} }]`) with automatic retry fallback if free-tier search quota is reached, and gracefully degrades to Gemini Nano 4 if connectivity drops (`PREFER_IN_CLOUD`).
- **Live X-Ray Telemetry HUD**:
  - Inspects `result.response.inferenceSource` (`ON_DEVICE` vs. `IN_CLOUD`) on every request to display verifiable execution routing, active model label, latency (`ms`), PII protection status, and estimated cloud cost.
- **Offline-First Local Vault**:
  - Persists all analyzed records locally in browser **IndexedDB** (`vaultlens-hybrid-db` via `idb`) so field workers and reviewers can inspect history offline.

---

## How the Hybrid Architecture Works

```mermaid
flowchart LR
    Input["Raw Text / Field Image"] --> Tier1["Tier 1: Local-First Extraction\n(Gemini Nano 4 via Firebase AI Logic)"]
    Tier1 -->|"Strict Lock / Offline"| LocalOnly["100% On-Device ($0.00)\nStructured JSON + PII Redaction"]
    LocalOnly --> Vault["IndexedDB Local Vault"]
    LocalOnly -->|"Only Redacted Payload"| Tier2["Tier 2: Cloud Escalation\n(Gemini 3.5 Flash-Lite + Search Grounding)"]
    Tier2 --> Audit["Compliance Analysis &\nVerified Claims"]
    Tier1 -.->|"result.response.inferenceSource"| HUD["X-Ray Telemetry HUD"]
    Tier2 -.->|"result.response.inferenceSource"| HUD
```

1. **Extract & Redact Locally**: Tier 1 produces a typed `LocalExtractionResult` (`documentType`, `riskLevel`, `summary`, `detectedPiiTypes`, `redactedText`, `actionItems`, `extractedFields`).
2. **Enforce Privacy Boundary**: Tier 2 (`escalateSanitizedToCloud`) only accepts `redactedText` and `documentType`—raw PII never leaves the browser.
3. **Verify Execution**: Every call records `HybridTelemetry` (`inferenceSource`, `strategyUsed`, `latencyMs`, `isOffline`, `piiStrippedLocally`, `estimatedCloudCostUsd`, `routingReason`, `modelLabel`).

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, TypeScript, Vite 6, Tailwind CSS v4, Lucide Icons |
| Hybrid AI SDK | Firebase AI Logic (`firebase/ai` v13.4+, `GoogleAIBackend`) |
| On-Device Model | Gemini Nano 4 (Chrome Prompt API / `LanguageModel`) |
| Cloud Model | Gemini 3.5 Flash-Lite (+ Google Search Grounding) |
| Security | Firebase App Check (`ReCaptchaEnterpriseProvider`) |
| Offline Storage | IndexedDB (`idb`) |

---

## Getting Started

### Prerequisites

- **Node.js** `18+` and **npm**
- **Google Chrome** (Canary/Dev/Stable with Gemini Nano 4 Prompt API support for on-device inference)
- A **Firebase project** with:
  - **Firebase AI Logic** (Gemini Developer API) enabled
  - **Firebase App Check** configured with a **reCAPTCHA Enterprise** site key (or a debug token for local development)

### 1. Enable Chrome Gemini Nano Flags

For on-device execution, open Chrome and enable:

- `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input` → **Enabled**

Relaunch Chrome after enabling the flag. Once the app loads, if Nano weights are `downloadable`, click **Warm Up On-Device Model** in the top status banner to download and initialize them.

> **Note**: If Chrome Prompt API is inactive on your device, VaultLens AI automatically routes via Firebase AI Logic cloud fallback unless **Strict Local Privacy Lock** is enabled.

### 2. Install Dependencies

```bash
git clone https://github.com/<your-username>/vaultlens-ai.git
cd vaultlens-ai
npm install
```

### 3. Configure Environment Variables

Copy `.env.example` to `.env` and fill in your Firebase and App Check credentials:

```bash
cp .env.example .env
```

```env
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_APP_ID=your_web_app_id
VITE_RECAPTCHA_SITE_KEY=your_recaptcha_enterprise_site_key
# Optional: set to true or a registered debug UUID during local testing
VITE_APPCHECK_DEBUG_TOKEN=true
```

### 4. Run Locally

```bash
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`).

### 5. Build & Preview Production Bundle

```bash
npm run build
npm run preview
```

### 6. Deploy to Firebase Hosting (Optional)

Update `.firebaserc` with your Firebase project ID, then deploy:

```bash
npm run build
npx firebase deploy --only hosting
```

`firebase.json` is preconfigured with SPA rewrites and `Cross-Origin-Opener-Policy: same-origin` / `Cross-Origin-Embedder-Policy: require-corp` headers.

---

## Built-In Demo Scenarios

Use the scenario pills in the workspace to test each hybrid path immediately:

1. **Clinic Intake (High PII)** — *Privacy Shield Demo*: Extracts medical vitals and action items while stripping patient name, DOB, MRN, phone, email, address, and insurance policy locally.
2. **Enterprise MSA Clause** — *Cloud Escalation Demo*: Redacts counterparty contacts and EIN locally, then escalates the sanitized liability/indemnification text for cloud compliance review.
3. **Offline Field Audit** — *Zero-Network Demo*: Simulates a zero-connectivity substation inspection that runs 100% on-device and saves to IndexedDB.

---

## Project Structure

```text
vaultlens-ai/
├── public/
│   └── favicon.svg                  # App icon
├── src/
│   ├── components/
│   │   ├── DocumentWorkspace.tsx    # Input, toggles, extraction & compliance UI
│   │   ├── NanoStatusBanner.tsx     # Gemini Nano 4 readiness & warmup bar
│   │   ├── TelemetryHud.tsx         # Live X-Ray Telemetry HUD
│   │   └── VaultHistorySidebar.tsx  # Offline IndexedDB history sidebar
│   ├── data/
│   │   └── sampleDocs.ts            # Built-in hackathon demo scenarios
│   ├── services/
│   │   ├── firebase.ts              # Firebase, App Check & AI Logic init
│   │   ├── hybridRouter.ts          # Tier 1 local & Tier 2 cloud routing
│   │   └── vaultDb.ts               # IndexedDB persistence (idb)
│   ├── types/
│   │   └── vault.ts                 # TypeScript domain & telemetry types
│   ├── App.tsx                      # Main application state & orchestration
│   ├── index.css                    # Tailwind CSS entry
│   └── main.tsx                     # React entry point
├── .env.example                     # Environment variable template
├── .firebaserc                      # Firebase project alias config
├── AGENT.md                         # AI coding assistant context guide
├── firebase.json                    # Firebase Hosting config & headers
├── index.html                       # HTML entry with favicon
├── LICENSE                          # Apache License 2.0
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## License

Licensed under the [Apache License 2.0](LICENSE).
