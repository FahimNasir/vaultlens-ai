import { Activity, Cloud, Cpu, DollarSign, ShieldCheck, Timer } from "lucide-react";
import type { HybridTelemetry } from "../types/vault";

interface Props {
  localTelemetry: HybridTelemetry | null;
  cloudTelemetry: HybridTelemetry | null;
}

function TelemetryCard({
  title,
  telemetry,
}: {
  title: string;
  telemetry: HybridTelemetry;
}) {
  const isOnDevice = telemetry.inferenceSource === "ON_DEVICE";

  return (
    <div
      className={`rounded-xl border p-4 transition ${
        isOnDevice
          ? "border-emerald-500/40 bg-emerald-950/20"
          : "border-sky-500/40 bg-sky-950/20"
      }`}
    >
      <div className="flex items-center justify-between gap-2 mb-3">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          {title}
        </span>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold ${
            isOnDevice
              ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
              : "bg-sky-500/20 text-sky-300 border border-sky-500/40"
          }`}
        >
          {isOnDevice ? (
            <Cpu className="h-3.5 w-3.5" />
          ) : (
            <Cloud className="h-3.5 w-3.5" />
          )}
          {telemetry.inferenceSource}
        </span>
      </div>

      <div className="text-sm font-semibold text-white mb-1">
        {telemetry.modelLabel}
      </div>
      <p className="text-xs text-slate-300 mb-3 leading-relaxed">
        {telemetry.routingReason}
      </p>

      <div className="grid grid-cols-3 gap-2 border-t border-slate-800/80 pt-3 text-xs">
        <div>
          <div className="flex items-center gap-1 text-slate-400">
            <Timer className="h-3 w-3" />
            Latency
          </div>
          <div className="font-mono font-semibold text-slate-100 mt-0.5">
            {telemetry.latencyMs} ms
          </div>
        </div>

        <div>
          <div className="flex items-center gap-1 text-slate-400">
            <DollarSign className="h-3 w-3" />
            Cloud Cost
          </div>
          <div className="font-mono font-semibold text-emerald-400 mt-0.5">
            ${telemetry.estimatedCloudCostUsd.toFixed(4)}
          </div>
        </div>

        <div>
          <div className="flex items-center gap-1 text-slate-400">
            <ShieldCheck className="h-3 w-3" />
            PII Safe
          </div>
          <div className="font-semibold text-slate-100 mt-0.5">
            {telemetry.piiStrippedLocally ? "Local Redact" : "Cloud"}
          </div>
        </div>
      </div>

      <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-500 font-mono">
        <span>Mode: {telemetry.strategyUsed}</span>
        <span>{new Date(telemetry.timestamp).toLocaleTimeString()}</span>
      </div>
    </div>
  );
}

export function TelemetryHud({ localTelemetry, cloudTelemetry }: Props) {
  return (
    <aside className="flex flex-col gap-4 rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
      <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
        <Activity className="h-4 w-4 text-emerald-400" />
        <h2 className="text-sm font-bold tracking-wide text-white">
          Hybrid Routing X-Ray
        </h2>
      </div>

      {!localTelemetry && !cloudTelemetry ? (
        <div className="rounded-xl border border-dashed border-slate-800 p-6 text-center text-xs text-slate-400">
          Run an analysis to inspect real-time{" "}
          <code className="text-emerald-400">result.response.inferenceSource</code>{" "}
          telemetry, latency, and privacy routing decisions.
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {localTelemetry && (
            <TelemetryCard
              title="Stage 1 • Local Extraction & PII Shield"
              telemetry={localTelemetry}
            />
          )}
          {cloudTelemetry && (
            <TelemetryCard
              title="Stage 2 • Sanitized Cloud Escalation"
              telemetry={cloudTelemetry}
            />
          )}
        </div>
      )}

      <div className="mt-auto rounded-xl bg-slate-950/80 border border-slate-800/80 p-3 text-[11px] text-slate-400 space-y-1.5">
        <div className="font-semibold text-slate-300">Architecture Guarantees:</div>
        <div>• App Check enforced on every Firebase AI Logic request</div>
        <div>• Raw PII never leaves device when Strict Local Shield is ON</div>
        <div>• IndexedDB persists all extractions for zero-network access</div>
      </div>
    </aside>
  );
}