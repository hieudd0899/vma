"use client";

import { useState, type DragEvent } from "react";
import type { NodeCategory, NodeSubType } from "@/types/schema";
import { ConfigPanel } from "@/components/ConfigPanel";

interface Preset {
  nodeType: NodeCategory;
  subType: NodeSubType;
  label: string;
  description: string;
  icon: string;
  color: "violet" | "cyan";
}

const presets: Preset[] = [
  { nodeType: "app", subType: "nextjs", label: "Next.js App", description: "Full-stack React framework", icon: "▲", color: "violet" },
  { nodeType: "app", subType: "vite", label: "React Web", description: "Vite + React SPA", icon: "⚡", color: "violet" },
  { nodeType: "app", subType: "cms", label: "CMS", description: "Headless CMS backend", icon: "📦", color: "violet" },
  { nodeType: "package", subType: "ui", label: "Shared UI", description: "React component library", icon: "🎨", color: "cyan" },
  { nodeType: "package", subType: "utils", label: "Shared Utils", description: "Common utility functions", icon: "🔧", color: "cyan" },
  { nodeType: "package", subType: "tsconfig", label: "TypeScript Config", description: "Shared tsconfig presets", icon: "⚙️", color: "cyan" },
  { nodeType: "package", subType: "eslintconfig", label: "ESLint Config", description: "Shared lint rules", icon: "🔍", color: "cyan" },
];

function PresetCard({ preset }: { preset: Preset }) {
  const onDragStart = (event: DragEvent<HTMLDivElement>) => {
    event.dataTransfer.setData(
      "application/vma-node",
      JSON.stringify({ nodeType: preset.nodeType, subType: preset.subType, label: preset.label })
    );
    event.dataTransfer.effectAllowed = "move";
  };

  const isViolet = preset.color === "violet";
  return (
    <div
      draggable
      onDragStart={onDragStart}
      className={`group cursor-grab active:cursor-grabbing rounded-lg border p-3 transition-all select-none ${
        isViolet
          ? "border-violet-700/40 bg-violet-950/20 hover:border-violet-500/60 hover:bg-violet-950/40"
          : "border-cyan-700/40 bg-cyan-950/20 hover:border-cyan-500/60 hover:bg-cyan-950/40"
      }`}
    >
      <div className="flex items-center gap-2.5">
        <span className="text-lg">{preset.icon}</span>
        <div>
          <p className={`text-xs font-semibold font-mono ${isViolet ? "text-violet-300" : "text-cyan-300"}`}>
            {preset.label}
          </p>
          <p className="text-[10px] text-zinc-500 mt-0.5">{preset.description}</p>
        </div>
      </div>
    </div>
  );
}

const appPresets = presets.filter((p) => p.nodeType === "app");
const pkgPresets = presets.filter((p) => p.nodeType === "package");

type SidebarTab = "components" | "config";

export function Sidebar() {
  const [tab, setTab] = useState<SidebarTab>("components");

  return (
    <aside className="w-64 shrink-0 flex flex-col border-r border-zinc-800 bg-zinc-950">
      {/* Header */}
      <div className="px-4 py-4 border-b border-zinc-800">
        <h1 className="text-sm font-bold text-zinc-100 tracking-tight font-mono">
          Visual Architect
        </h1>
        <p className="text-[10px] text-zinc-600 mt-0.5 font-mono">
          Monorepo + Project Scaffolder
        </p>
      </div>

      {/* Tab bar */}
      <div className="flex border-b border-zinc-800">
        {(["components", "config"] as SidebarTab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 py-2 text-[11px] font-semibold font-mono uppercase tracking-wider transition-colors ${
              tab === t
                ? "text-violet-300 border-b-2 border-violet-500 -mb-px"
                : "text-zinc-500 hover:text-zinc-400"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {tab === "components" ? (
          <div className="px-3 py-4 space-y-5">
            <section>
              <div className="flex items-center gap-2 mb-2 px-1">
                <div className="w-1.5 h-1.5 rounded-full bg-violet-400" />
                <h2 className="text-[11px] font-semibold text-zinc-400 uppercase tracking-widest">Apps</h2>
              </div>
              <div className="space-y-1.5">
                {appPresets.map((p) => <PresetCard key={p.subType} preset={p} />)}
              </div>
            </section>
            <section>
              <div className="flex items-center gap-2 mb-2 px-1">
                <div className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                <h2 className="text-[11px] font-semibold text-zinc-400 uppercase tracking-widest">Packages</h2>
              </div>
              <div className="space-y-1.5">
                {pkgPresets.map((p) => <PresetCard key={p.subType} preset={p} />)}
              </div>
            </section>
          </div>
        ) : (
          <ConfigPanel />
        )}
      </div>

      {/* Footer hint */}
      <div className="px-3 py-2.5 border-t border-zinc-800">
        <p className="text-[10px] text-zinc-600 font-mono">
          Drag · Connect · Delete · Export
        </p>
      </div>
    </aside>
  );
}
