"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useProjectStore } from "@/store/useProjectStore";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), { ssr: false });

// ── File tree ──────────────────────────────────────────────────────────────

interface TreeNode {
  name: string;
  path: string;
  isFile: boolean;
  children: TreeNode[];
}

function buildTree(paths: string[]): TreeNode[] {
  const root: TreeNode = { name: "", path: "", isFile: false, children: [] };

  for (const path of paths) {
    const parts = path.split("/");
    let cur = root;
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      const isLast = i === parts.length - 1;
      let child = cur.children.find((c) => c.name === part);
      if (!child) {
        child = {
          name: part,
          path: parts.slice(0, i + 1).join("/"),
          isFile: isLast,
          children: [],
        };
        cur.children.push(child);
      }
      cur = child;
    }
  }

  return root.children;
}

function sortTree(nodes: TreeNode[]): TreeNode[] {
  return [...nodes].sort((a, b) => {
    if (a.isFile !== b.isFile) return a.isFile ? 1 : -1;
    return a.name.localeCompare(b.name);
  });
}

interface FileTreeNodeProps {
  node: TreeNode;
  depth: number;
  selectedFile: string | null;
  onSelect: (path: string) => void;
}

function FileTreeItem({ node, depth, selectedFile, onSelect }: FileTreeNodeProps) {
  const [open, setOpen] = useState(depth < 2);
  const isSelected = node.isFile && selectedFile === node.path;

  if (node.isFile) {
    return (
      <button
        onClick={() => onSelect(node.path)}
        className={`w-full text-left flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-mono transition-colors truncate ${
          isSelected
            ? "bg-violet-600/30 text-violet-300"
            : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800"
        }`}
        style={{ paddingLeft: `${8 + depth * 12}px` }}
        title={node.path}
      >
        <span className="shrink-0 text-zinc-600">📄</span>
        <span className="truncate">{node.name}</span>
      </button>
    );
  }

  return (
    <div>
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full text-left flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-mono text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 transition-colors"
        style={{ paddingLeft: `${8 + depth * 12}px` }}
      >
        <span className="shrink-0 text-zinc-600">{open ? "📂" : "📁"}</span>
        <span className="truncate">{node.name}</span>
      </button>
      {open && (
        <div>
          {sortTree(node.children).map((child) => (
            <FileTreeItem
              key={child.path}
              node={child}
              depth={depth + 1}
              selectedFile={selectedFile}
              onSelect={onSelect}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────

export function PreviewEditor() {
  const virtualFS = useProjectStore((s) => s.virtualFS);
  const selectedFile = useProjectStore((s) => s.selectedFile);
  const setSelectedFile = useProjectStore((s) => s.setSelectedFile);
  const updateFileContent = useProjectStore((s) => s.updateFileContent);

  const paths = useMemo(() => Object.keys(virtualFS).sort(), [virtualFS]);
  const tree = useMemo(() => sortTree(buildTree(paths)), [paths]);

  const currentFile = selectedFile ? virtualFS[selectedFile] : null;
  const isEmpty = paths.length === 0;

  return (
    <div className="flex flex-1 min-h-0 overflow-hidden">
      {/* File tree */}
      <div className="w-64 shrink-0 flex flex-col border-r border-zinc-800 bg-zinc-950 overflow-y-auto">
        <div className="px-3 py-2.5 border-b border-zinc-800">
          <p className="text-xs font-semibold text-zinc-400 uppercase tracking-widest font-mono">
            File Explorer
          </p>
          <p className="text-[10px] text-zinc-600 mt-0.5">{paths.length} files</p>
        </div>

        {isEmpty ? (
          <div className="flex flex-col items-center justify-center flex-1 p-4 text-center">
            <p className="text-zinc-600 text-xs font-mono">No files yet</p>
            <p className="text-zinc-700 text-[10px] mt-1">
              Click &quot;Regenerate&quot; to build the file tree
            </p>
          </div>
        ) : (
          <div className="py-1 flex-1">
            {tree.map((node) => (
              <FileTreeItem
                key={node.path}
                node={node}
                depth={0}
                selectedFile={selectedFile}
                onSelect={setSelectedFile}
              />
            ))}
          </div>
        )}
      </div>

      {/* Editor */}
      <div className="flex-1 flex flex-col min-w-0 bg-zinc-950">
        {currentFile ? (
          <>
            <div className="flex items-center gap-2 px-4 py-2 border-b border-zinc-800 bg-zinc-900">
              <span className="text-xs text-zinc-500 font-mono">{selectedFile}</span>
              <span className="ml-auto text-[10px] text-zinc-600 bg-zinc-800 px-2 py-0.5 rounded font-mono">
                {currentFile.language}
              </span>
            </div>
            <div className="flex-1 min-h-0">
              <MonacoEditor
                height="100%"
                language={currentFile.language}
                value={currentFile.content}
                theme="vs-dark"
                onChange={(val) => {
                  if (selectedFile && val !== undefined) {
                    updateFileContent(selectedFile, val);
                  }
                }}
                options={{
                  fontSize: 13,
                  fontFamily: "var(--font-geist-mono), 'Cascadia Code', monospace",
                  minimap: { enabled: false },
                  scrollBeyondLastLine: false,
                  lineNumbers: "on",
                  renderLineHighlight: "gutter",
                  padding: { top: 12, bottom: 12 },
                  tabSize: 2,
                }}
              />
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center gap-2 text-center">
            {isEmpty ? (
              <>
                <p className="text-zinc-500 text-sm font-mono">Preview is empty</p>
                <p className="text-zinc-600 text-xs">
                  Design your project in the Canvas tab, then click{" "}
                  <span className="text-violet-400">Regenerate</span>
                </p>
              </>
            ) : (
              <>
                <p className="text-zinc-500 text-sm font-mono">Select a file to edit</p>
                <p className="text-zinc-600 text-xs">Click any file in the explorer</p>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
