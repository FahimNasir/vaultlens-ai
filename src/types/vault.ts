export type InferenceSourceType = "ON_DEVICE" | "IN_CLOUD" | "UNKNOWN";

export type RoutingStrategy =
  | "ONLY_ON_DEVICE"
  | "PREFER_ON_DEVICE"
  | "PREFER_IN_CLOUD"
  | "ONLY_IN_CLOUD";

export interface HybridTelemetry {
  inferenceSource: InferenceSourceType;
  strategyUsed: RoutingStrategy;
  latencyMs: number;
  isOffline: boolean;
  piiStrippedLocally: boolean;
  estimatedCloudCostUsd: number;
  routingReason: string;
  modelLabel: string;
  timestamp: string;
}

export interface LocalExtractionResult {
  documentType: string;
  riskLevel: "LOW" | "MEDIUM" | "HIGH";
  summary: string;
  detectedPiiTypes: string[];
  redactedText: string;
  actionItems: string[];
  extractedFields: Array<{
    key: string;
    value: string;
  }>;
}

export interface CloudVerificationResult {
  complianceAnalysis: string;
  verifiedClaims: string[];
  recommendations: string[];
}

export interface VaultRecord {
  id: string;
  title: string;
  rawInput: string;
  imagePreviewDataUrl?: string;
  localExtraction: LocalExtractionResult;
  localTelemetry: HybridTelemetry;
  cloudVerification?: CloudVerificationResult;
  cloudTelemetry?: HybridTelemetry;
  createdAt: string;
}

export type NanoAvailabilityStatus =
  | "available"
  | "downloadable"
  | "downloading"
  | "unavailable"
  | "unsupported";