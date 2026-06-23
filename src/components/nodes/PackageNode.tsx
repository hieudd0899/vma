"use client";

import { memo } from "react";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import type { MonorepoNode } from "@/store/useProjectStore";
import { useProjectStore } from "@/store/useProjectStore";
import type { NodeSubType } from "@/types/schema";

const icons: Record<NodeSubType, string> = {
  nextjs: "▲",
  vite: "⚡",
  cms: "📦",
  ui: "🎨",
  utils: "🔧",
  tsconfig: "⚙️",
  eslintconfig: "🔍",
};

const subtypeLabel: Record<NodeSubType, string> = {
  nextjs: "Next.js",
  vite: "Vite / React",
  cms: "CMS",
  ui: "Shared UI",
  utils: "Shared Utils",
  tsconfig: "TS Config",
  eslintconfig: "ESLint Config",
};

export const PackageNode = memo(function PackageNode({ data, id, selected }: NodeProps<MonorepoNode>) {
  const deleteNode = useProjectStore((s) => s.deleteNode);

  return (
    <div
      className={`relative min-w-[160px] rounded-lg border bg-zinc-900 px-4 py-3 shadow-lg transition-all ${
        selected
          ? "border-cyan-400 shadow-cyan-400/30 shadow-xl"
          : "border-cyan-600/50 hover:border-cyan-500"
      }`}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="w-3! h-3! border-2! border-cyan-400! bg-zinc-900!"
      />

      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xl">{icons[data.subType]}</span>
          <div>
            <p className="text-xs font-medium text-cyan-400 uppercase tracking-wider">
              {subtypeLabel[data.subType]}
            </p>
            <p className="text-sm font-semibold text-zinc-100 font-mono leading-tight">
              {data.label}
            </p>
          </div>
        </div>
        <button
          onClick={() => deleteNode(id)}
          className="mt-0.5 text-zinc-500 hover:text-red-400 transition-colors text-xs leading-none"
          title="Delete node"
        >
          ✕
        </button>
      </div>

      <div className="mt-2">
        <span className="inline-flex items-center rounded-full bg-cyan-950/60 px-2 py-0.5 text-[10px] font-medium text-cyan-300 ring-1 ring-cyan-800/50">
          package
        </span>
      </div>

      <Handle
        type="source"
        position={Position.Right}
        className="w-3! h-3! border-2! border-cyan-400! bg-zinc-900!"
      />
    </div>
  );
});
