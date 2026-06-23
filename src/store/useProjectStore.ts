import { create } from "zustand";
import {
  type Node,
  type Edge,
  type OnNodesChange,
  type OnEdgesChange,
  type OnConnect,
  applyNodeChanges,
  applyEdgeChanges,
  addEdge,
} from "@xyflow/react";
import type {
  ProjectConfig,
  VirtualFS,
  NodeCategory,
  NodeSubType,
} from "@/types/schema";
import { DEFAULT_CONFIG } from "@/types/schema";

export interface MonorepoNodeData extends Record<string, unknown> {
  label: string;
  nodeType: NodeCategory;
  subType: NodeSubType;
}

export type MonorepoNode = Node<MonorepoNodeData>;

let nodeIdCounter = 1;

function hasPath(fromId: string, toId: string, edges: Edge[]): boolean {
  const adj = new Map<string, string[]>();
  for (const e of edges) {
    if (!adj.has(e.source)) adj.set(e.source, []);
    adj.get(e.source)!.push(e.target);
  }
  const visited = new Set<string>();
  const stack = [fromId];
  while (stack.length > 0) {
    const cur = stack.pop()!;
    if (cur === toId) return true;
    if (visited.has(cur)) continue;
    visited.add(cur);
    for (const n of adj.get(cur) ?? []) stack.push(n);
  }
  return false;
}

interface ProjectStore {
  // ── Graph state ──────────────────────────────────────────────
  nodes: MonorepoNode[];
  edges: Edge[];
  onNodesChange: OnNodesChange<MonorepoNode>;
  onEdgesChange: OnEdgesChange;
  onConnect: OnConnect;
  addNode: (
    nodeType: NodeCategory,
    subType: NodeSubType,
    label: string,
    position?: { x: number; y: number }
  ) => void;
  deleteNode: (id: string) => void;

  // ── Project configuration ────────────────────────────────────
  config: ProjectConfig;
  setConfig: (patch: Partial<ProjectConfig>) => void;

  // ── Virtual file system ──────────────────────────────────────
  virtualFS: VirtualFS;
  selectedFile: string | null;
  setSelectedFile: (path: string | null) => void;
  updateFileContent: (path: string, content: string) => void;
  setVirtualFS: (fs: VirtualFS) => void;
}

export const useProjectStore = create<ProjectStore>((set, get) => ({
  // ── Graph ────────────────────────────────────────────────────
  nodes: [],
  edges: [],

  onNodesChange: (changes) =>
    set({ nodes: applyNodeChanges(changes, get().nodes) }),

  onEdgesChange: (changes) =>
    set({ edges: applyEdgeChanges(changes, get().edges) }),

  onConnect: (connection) => {
    const { edges } = get();
    const { source, target } = connection;
    if (!source || !target || source === target) return;
    if (hasPath(target, source, edges)) return;
    set({ edges: addEdge({ ...connection, animated: true }, edges) });
  },

  addNode: (nodeType, subType, label, position) => {
    const id = `node-${nodeIdCounter++}`;
    const pos = position ?? {
      x: 200 + Math.random() * 300,
      y: 100 + Math.random() * 250,
    };
    const newNode: MonorepoNode = {
      id,
      type: nodeType === "app" ? "appNode" : "packageNode",
      position: pos,
      data: { label, nodeType, subType },
    };
    set({ nodes: [...get().nodes, newNode] });
  },

  deleteNode: (id) =>
    set({
      nodes: get().nodes.filter((n) => n.id !== id),
      edges: get().edges.filter((e) => e.source !== id && e.target !== id),
    }),

  // ── Config ───────────────────────────────────────────────────
  config: DEFAULT_CONFIG,

  setConfig: (patch) =>
    set((s) => ({ config: { ...s.config, ...patch } })),

  // ── Virtual FS ───────────────────────────────────────────────
  virtualFS: {},
  selectedFile: null,

  setSelectedFile: (path) => set({ selectedFile: path }),

  updateFileContent: (path, content) =>
    set((s) => ({
      virtualFS: {
        ...s.virtualFS,
        [path]: { ...s.virtualFS[path], content },
      },
    })),

  setVirtualFS: (fs) => set({ virtualFS: fs, selectedFile: null }),
}));
