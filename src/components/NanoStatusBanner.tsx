import { Cpu, Download, AlertTriangle, CheckCircle2, Wifi, WifiOff } from "lucide-react";
import type { NanoAvailabilityStatus } from "../types/vault";

interface Props {
  status: NanoAvailabilityStatus;
  downloadProgress: number | null;
  isOffline: boolean;
  onInitializeNano: () => void;
}

export function NanoStatusBanner({
  status,
  downloadProgress,
  isOffline,
  onInitializeNano,
}: Props) {
  return (
    <div className="border-b border-slate-800 bg-slate-900/90 px-4 py-2.5">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 rounded-lg bg-emerald-500/10 px-2.5 py-1 text-emerald-400 border border-emerald-500/20">
            <Cpu className="h-4 w-4" />
            <span className="text-xs font-semibold tracking-wide uppercase">
              Firebase AI Logic Hybrid Engine
            </span>
          </div>

          {status === "available" && (
            <span className="flex items-center gap-1.5 text-xs text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Gemini Nano 4 Ready (On-Device)
            </span>
          )}

          {(status === "downloadable" || status === "downloading") && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-amber-300">
                {downloadProgress !== null
                  ? `Downloading Gemini Nano 4 weights: ${downloadProgress}%`
                  : "Gemini Nano 4 weights ready to download"}
              </span>
              {downloadProgress === null && (
                <button
                  onClick={onInitializeNano}
                  className="inline-flex items-center gap-1 rounded-md bg-amber-500 px-2.5 py-1 text-xs font-semibold text-slate-950 hover:bg-amber-400 transition cursor-pointer"
                >
                  <Download className="h-3 w-3" />
                  Warm Up On-Device Model
                </button>
              )}
            </div>
          )}

          {(status === "unavailable" || status === "unsupported") && (
            <span className="flex items-center gap-1.5 text-xs text-slate-400">
              <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
              Chrome Prompt API inactive — auto-routing via Firebase Cloud Fallback
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          <div
            className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium border ${
              isOffline
                ? "border-amber-500/40 bg-amber-500/10 text-amber-300"
                : "border-sky-500/30 bg-sky-500/10 text-sky-300"
            }`}
          >
            {isOffline ? (
              <>
                <WifiOff className="h-3.5 w-3.5" />
                Offline Mode (100% Local Execution)
              </>
            ) : (
              <>
                <Wifi className="h-3.5 w-3.5" />
                Online (Hybrid Routing Active)
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}