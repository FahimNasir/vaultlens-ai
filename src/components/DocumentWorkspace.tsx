import { useState, type ChangeEvent } from "react";
import {
  Shield,
  Sparkles,
  CloudLightning,
  ImagePlus,
  Loader2,
  Eye,
  EyeOff,
  CheckSquare,
  Globe,
  AlertCircle,
} from "lucide-react";
import { SAMPLE_SCENARIOS } from "../data/sampleDocs";
import type {
  CloudVerificationResult,
  LocalExtractionResult,
} from "../types/vault";

interface Props {
  inputText: string;
  onChangeText: (val: string) => void;
  imagePreview: string | null;
  onImageSelected: (base64: string, mimeType: "image/jpeg" | "image/png", previewUrl: string) => void;
  onClearImage: () => void;
  strictLocalOnly: boolean;
  onToggleStrictLocal: (val: boolean) => void;
  enableWebGrounding: boolean;
  onToggleWebGrounding: (val: boolean) => void;
  isAnalyzingLocal: boolean;
  isEscalatingCloud: boolean;
  isOffline: boolean;
  errorMsg: string | null;
  extraction: LocalExtractionResult | null;
  cloudVerification: CloudVerificationResult | null;
  onRunLocalAnalysis: () => void;
  onRunCloudEscalation: () => void;
}

