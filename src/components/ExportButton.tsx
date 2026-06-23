"use client";

import { useState } from "react";
import { useProjectStore } from "@/store/useProjectStore";
import { scaffoldEngine, exportZip } from "@/lib/scaffoldEngine";

interface ExportButtonProps {
  activeTab: "canvas" | "preview";
  onTabChange: (tab: "canvas" | "preview") => void;
}

export function ExportButton({ activeTab, onTabChange }: ExportButtonProps) {
  const [loading, setLoading] = useState(false);
  const nodes = useProjectStore((s) => s.nodes);
  const edges = useProjectStore((s) => s.edges);
  const config = useProjectStore((s) => s.config);
  const setVirtualFS = useProjectStore((s) => s.setVirtualFS);

  const nodeCount = nodes.length;
  const edgeCount = edges.length;

  const handleRegenerate = () => {
    const fs = scaffoldEngine(nodes, edges, config);
    setVirtualFS(fs);
    onTabChange("preview");
  };

  const handleExport = async () => {
    const { virtualFS } = useProjectStore.getState();
    const fs = Object.keys(virtualFS).length > 0 ? virtualFS : scaffoldEngine(nodes, edges, config);
    setLoading(true);
    try {
      await exportZip(fs);
    } finally {
      setLoading(false);
    }
  };

  return (
    <header className="flex items-center gap-3 px-4 py-2.5 border-b border-zinc-800 bg-zinc-950 shrink-0">
      {/* Tabs */}
      <div className="flex gap-1 bg-zinc-900 rounded-lg p-0.5">
        {(["canvas", "preview"] as const).map((t) => (
          <button
            key={t}
            onClick={() => onTabChange(t)}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold font-mono transition-all ${
              activeTab === t
                ? "bg-zinc-700 text-zinc-100 shadow-sm"
                : "text-zinc-500 hover:text-zinc-300"
            }`}
          >
            {t === "canvas" ? "⬡ Design" : "⌗ Preview"}
          </button>
        ))}
      </div>

      {/* Stats */}
      <div className="flex items-center gap-2 ml-2">
        <span className="text-[11px] text-zinc-600 font-mono">
          {nodeCount} node{nodeCount !== 1 ? "s" : ""}
        </span>
        <span className="text-zinc-800">·</span>
        <span className="text-[11px] text-zinc-600 font-mono">
          {edgeCount} edge{edgeCount !== 1 ? "s" : ""}
        </span>
        <span className="text-zinc-800">·</span>
        <span className={`text-[11px] font-mono font-medium ${config.archMode === "monorepo" ? "text-violet-500" : "text-cyan-500"}`}>
          {config.archMode === "monorepo" ? "Monorepo" : "Single"}
        </span>
      </div>

      <div className="flex-1" />

      {/* Actions */}
      <button
        onClick={handleRegenerate}
        className="flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-semibold text-zinc-300 transition-all hover:bg-zinc-700 hover:text-zinc-100"
      >
        ↻ Regenerate
      </button>

      <button
        onClick={handleExport}
        disabled={loading}
        className="flex items-center gap-1.5 rounded-lg bg-violet-600 px-4 py-1.5 text-xs font-semibold text-white transition-all hover:bg-violet-500 disabled:opacity-40 disabled:cursor-not-allowed active:scale-95"
      >
        {loading ? "⟳ Generating…" : "↓ Export ZIP"}
      </button>
    </header>
  );
}
