import {
  getGenerativeModel,
  InferenceMode,
  Schema,
  type Part,
} from "firebase/ai";
import { ai } from "./firebase";
import type {
  CloudVerificationResult,
  HybridTelemetry,
  InferenceSourceType,
  LocalExtractionResult,
  NanoAvailabilityStatus,
  RoutingStrategy,
} from "../types/vault";

interface ChromeLanguageModel {
  availability: () => Promise<"available" | "downloadable" | "downloading" | "unavailable">;
  create: (options?: {
    monitor?: (m: {
      addEventListener: (
        event: "downloadprogress",
        cb: (e: { loaded: number }) => void
      ) => void;
    }) => void;
  }) => Promise<{ destroy?: () => void }>;
}

function getChromeLanguageModel(): ChromeLanguageModel | undefined {
  return (globalThis as unknown as { LanguageModel?: ChromeLanguageModel })
    .LanguageModel;
}

export async function checkNanoAvailability(): Promise<NanoAvailabilityStatus> {
  const lm = getChromeLanguageModel();
  if (!lm || typeof lm.availability !== "function") {
    return "unsupported";
  }
  try {
    return await lm.availability();
  } catch {
    return "unavailable";
  }
}

export async function triggerNanoWarmup(
  onProgress?: (pct: number) => void
): Promise<NanoAvailabilityStatus> {
  const lm = getChromeLanguageModel();
  if (!lm) return "unsupported";

  const session = await lm.create({
    monitor(m) {
      m.addEventListener("downloadprogress", (e) => {
        onProgress?.(Math.round(e.loaded * 100));
      });
    },
  });
  session.destroy?.();
  return await checkNanoAvailability();
}

/**
 * Safely parses JSON from Gemini Nano 4 or Cloud Gemini even if wrapped
 * in markdown fences (```json ... ```) or preceded by heading text.
 */
function sanitizeNanoJson(raw: string): string {
  // Replace invalid backslash-non-ASCII sequences (e.g. \渀 emitted instead of \n by Gemini Nano)
  return raw.replace(/\\[^\x20-\x7E]/g, "\\n");
}

function parseModelJson<T>(rawText: string): T {
  const cleaned = sanitizeNanoJson(rawText.trim());

  // 1. Direct parse if already clean JSON
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    // Continue to extraction
  }

  // 2. Strip ```json ... ``` code blocks if present
  const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (fenceMatch?.[1]) {
    try {
      return JSON.parse(fenceMatch[1].trim()) as T;
    } catch {
      // Continue to brace extraction
    }
  }

  // 3. Extract outermost { ... } JSON object
  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    const candidate = cleaned.slice(firstBrace, lastBrace + 1);
    return JSON.parse(candidate) as T;
  }

  throw new Error(`Model did not return a JSON object. Raw output: ${cleaned.slice(0, 140)}...`);
}

const localExtractionSchema = Schema.object({
  properties: {
    documentType: Schema.string({
      description: "Category such as Medical Intake, Contract, Invoice, Field Note, or Receipt",
    }),
    riskLevel: Schema.enumString({
      enum: ["LOW", "MEDIUM", "HIGH"],
      description: "Privacy/compliance risk based on PII density",
    }),
    summary: Schema.string({
      description: "Concise 2-sentence summary of the document",
    }),
    detectedPiiTypes: Schema.array({
      items: Schema.string(),
      description: "List of PII categories found, e.g., Full Name, DOB, Phone, Email, Address, MRN",
    }),
    redactedText: Schema.string({
      description:
        "Original text with personal names, phone numbers, IDs, emails, and addresses replaced with [REDACTED_TYPE]",
    }),
    actionItems: Schema.array({
      items: Schema.string(),
      description: "Actionable next steps extracted from the text or image",
    }),
    extractedFields: Schema.array({
      items: Schema.object({
        properties: {
          key: Schema.string(),
          value: Schema.string(),
        },
        required: ["key", "value"],
      }),
      description: "Key structured entities (dates, totals, IDs, vitals, clauses)",
    }),
  },
  required: [
    "documentType",
    "riskLevel",
    "summary",
    "detectedPiiTypes",
    "redactedText",
    "actionItems",
    "extractedFields",
  ],
});

