import { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import {
  analyzeDocumentLocally,
  checkNanoAvailability,
  escalateSanitizedToCloud,
  triggerNanoWarmup,
} from "./services/hybridRouter";
import {
  deleteVaultRecord,
  listVaultRecords,
  saveVaultRecord,
} from "./services/vaultDb";
import { SAMPLE_SCENARIOS } from "./data/sampleDocs";
import { NanoStatusBanner } from "./components/NanoStatusBanner";
import { DocumentWorkspace } from "./components/DocumentWorkspace";
import { TelemetryHud } from "./components/TelemetryHud";
import { VaultHistorySidebar } from "./components/VaultHistorySidebar";
import type {
  CloudVerificationResult,
  HybridTelemetry,
  LocalExtractionResult,
  NanoAvailabilityStatus,
  VaultRecord,
} from "./types/vault";

export default function App() {
  const [nanoStatus, setNanoStatus] =
    useState<NanoAvailabilityStatus>("unsupported");
  const [downloadProgress, setDownloadProgress] = useState<number | null>(null);
  const [isOffline, setIsOffline] = useState<boolean>(!navigator.onLine);

  const [inputText, setInputText] = useState<string>(
    SAMPLE_SCENARIOS[0].content
  );
  const [imageBase64, setImageBase64] = useState<string | undefined>();
  const [imageMimeType, setImageMimeType] = useState<
    "image/jpeg" | "image/png" | undefined
  >();
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const [strictLocalOnly, setStrictLocalOnly] = useState<boolean>(false);
  const [enableWebGrounding, setEnableWebGrounding] = useState<boolean>(false);

  const [isAnalyzingLocal, setIsAnalyzingLocal] = useState<boolean>(false);
  const [isEscalatingCloud, setIsEscalatingCloud] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [extraction, setExtraction] = useState<LocalExtractionResult | null>(
    null
  );
  const [localTelemetry, setLocalTelemetry] = useState<HybridTelemetry | null>(
    null
  );
  const [cloudVerification, setCloudVerification] =
    useState<CloudVerificationResult | null>(null);
  const [cloudTelemetry, setCloudTelemetry] = useState<HybridTelemetry | null>(
    null
  );

  const [vaultRecords, setVaultRecords] = useState<VaultRecord[]>([]);
  const [activeRecordId, setActiveRecordId] = useState<string | null>(null);

  useEffect(() => {
    checkNanoAvailability().then(setNanoStatus);
    listVaultRecords().then(setVaultRecords);

    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const handleInitializeNano = async () => {
    try {
      setDownloadProgress(0);
      const updatedStatus = await triggerNanoWarmup((pct) =>
        setDownloadProgress(pct)
      );
      setNanoStatus(updatedStatus);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Failed to initialize Gemini Nano weights."
      );
    } finally {
      setDownloadProgress(null);
    }
  };

  const handleRunLocalAnalysis = async () => {
    setErrorMsg(null);
    setIsAnalyzingLocal(true);
    setCloudVerification(null);
    setCloudTelemetry(null);

    try {
      const { extraction: ext, telemetry } = await analyzeDocumentLocally({
        text: inputText,
        imageBase64,
        imageMimeType,
        strictLocalOnly,
      });

      setExtraction(ext);
      setLocalTelemetry(telemetry);

      const newId = crypto.randomUUID();
      const firstLine =
        inputText.split("\n").find((l) => l.trim().length > 0) ||
        "Captured Field Image";

      const record: VaultRecord = {
        id: newId,
        title: firstLine.slice(0, 48),
        rawInput: inputText,
        imagePreviewDataUrl: imagePreview ?? undefined,
        localExtraction: ext,
        localTelemetry: telemetry,
        createdAt: new Date().toISOString(),
      };

      await saveVaultRecord(record);
      setActiveRecordId(newId);
      setVaultRecords(await listVaultRecords());
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Local inference failed. Check Chrome Gemini Nano flags or disable Strict Local Shield."
      );
    } finally {
      setIsAnalyzingLocal(false);
    }
  };

  const handleRunCloudEscalation = async () => {
    if (!extraction) return;
    setErrorMsg(null);
    setIsEscalatingCloud(true);

    try {
      const { verification, telemetry } = await escalateSanitizedToCloud({
        redactedText: extraction.redactedText,
        documentType: extraction.documentType,
        enableWebGrounding,
      });

      setCloudVerification(verification);
      setCloudTelemetry(telemetry);

      if (activeRecordId) {
        const existing = vaultRecords.find((r) => r.id === activeRecordId);
        if (existing) {
          await saveVaultRecord({
            ...existing,
            cloudVerification: verification,
            cloudTelemetry: telemetry,
          });
          setVaultRecords(await listVaultRecords());
        }
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Cloud escalation failed. Verify Firebase App Check & network state."
      );
    } finally {
      setIsEscalatingCloud(false);
    }
  };

  const handleSelectRecord = (rec: VaultRecord) => {
    setActiveRecordId(rec.id);
    setInputText(rec.rawInput);
    setImagePreview(rec.imagePreviewDataUrl ?? null);
    setImageBase64(rec.imagePreviewDataUrl?.split(",")[1]);
    setExtraction(rec.localExtraction);
    setLocalTelemetry(rec.localTelemetry);
    setCloudVerification(rec.cloudVerification ?? null);
    setCloudTelemetry(rec.cloudTelemetry ?? null);
    setErrorMsg(null);
  };

  const handleDeleteRecord = async (id: string) => {
    await deleteVaultRecord(id);
    const updated = await listVaultRecords();
    setVaultRecords(updated);
    if (activeRecordId === id) {
      setActiveRecordId(null);
      setExtraction(null);
      setLocalTelemetry(null);
      setCloudVerification(null);
      setCloudTelemetry(null);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      <NanoStatusBanner
        status={nanoStatus}
        downloadProgress={downloadProgress}
        isOffline={isOffline}
        onInitializeNano={handleInitializeNano}
      />

      <header className="border-b border-slate-800/80 bg-slate-950 px-4 py-4">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-white">
                VaultLens AI
              </h1>
              <p className="text-xs text-slate-400">
                Privacy-First On-Device PII Shield + Sanitized Cloud Escalation
              </p>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-2 text-xs text-slate-400">
            <span className="rounded-md border border-slate-800 bg-slate-900 px-2.5 py-1 font-mono">
              #BuildHybridAI 2026
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-3">
            <VaultHistorySidebar
              records={vaultRecords}
              activeId={activeRecordId}
              onSelect={handleSelectRecord}
              onDelete={handleDeleteRecord}
            />
          </div>

          <div className="lg:col-span-6">
            <DocumentWorkspace
              inputText={inputText}
              onChangeText={setInputText}
              imagePreview={imagePreview}
              onImageSelected={(b64, mime, url) => {
                setImageBase64(b64);
                setImageMimeType(mime);
                setImagePreview(url);
              }}
              onClearImage={() => {
                setImageBase64(undefined);
                setImageMimeType(undefined);
                setImagePreview(null);
              }}
              strictLocalOnly={strictLocalOnly}
              onToggleStrictLocal={setStrictLocalOnly}
              enableWebGrounding={enableWebGrounding}
              onToggleWebGrounding={setEnableWebGrounding}
              isAnalyzingLocal={isAnalyzingLocal}
              isEscalatingCloud={isEscalatingCloud}
              isOffline={isOffline}
              errorMsg={errorMsg}
              extraction={extraction}
              cloudVerification={cloudVerification}
              onRunLocalAnalysis={handleRunLocalAnalysis}
              onRunCloudEscalation={handleRunCloudEscalation}
            />
          </div>

          <div className="lg:col-span-3">
            <TelemetryHud
              localTelemetry={localTelemetry}
              cloudTelemetry={cloudTelemetry}
            />
          </div>
        </div>
      </main>
    </div>
  );
}