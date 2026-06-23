"use client";

import React, { useCallback } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  BackgroundVariant,
  type NodeTypes,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";

import { useProjectStore } from "@/store/useProjectStore";
import type { NodeCategory, NodeSubType } from "@/types/schema";
import { AppNode } from "@/components/nodes/AppNode";
import { PackageNode } from "@/components/nodes/PackageNode";

const nodeTypes: NodeTypes = {
  appNode: AppNode,
  packageNode: PackageNode,
};

export function FlowCanvas() {
  const nodes = useProjectStore((s) => s.nodes);
  const edges = useProjectStore((s) => s.edges);
  const onNodesChange = useProjectStore((s) => s.onNodesChange);
  const onEdgesChange = useProjectStore((s) => s.onEdgesChange);
  const onConnect = useProjectStore((s) => s.onConnect);
  const addNode = useProjectStore((s) => s.addNode);

  const onDragOver = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
  }, []);

  const onDrop = useCallback(
    (event: React.DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      const raw = event.dataTransfer.getData("application/vma-node");
      if (!raw) return;

      const { nodeType, subType, label } = JSON.parse(raw) as {
        nodeType: NodeCategory;
        subType: NodeSubType;
        label: string;
      };

      const bounds = (event.target as Element)
        .closest(".react-flow")
        ?.getBoundingClientRect();
      const position = bounds
        ? { x: event.clientX - bounds.left - 80, y: event.clientY - bounds.top - 40 }
        : undefined;

      addNode(nodeType, subType, label, position);
    },
    [addNode]
  );

  return (
    <div className="flex-1 h-full relative">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onDrop={onDrop}
        onDragOver={onDragOver}
        nodeTypes={nodeTypes}
        fitView
        deleteKeyCode="Delete"
        colorMode="dark"
        className="bg-zinc-950"
        defaultEdgeOptions={{
          animated: true,
          style: { stroke: "#6366f1", strokeWidth: 2 },
        }}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={20}
          size={1}
          color="#27272a"
        />
        <Controls className="bg-zinc-800! border-zinc-700! [&_button]:bg-zinc-800! [&_button]:border-zinc-700! [&_button]:text-zinc-300! [&_button:hover]:bg-zinc-700!" />
        <MiniMap
          nodeColor={(node) =>
            node.type === "appNode" ? "#7c3aed" : "#0891b2"
          }
          maskColor="rgba(0,0,0,0.6)"
          className="bg-zinc-900! border-zinc-700!"
        />
      </ReactFlow>

      {nodes.length === 0 && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2">
          <p className="text-zinc-500 text-sm font-mono">
            Drag components from the sidebar to get started
          </p>
          <p className="text-zinc-600 text-xs font-mono">
            Connect nodes by dragging handle → handle · Delete key removes selected
          </p>
        </div>
      )}
    </div>
  );
}
