"use client";

import { useProjectStore } from "@/store/useProjectStore";
import type { ArchMode, StateMgr, QueryLib } from "@/types/schema";

// ── Generic option selector ───────────────────────────────────────────────

interface OptionBtnProps<T extends string> {
  value: T;
  current: T;
  label: string;
  onClick: (v: T) => void;
  color?: "violet" | "cyan" | "amber";
}

function OptionBtn<T extends string>({
  value,
  current,
  label,
  onClick,
  color = "violet",
}: OptionBtnProps<T>) {
  const active = value === current;
  const colorMap = {
    violet: active
      ? "border-violet-500 bg-violet-950/60 text-violet-300"
      : "border-zinc-700 bg-zinc-900 text-zinc-500 hover:border-zinc-600 hover:text-zinc-400",
    cyan: active
      ? "border-cyan-500 bg-cyan-950/60 text-cyan-300"
      : "border-zinc-700 bg-zinc-900 text-zinc-500 hover:border-zinc-600 hover:text-zinc-400",
    amber: active
      ? "border-amber-500 bg-amber-950/60 text-amber-300"
      : "border-zinc-700 bg-zinc-900 text-zinc-500 hover:border-zinc-600 hover:text-zinc-400",
  };
  return (
    <button
      onClick={() => onClick(value)}
      className={`px-2.5 py-1 rounded border text-[11px] font-mono font-medium transition-all ${colorMap[color]}`}
    >
      {label}
    </button>
  );
}

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="flex items-center gap-2 cursor-pointer group">
      <div
        onClick={() => onChange(!checked)}
        className={`relative w-8 h-4 rounded-full transition-colors ${checked ? "bg-violet-600" : "bg-zinc-700"}`}
      >
        <div
          className={`absolute top-0.5 left-0.5 w-3 h-3 rounded-full bg-white transition-transform ${checked ? "translate-x-4" : ""}`}
        />
      </div>
      <span className="text-[11px] font-mono text-zinc-400 group-hover:text-zinc-300 transition-colors">
        {label}
      </span>
    </label>
  );
}

// ── Config Panel ──────────────────────────────────────────────────────────

export function ConfigPanel() {
  const config = useProjectStore((s) => s.config);
  const setConfig = useProjectStore((s) => s.setConfig);

  return (
    <div className="flex flex-col gap-4 px-3 py-4">
      {/* Architecture mode */}
      <section>
        <p className="text-[10px] font-semibold text-zinc-500 uppercase tracking-widest mb-2">
          Architecture
        </p>
        <div className="flex flex-wrap gap-1.5">
          <OptionBtn<ArchMode>
            value="monorepo"
            current={config.archMode}
            label="Monorepo"
            onClick={(v) => setConfig({ archMode: v })}
            color="violet"
          />
          <OptionBtn<ArchMode>
            value="single"
            current={config.archMode}
            label="Single Project"
            onClick={(v) => setConfig({ archMode: v })}
            color="violet"
          />
        </div>
        {config.archMode === "monorepo" && (
          <p className="text-[10px] text-zinc-600 mt-1.5 font-mono">
            pnpm + Turborepo
          </p>
        )}
        {config.archMode === "single" && (
          <p className="text-[10px] text-zinc-600 mt-1.5 font-mono">
            Standard Next.js flat structure
          </p>
        )}
      </section>

      {/* State management */}
      <section>
        <p className="text-[10px] font-semibold text-zinc-500 uppercase tracking-widest mb-2">
          State Management
        </p>
        <div className="flex flex-wrap gap-1.5">
          {(["none", "zustand", "redux", "mobx"] as StateMgr[]).map((s) => (
            <OptionBtn<StateMgr>
              key={s}
              value={s}
              current={config.stateMgr}
              label={s === "none" ? "None" : s === "zustand" ? "Zustand" : s === "redux" ? "Redux TK" : "MobX"}
              onClick={(v) => setConfig({ stateMgr: v })}
              color="cyan"
            />
          ))}
        </div>
      </section>

      {/* Query library */}
      <section>
        <p className="text-[10px] font-semibold text-zinc-500 uppercase tracking-widest mb-2">
          Data Fetching
        </p>
        <div className="flex flex-wrap gap-1.5">
          {(["none", "tanstack", "rtk"] as QueryLib[]).map((q) => (
            <OptionBtn<QueryLib>
              key={q}
              value={q}
              current={config.queryLib}
              label={q === "none" ? "None" : q === "tanstack" ? "TanStack Q" : "RTK Query"}
              onClick={(v) => setConfig({ queryLib: v })}
              color="amber"
            />
          ))}
        </div>

        {config.queryLib !== "none" && (
          <div className="mt-2.5 flex flex-col gap-2">
            <Toggle
              checked={config.useAxios}
              onChange={(v) => setConfig({ useAxios: v })}
              label="Use Axios"
            />
            <Toggle
              checked={config.enableCodegen}
              onChange={(v) => setConfig({ enableCodegen: v })}
              label="Enable Codegen"
            />
          </div>
        )}
      </section>
    </div>
  );
}
