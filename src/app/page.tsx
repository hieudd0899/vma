"use client";

import { useState } from "react";
import { Sidebar } from "@/components/Sidebar";
import { FlowCanvas } from "@/components/FlowCanvas";
import { ExportButton } from "@/components/ExportButton";
import { PreviewEditor } from "@/components/PreviewEditor";

type Tab = "canvas" | "preview";

export default function Home() {
  const [tab, setTab] = useState<Tab>("canvas");

  return (
    <div className="flex h-screen overflow-hidden bg-zinc-950 text-zinc-100">
      <Sidebar />
      <div className="flex flex-1 flex-col min-w-0">
        <ExportButton activeTab={tab} onTabChange={setTab} />
        <div className="flex-1 min-h-0 flex flex-col">
          {tab === "canvas" ? <FlowCanvas /> : <PreviewEditor />}
        </div>
      </div>
    </div>
  );
}