/**
 * TIER 1: Local-First Extraction & PII Shield
 */
export async function analyzeDocumentLocally(params: {
  text: string;
  imageBase64?: string;
  imageMimeType?: "image/jpeg" | "image/png";
  strictLocalOnly: boolean;
}): Promise<{
  extraction: LocalExtractionResult;
  telemetry: HybridTelemetry;
}> {
  const start = performance.now();
  const isOffline = !navigator.onLine;
  const mode = params.strictLocalOnly
    ? InferenceMode.ONLY_ON_DEVICE
    : InferenceMode.PREFER_ON_DEVICE;

  const strategyUsed: RoutingStrategy = params.strictLocalOnly
    ? "ONLY_ON_DEVICE"
    : "PREFER_ON_DEVICE";

  const model = getGenerativeModel(ai, {
    mode,
    inCloudParams: {
      model: "gemini-3.5-flash-lite",
    },
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: localExtractionSchema,
      temperature: 0.1,
    },
  });

  const prompt = `Return ONLY valid raw JSON (no markdown, no headings, no backticks) matching this exact structure:
{
  "documentType": "string",
  "riskLevel": "LOW" | "MEDIUM" | "HIGH",
  "summary": "2-sentence summary",
  "detectedPiiTypes": ["Full Name", "Phone"],
  "redactedText": "full text with personal names, phones, emails, addresses, and IDs replaced by [REDACTED_NAME], [REDACTED_PHONE], [REDACTED_ID], etc.",
  "actionItems": ["step 1", "step 2"],
  "extractedFields": [{"key": "Date", "value": "..."}]
}

Document${params.imageBase64 ? " and attached image" : ""}:
${params.text || "(Analyze attached image)"}`;

  const parts: Array<string | Part> = [prompt];
  if (params.imageBase64 && params.imageMimeType) {
    parts.push({
      type: "inlineData",
      inlineData: {
        data: params.imageBase64,
        mimeType: params.imageMimeType,
      },
    });
  }

  const result = await model.generateContent(parts);
  const latencyMs = Math.round(performance.now() - start);
  const rawOutput = result.response.text();
  const extraction = parseModelJson<LocalExtractionResult>(rawOutput);

  const rawSource = (
    result.response as unknown as { inferenceSource?: string }
  ).inferenceSource;

  const inferenceSource: InferenceSourceType =
    rawSource?.toUpperCase() === "ON_DEVICE"
      ? "ON_DEVICE"
      : rawSource?.toUpperCase() === "IN_CLOUD"
        ? "IN_CLOUD"
        : isOffline
          ? "ON_DEVICE"
          : "UNKNOWN";

  const isOnDevice = inferenceSource === "ON_DEVICE";

  return {
    extraction,
    telemetry: {
      inferenceSource,
      strategyUsed,
      latencyMs,
      isOffline,
      piiStrippedLocally: isOnDevice,
      estimatedCloudCostUsd: isOnDevice ? 0 : 0.0004,
      routingReason: params.strictLocalOnly
        ? "Privacy Shield Locked: Strictly on-device execution enforced"
        : isOnDevice
          ? "Executed locally on Gemini Nano 4 via Chrome Prompt API"
          : "Gemini Nano unavailable on host; seamless Firebase AI Logic cloud fallback",
      modelLabel: isOnDevice ? "Gemini Nano 4 (On-Device)" : "Gemini 3.5 Flash-Lite (Cloud)",
      timestamp: new Date().toISOString(),
    },
  };
}

/**
 * TIER 2: Sanitized Cloud Deep-Dive & Grounding Escalation
 */
