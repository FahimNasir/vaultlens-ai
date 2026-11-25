import { Database, Trash2, FileText, Cpu, Cloud } from "lucide-react";
import type { VaultRecord } from "../types/vault";

interface Props {
  records: VaultRecord[];
  activeId: string | null;
  onSelect: (record: VaultRecord) => void;
  onDelete: (id: string) => void;
}

export function VaultHistorySidebar({
  records,
  activeId,
  onSelect,
  onDelete,
}: Props) {
  return (
    <aside className="flex flex-col rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
      <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-3">
        <div className="flex items-center gap-2">
          <Database className="h-4 w-4 text-sky-400" />
          <h2 className="text-sm font-bold text-white">Offline Local Vault</h2>
        </div>
        <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[11px] font-mono text-slate-300">
          {records.length}
        </span>
      </div>

      {records.length === 0 ? (
        <p className="text-xs text-slate-500 py-6 text-center">
          No saved documents yet. Analyzed items persist locally in IndexedDB.
        </p>
      ) : (
        <div className="flex flex-col gap-2 max-h-[520px] overflow-y-auto pr-1">
          {records.map((rec) => {
            const isSelected = rec.id === activeId;
            const isLocal = rec.localTelemetry.inferenceSource === "ON_DEVICE";
            return (
              <div
                key={rec.id}
                onClick={() => onSelect(rec)}
                className={`group flex items-start justify-between gap-2 rounded-xl border p-2.5 text-left transition cursor-pointer ${
                  isSelected
                    ? "border-emerald-500/50 bg-emerald-950/20"
                    : "border-slate-800/80 bg-slate-950/50 hover:border-slate-700"
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <FileText className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span className="truncate text-xs font-semibold text-slate-100">
                      {rec.title}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-[10px] text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      {isLocal ? (
                        <Cpu className="h-2.5 w-2.5 text-emerald-400" />
                      ) : (
                        <Cloud className="h-2.5 w-2.5 text-sky-400" />
                      )}
                      {rec.localTelemetry.inferenceSource}
                    </span>
                    <span>•</span>
                    <span>{rec.localExtraction.documentType}</span>
                  </div>
                </div>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(rec.id);
                  }}
                  title="Delete from local vault"
                  className="opacity-0 group-hover:opacity-100 text-slate-500 hover:text-rose-400 p-1 transition cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </aside>
  );
}