export function DocumentWorkspace({
  inputText,
  onChangeText,
  imagePreview,
  onImageSelected,
  onClearImage,
  strictLocalOnly,
  onToggleStrictLocal,
  enableWebGrounding,
  onToggleWebGrounding,
  isAnalyzingLocal,
  isEscalatingCloud,
  isOffline,
  errorMsg,
  extraction,
  cloudVerification,
  onRunLocalAnalysis,
  onRunCloudEscalation,
}: Props) {
  const [showRedacted, setShowRedacted] = useState(true);

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== "image/jpeg" && file.type !== "image/png") {
      alert("Gemini Nano multimodal input supports JPEG and PNG images.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const base64 = dataUrl.split(",")[1];
      onImageSelected(base64, file.type as "image/jpeg" | "image/png", dataUrl);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Input Card */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
            1. Sensitive Document or Field Capture
          </span>
          <div className="flex flex-wrap gap-1.5">
            {SAMPLE_SCENARIOS.map((sample) => (
              <button
                key={sample.id}
                onClick={() => onChangeText(sample.content)}
                className="rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1 text-xs text-slate-200 hover:border-emerald-500/50 hover:text-emerald-300 transition cursor-pointer"
              >
                {sample.label}
              </button>
            ))}
          </div>
        </div>

        <textarea
          value={inputText}
          onChange={(e) => onChangeText(e.target.value)}
          rows={7}
          placeholder="Paste a medical intake note, contract clause, invoice, or offline field report..."
          className="w-full rounded-xl border border-slate-800 bg-slate-950 p-3.5 text-sm text-slate-100 placeholder-slate-500 focus:border-emerald-500 focus:outline-none font-mono leading-relaxed"
        />

        {/* Image Attachment + Privacy Lock Controls */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 transition cursor-pointer">
              <ImagePlus className="h-3.5 w-3.5 text-emerald-400" />
              Attach Receipt / Doc Photo (JPEG/PNG)
              <input
                type="file"
                accept="image/jpeg,image/png"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>

            {imagePreview && (
              <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-950/20 px-2.5 py-1">
                <img
                  src={imagePreview}
                  alt="Uploaded preview"
                  className="h-7 w-7 rounded object-cover"
                />
                <span className="text-xs text-emerald-300">Image attached</span>
                <button
                  onClick={onClearImage}
                  className="text-xs text-slate-400 hover:text-rose-400 ml-1 cursor-pointer"
                >
                  ×
                </button>
              </div>
            )}
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={strictLocalOnly}
              onChange={(e) => onToggleStrictLocal(e.target.checked)}
              className="rounded border-slate-700 bg-slate-900 text-emerald-500 focus:ring-emerald-500"
            />
            <Shield className="h-3.5 w-3.5 text-emerald-400" />
            <span>
              Strict Local Shield (<code>ONLY_ON_DEVICE</code>)
            </span>
          </label>
        </div>

        {errorMsg && (
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-950/30 p-3 text-xs text-rose-200">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            onClick={onRunLocalAnalysis}
            disabled={isAnalyzingLocal || (!inputText.trim() && !imagePreview)}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50 transition cursor-pointer"
          >
            {isAnalyzingLocal ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            Analyze & Redact Locally
          </button>

          {extraction && (
            <div className="flex flex-wrap items-center gap-2 ml-auto">
              <label className="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer mr-2">
                <input
                  type="checkbox"
                  checked={enableWebGrounding}
                  onChange={(e) => onToggleWebGrounding(e.target.checked)}
                  className="rounded border-slate-700 bg-slate-900 text-sky-500"
                />
                <Globe className="h-3.5 w-3.5 text-sky-400" />
                Google Search Grounding
              </label>

              <button
                onClick={onRunCloudEscalation}
                disabled={isEscalatingCloud}
                className="inline-flex items-center gap-2 rounded-xl border border-sky-500/50 bg-sky-500/15 px-4 py-2.5 text-sm font-semibold text-sky-300 hover:bg-sky-500/25 disabled:opacity-50 transition cursor-pointer"
              >
                {isEscalatingCloud ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CloudLightning className="h-4 w-4" />
                )}
                {isOffline
                  ? "Escalate (Offline Fallback Test)"
                  : "Escalate Redacted Payload to Cloud"}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Stage 1 Output: Local Structured Extraction & PII Redaction */}
      {extraction && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-emerald-500/15 px-2.5 py-1 text-xs font-bold text-emerald-300 border border-emerald-500/30">
                {extraction.documentType}
              </span>
              <span
                className={`rounded-md px-2.5 py-1 text-xs font-bold ${
                  extraction.riskLevel === "HIGH"
                    ? "bg-rose-500/20 text-rose-300"
                    : extraction.riskLevel === "MEDIUM"
                      ? "bg-amber-500/20 text-amber-300"
                      : "bg-slate-800 text-slate-300"
                }`}
              >
                PII Risk: {extraction.riskLevel}
              </span>
            </div>

            <button
              onClick={() => setShowRedacted(!showRedacted)}
              className="inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-white cursor-pointer"
            >
              {showRedacted ? (
                <>
                  <Eye className="h-3.5 w-3.5 text-emerald-400" />
                  Showing Sanitized Output
                </>
              ) : (
                <>
                  <EyeOff className="h-3.5 w-3.5 text-amber-400" />
                  Showing Raw Input
                </>
              )}
            </button>
          </div>

          <p className="text-sm text-slate-200 leading-relaxed">
            {extraction.summary}
          </p>

          {/* Detected PII Badges */}
          {extraction.detectedPiiTypes.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-slate-400 mr-1">Stripped Identifiers:</span>
              {extraction.detectedPiiTypes.map((pii, i) => (
                <span
                  key={i}
                  className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-300"
                >
                  {pii}
                </span>
              ))}
            </div>
          )}

          {/* Sanitized Text Box */}
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              {showRedacted
                ? "Local PII-Redacted Payload (Safe for Cloud Escalation)"
                : "Original Unredacted Text"}
            </div>
            <pre className="whitespace-pre-wrap rounded-xl border border-slate-800 bg-slate-950 p-3.5 text-xs text-emerald-200/90 font-mono leading-relaxed">
              {showRedacted ? extraction.redactedText : inputText}
            </pre>
          </div>

          {/* Structured Key-Values & Action Items */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
              <div className="text-xs font-bold text-slate-300 mb-2">
                Extracted Entities
              </div>
              <dl className="space-y-1.5 text-xs">
                {extraction.extractedFields.map((field, idx) => (
                  <div key={idx} className="flex justify-between gap-2">
                    <dt className="text-slate-400">{field.key}:</dt>
                    <dd className="font-mono text-slate-100 text-right">
                      {field.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
              <div className="text-xs font-bold text-slate-300 mb-2">
                Action Items
              </div>
              <ul className="space-y-1.5 text-xs text-slate-200">
                {extraction.actionItems.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <CheckSquare className="h-3.5 w-3.5 shrink-0 text-emerald-400 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Stage 2 Output: Cloud Grounded Compliance & Verification */}
      {cloudVerification && (
        <div className="rounded-2xl border border-sky-500/40 bg-sky-950/15 p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-sky-500/20 pb-3">
            <CloudLightning className="h-4 w-4 text-sky-400" />
            <h3 className="text-sm font-bold text-sky-200">
              Sanitized Cloud Verification & Compliance Report
            </h3>
          </div>

          <p className="text-sm text-slate-200 leading-relaxed">
            {cloudVerification.complianceAnalysis}
          </p>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-sky-500/20 bg-slate-950/60 p-3.5">
              <div className="text-xs font-bold text-sky-300 mb-2">
                Verified Benchmarks & Findings
              </div>
              <ul className="space-y-1.5 text-xs text-slate-200 list-disc pl-4">
                {cloudVerification.verifiedClaims.map((claim, i) => (
                  <li key={i}>{claim}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-sky-500/20 bg-slate-950/60 p-3.5">
              <div className="text-xs font-bold text-emerald-300 mb-2">
                Recommended Mitigations
              </div>
              <ul className="space-y-1.5 text-xs text-slate-200 list-disc pl-4">
                {cloudVerification.recommendations.map((rec, i) => (
                  <li key={i}>{rec}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}