// export async function escalateSanitizedToCloud(params: {
//   redactedText: string;
//   documentType: string;
//   enableWebGrounding: boolean;
// }): Promise<{
//   verification: CloudVerificationResult;
//   telemetry: HybridTelemetry;
// }> {
//   const start = performance.now();
//   const isOffline = !navigator.onLine;
//   const mode = isOffline ? InferenceMode.PREFER_IN_CLOUD : InferenceMode.ONLY_IN_CLOUD;

//   const prompt = `Return ONLY valid raw JSON (no markdown, no backticks) with keys "complianceAnalysis" (string), "verifiedClaims" (string[]), and "recommendations" (string[]).
// Review this PII-REDACTED ${params.documentType} summary and provide deep regulatory/clinical/market verification and actionable recommendations:

// ${params.redactedText}`;

//   const runCloudRequest = async (withSearch: boolean) => {
//     const model = getGenerativeModel(ai, {
//       mode,
//       inCloudParams: {
//         model: "gemini-3.5-flash-lite",
//         ...(withSearch ? { tools: [{ googleSearch: {} }] } : {}),
//       },
//       generationConfig: {
//         responseMimeType: "application/json",
//         responseSchema: cloudVerificationSchema,
//         temperature: 0.2,
//       },
//     });
//     return await model.generateContent(prompt);
//   };

//   let result;
//   let usedGrounding = params.enableWebGrounding;

//   try {
//     result = await runCloudRequest(params.enableWebGrounding);
//   } catch (err) {
//     // Free-tier API keys often have 0 quota for Google Search Grounding (429).
//     // Automatically retry standard cloud inference if grounding hits quota.
//     if (params.enableWebGrounding) {
//       usedGrounding = false;
//       result = await runCloudRequest(false);
//     } else {
//       throw err;
//     }
//   }

//   const latencyMs = Math.round(performance.now() - start);
//   const verification = parseModelJson<CloudVerificationResult>(result.response.text());

//   const rawSource = (
//     result.response as unknown as { inferenceSource?: string }
//   ).inferenceSource;

//   const inferenceSource: InferenceSourceType =
//     rawSource?.toUpperCase() === "ON_DEVICE"
//       ? "ON_DEVICE"
//       : rawSource?.toUpperCase() === "IN_CLOUD"
//         ? "IN_CLOUD"
//         : isOffline
//           ? "ON_DEVICE"
//           : "IN_CLOUD";

//   const isOnDevice = inferenceSource === "ON_DEVICE";

//   return {
//     verification,
//     telemetry: {
//       inferenceSource,
//       strategyUsed: isOffline ? "PREFER_IN_CLOUD" : "ONLY_IN_CLOUD",
//       latencyMs,
//       isOffline,
//       piiStrippedLocally: true,
//       estimatedCloudCostUsd: isOnDevice ? 0 : 0.0012,
//       routingReason: isOnDevice
//         ? "Device offline during escalation; gracefully degraded to Gemini Nano 4"
//         : usedGrounding
//           ? "Escalated PII-redacted payload to Gemini 3.5 Flash Lite with Google Search Grounding"
//           : "Escalated PII-redacted payload to Gemini 3.5 Flash Lite for cloud compliance reasoning",
//       modelLabel: isOnDevice
//         ? "Gemini Nano 4 (Offline Fallback)"
//         : "Gemini 3.5 Flash Lite (Cloud)",
//       timestamp: new Date().toISOString(),
//     },
//   };
// }

const CLOUD_FALLBACK_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.8-flash",
  "gemini-4-hydrogen",
] as const;

