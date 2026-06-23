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

export type NodeSubType =
  | "nextjs"
  | "vite"
  | "cms"
  | "ui"
  | "utils"
  | "tsconfig"
  | "eslintconfig";

export type NodeCategory = "app" | "package";

export interface MonorepoNodeData extends Record<string, unknown> {
  label: string;
  nodeType: NodeCategory;
  subType: NodeSubType;
}

export type MonorepoNode = Node<MonorepoNodeData>;

let nodeIdCounter = 1;

function hasPath(
  fromId: string,
  toId: string,
  edges: Edge[]
): boolean {
  const adjacency = new Map<string, string[]>();
  for (const edge of edges) {
    if (!adjacency.has(edge.source)) adjacency.set(edge.source, []);
    adjacency.get(edge.source)!.push(edge.target);
  }

  const visited = new Set<string>();
  const stack = [fromId];
  while (stack.length > 0) {
    const current = stack.pop()!;
    if (current === toId) return true;
    if (visited.has(current)) continue;
    visited.add(current);
    for (const neighbor of adjacency.get(current) ?? []) {
      stack.push(neighbor);
    }
  }
  return false;
}

interface MonorepoStore {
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
}

export const useMonorepoStore = create<MonorepoStore>((set, get) => ({
  nodes: [],
  edges: [],

  onNodesChange: (changes) => {
    set({ nodes: applyNodeChanges(changes, get().nodes) });
  },

  onEdgesChange: (changes) => {
    set({ edges: applyEdgeChanges(changes, get().edges) });
  },

  onConnect: (connection) => {
    const { edges } = get();
    const { source, target } = connection;

    if (!source || !target) return;

    // Prevent self-loops
    if (source === target) return;

    // Prevent circular dependencies: check if target → source path already exists
    if (hasPath(target, source, edges)) return;

    set({ edges: addEdge({ ...connection, animated: true }, edges) });
  },

  addNode: (nodeType, subType, label, position) => {
    const id = `node-${nodeIdCounter++}`;
    const defaultPosition = {
      x: 200 + Math.random() * 300,
      y: 100 + Math.random() * 300,
    };

    const newNode: MonorepoNode = {
      id,
      type: nodeType === "app" ? "appNode" : "packageNode",
      position: position ?? defaultPosition,
      data: { label, nodeType, subType },
    };

    set({ nodes: [...get().nodes, newNode] });
  },

  deleteNode: (id) => {
    set({
      nodes: get().nodes.filter((n) => n.id !== id),
      edges: get().edges.filter(
        (e) => e.source !== id && e.target !== id
      ),
    });
  },
}));
