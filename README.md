# VaultLens AI — Privacy-First Hybrid Document & Field Intelligence

Built for the **#BuildHybridAI 2026 Hackathon** using **Firebase AI Logic**, **Firebase App Check**, and **Gemini Nano 4** on Chrome.

## Architecture Overview
1. **Tier 1 — On-Device Privacy Shield (`ONLY_ON_DEVICE` / `PREFER_ON_DEVICE`)**:
   - Uses `firebase/ai` (`getGenerativeModel` + `Schema`) to run structured entity extraction, multimodal receipt/document inspection, and PII redaction locally via Gemini Nano 4 in Chrome.
   - Works **100% offline** with IndexedDB persistence and `$0.00` cloud inference cost.
2. **Tier 2 — Sanitized Cloud Escalation (`PREFER_IN_CLOUD` + Google Search Grounding)**:
   - Escalates **only the locally redacted payload** to `gemini-3.5-flash` via Firebase AI Logic for deep compliance auditing and live web verification—falling back gracefully to Gemini Nano 4 if connectivity drops mid-workflow.
3. **Live X-Ray Telemetry HUD**:
   - Reads `result.response.inferenceSource` (`ON_DEVICE` vs. `IN_CLOUD`) on every request to display verifiable execution routing, latency, and PII protection status.

## Quickstart
1. Enable Chrome Gemini Nano flags:
   - `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input` -> **Enabled**
2. Install & run:
   ```bash
   npm install
   cp .env.example .env
   npm run dev