export async function escalateSanitizedToCloud(params: {
  redactedText: string;
  documentType: string;
  enableWebGrounding: boolean;
}): Promise<{
  verification: CloudVerificationResult;
  telemetry: HybridTelemetry;
}> {
  const start = performance.now();
  const isOffline = !navigator.onLine;
  const mode = isOffline ? InferenceMode.PREFER_IN_CLOUD : InferenceMode.ONLY_IN_CLOUD;

  const prompt = `Return ONLY valid raw JSON (no markdown, no backticks) with keys "complianceAnalysis" (string), "verifiedClaims" (string[]), and "recommendations" (string[]).
Review this PII-REDACTED ${params.documentType} summary and provide deep regulatory/clinical/market verification and actionable recommendations:

${params.redactedText}`;

  const callCloudModel = async (modelName: string, withSearch: boolean) => {
    const model = getGenerativeModel(ai, {
      mode,
      inCloudParams: {
        model: modelName,
        ...(withSearch ? { tools: [{ googleSearch: {} }] } : {}),
      },
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: cloudVerificationSchema,
        temperature: 0.2,
      },
    });
    return await model.generateContent(prompt);
  };

  let result;
  let activeModel: string = CLOUD_FALLBACK_MODELS[0];
  let usedGrounding = params.enableWebGrounding;
  let lastError: unknown;

  for (const candidateModel of CLOUD_FALLBACK_MODELS) {
    activeModel = candidateModel;
    try {
      result = await callCloudModel(candidateModel, params.enableWebGrounding);
      break;
    } catch (err) {
      lastError = err;
      // If grounding triggers a quota/service error on the first model, retry without search
      if (params.enableWebGrounding) {
        try {
          usedGrounding = false;
          result = await callCloudModel(candidateModel, false);
          break;
        } catch (retryErr) {
          lastError = retryErr;
        }
      }
      // Brief backoff before trying the next model in the fallback chain
      await new Promise((r) => setTimeout(r, 600));
    }
  }

  if (!result) {
    throw lastError instanceof Error
      ? lastError
      : new Error("All cloud fallback models are temporarily busy. Please retry.");
  }

  const latencyMs = Math.round(performance.now() - start);
  const verification = parseModelJson<CloudVerificationResult>(result.response.text());

  const rawSource = (
    result.response as unknown as { inferenceSource?: string }
  ).inferenceSource;

  const inferenceSource: InferenceSourceType =
    rawSource?.toUpperCase() === "ON_DEVICE"
      ? "ON_DEVICE"
      : rawSource?.toUpperCase() === "IN_CLOUD"
        ? "IN_CLOUD"
        : isOffline
          ? "ON_DEVICE"
          : "IN_CLOUD";

  const isOnDevice = inferenceSource === "ON_DEVICE";

  return {
    verification,
    telemetry: {
      inferenceSource,
      strategyUsed: isOffline ? "PREFER_IN_CLOUD" : "ONLY_IN_CLOUD",
      latencyMs,
      isOffline,
      piiStrippedLocally: true,
      estimatedCloudCostUsd: isOnDevice ? 0 : 0.0012,
      routingReason: isOnDevice
        ? "Device offline during escalation; gracefully degraded to Gemini Nano 4"
        : usedGrounding
          ? `Escalated PII-redacted payload to ${activeModel} with Google Search Grounding`
          : `Escalated PII-redacted payload to ${activeModel} for cloud compliance reasoning`,
      modelLabel: isOnDevice
        ? "Gemini Nano 4 (Offline Fallback)"
        : `${activeModel} (Cloud)`,
      timestamp: new Date().toISOString(),
    },
  };
}

const cloudVerificationSchema = Schema.object({
  properties: {
    complianceAnalysis: Schema.string({
      description:
        "Detailed regulatory, legal, or market benchmark analysis based on the anonymized document",
    }),
    verifiedClaims: Schema.array({
      items: Schema.string(),
      description: "Key facts or clauses verified against current standards or web sources",
    }),
    recommendations: Schema.array({
      items: Schema.string(),
      description: "Concrete risk-mitigation or negotiation recommendations",
    }),
  },
  required: ["complianceAnalysis", "verifiedClaims", "recommendations"],
});
