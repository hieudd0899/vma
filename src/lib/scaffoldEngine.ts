import type { Edge } from "@xyflow/react";
import type {
  ProjectConfig,
  VirtualFS,
  NodeSubType,
} from "@/types/schema";
import type { MonorepoNode } from "@/store/useProjectStore";

// ── Helpers ────────────────────────────────────────────────────────────────

function kebab(s: string) {
  return s.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");
}

function pkgName(label: string) {
  return `@monorepo/${kebab(label)}`;
}

function deps(nodeId: string, edges: Edge[], nodes: MonorepoNode[]): string[] {
  return edges
    .filter((e) => e.source === nodeId)
    .map((e) => nodes.find((n) => n.id === e.target))
    .filter(Boolean)
    .map((n) => pkgName(n!.data.label));
}

function json(obj: unknown) {
  return JSON.stringify(obj, null, 2);
}

function lang(path: string): string {
  if (path.endsWith(".ts") || path.endsWith(".tsx")) return "typescript";
  if (path.endsWith(".js") || path.endsWith(".jsx")) return "javascript";
  if (path.endsWith(".json")) return "json";
  if (path.endsWith(".yaml") || path.endsWith(".yml")) return "yaml";
  if (path.endsWith(".md")) return "markdown";
  if (path.endsWith(".css")) return "css";
  return "plaintext";
}

function file(vfs: VirtualFS, path: string, content: string) {
  vfs[path] = { content, language: lang(path) };
}

// ── Shared root configs ────────────────────────────────────────────────────

function addRootConfigs(vfs: VirtualFS) {
  file(
    vfs,
    "configs/tsconfig.base.json",
    json({
      $schema: "https://json.schemastore.org/tsconfig",
      compilerOptions: {
        strict: true,
        target: "ES2022",
        lib: ["ES2022", "DOM", "DOM.Iterable"],
        module: "ESNext",
        moduleResolution: "bundler",
        jsx: "preserve",
        skipLibCheck: true,
        declaration: true,
        declarationMap: true,
        sourceMap: true,
        incremental: true,
      },
    })
  );

  file(
    vfs,
    "configs/.eslintrc.json",
    json({
      root: true,
      extends: [
        "eslint:recommended",
        "plugin:@typescript-eslint/recommended",
      ],
      parser: "@typescript-eslint/parser",
      plugins: ["@typescript-eslint"],
      rules: {
        "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_" }],
        "@typescript-eslint/no-explicit-any": "warn",
      },
    })
  );

  file(
    vfs,
    "configs/prettier.config.js",
    `/** @type {import("prettier").Config} */
export default {
  semi: true,
  singleQuote: false,
  tabWidth: 2,
  trailingComma: "es5",
  printWidth: 100,
};
`
  );
}

// ── State management templates ─────────────────────────────────────────────

function stateMgrDeps(cfg: ProjectConfig): Record<string, string> {
  if (cfg.stateMgr === "zustand") return { zustand: "^5.0.0" };
  if (cfg.stateMgr === "redux")
    return { "@reduxjs/toolkit": "^2.0.0", "react-redux": "^9.0.0" };
  if (cfg.stateMgr === "mobx")
    return { mobx: "^6.0.0", "mobx-react-lite": "^4.0.0" };
  return {};
}

function addStateMgrFiles(vfs: VirtualFS, prefix: string, cfg: ProjectConfig) {
  if (cfg.stateMgr === "zustand") {
    file(
      vfs,
      `${prefix}/src/store/useStore.ts`,
      `import { create } from "zustand";

interface AppState {
  count: number;
  increment: () => void;
  decrement: () => void;
  reset: () => void;
}

export const useStore = create<AppState>((set) => ({
  count: 0,
  increment: () => set((s) => ({ count: s.count + 1 })),
  decrement: () => set((s) => ({ count: s.count - 1 })),
  reset: () => set({ count: 0 }),
}));
`
    );
  }

  if (cfg.stateMgr === "redux") {
    file(
      vfs,
      `${prefix}/src/store/index.ts`,
      `import { configureStore } from "@reduxjs/toolkit";
import counterReducer from "./counterSlice";

export const store = configureStore({
  reducer: {
    counter: counterReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
`
    );
    file(
      vfs,
      `${prefix}/src/store/counterSlice.ts`,
      `import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

interface CounterState {
  value: number;
}

const initialState: CounterState = { value: 0 };

export const counterSlice = createSlice({
  name: "counter",
  initialState,
  reducers: {
    increment: (state) => { state.value += 1; },
    decrement: (state) => { state.value -= 1; },
    incrementByAmount: (state, action: PayloadAction<number>) => {
      state.value += action.payload;
    },
  },
});

export const { increment, decrement, incrementByAmount } = counterSlice.actions;
export default counterSlice.reducer;
`
    );
    file(
      vfs,
      `${prefix}/src/components/Provider.tsx`,
      `"use client";
import { Provider as ReduxProvider } from "react-redux";
import { store } from "@/store";

export function Provider({ children }: { children: React.ReactNode }) {
  return <ReduxProvider store={store}>{children}</ReduxProvider>;
}
`
    );
  }

  if (cfg.stateMgr === "mobx") {
    file(
      vfs,
      `${prefix}/src/store/AppStore.ts`,
      `import { makeAutoObservable } from "mobx";

class AppStore {
  count = 0;

  constructor() {
    makeAutoObservable(this);
  }

  increment() { this.count++; }
  decrement() { this.count--; }
  reset() { this.count = 0; }
}

export const appStore = new AppStore();
`
    );
  }
}

// ── Query library templates ────────────────────────────────────────────────

function queryDeps(cfg: ProjectConfig): Record<string, string> {
  const d: Record<string, string> = {};
  if (cfg.queryLib === "tanstack") d["@tanstack/react-query"] = "^5.0.0";
  if (cfg.useAxios) d["axios"] = "^1.0.0";
  return d;
}

function addQueryFiles(vfs: VirtualFS, prefix: string, cfg: ProjectConfig) {
  if (cfg.queryLib === "tanstack") {
    file(
      vfs,
      `${prefix}/src/lib/queryClient.ts`,
      `import { QueryClient } from "@tanstack/react-query";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000,
      refetchOnWindowFocus: false,
    },
  },
});
`
    );
  }

  if (cfg.useAxios) {
    file(
      vfs,
      `${prefix}/src/api/axiosInstance.ts`,
      `import axios from "axios";

export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL ?? "/api",
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  // attach auth token if needed
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => Promise.reject(err)
);
`
    );
  }
}

// ── Codegen ────────────────────────────────────────────────────────────────

function codegenDevDeps(): Record<string, string> {
  return {
    "@graphql-codegen/cli": "^5.0.0",
    "@graphql-codegen/typescript": "^4.0.0",
    "@graphql-codegen/typescript-operations": "^4.0.0",
    "openapi-typescript": "^6.0.0",
  };
}

function addCodegenFiles(vfs: VirtualFS, rootPrefix: string, cfg: ProjectConfig) {
  if (!cfg.enableCodegen) return;
  file(
    vfs,
    `${rootPrefix}/codegen.ts`,
    `import type { CodegenConfig } from "@graphql-codegen/cli";

const config: CodegenConfig = {
  schema: "http://localhost:4000/graphql",
  documents: ["src/**/*.{ts,tsx}"],
  generates: {
    "./src/gql/": {
      preset: "client",
      plugins: [],
    },
  },
};

export default config;
`
  );
  file(
    vfs,
    `${rootPrefix}/openapi.config.json`,
    json({
      input: "./openapi.yaml",
      output: "./src/api/types.ts",
      exportType: true,
      pathParamsAsTypes: true,
    })
  );
}

// ── Per-app package.json ───────────────────────────────────────────────────

function makeAppPackageJson(
  name: string,
  subType: NodeSubType,
  extraDeps: Record<string, string>,
  workspaceDeps: string[]
): string {
  const wsDeps: Record<string, string> = {};
  for (const d of workspaceDeps) wsDeps[d] = "workspace:*";

  const baseDeps: Record<string, string> =
    subType === "nextjs"
      ? { next: "^16.0.0", react: "^19.0.0", "react-dom": "^19.0.0" }
      : subType === "vite"
      ? { react: "^19.0.0", "react-dom": "^19.0.0" }
      : {};

  const scripts =
    subType === "nextjs"
      ? { dev: "next dev", build: "next build", start: "next start", lint: "next lint" }
      : subType === "vite"
      ? { dev: "vite", build: "vite build", preview: "vite preview" }
      : { dev: "node dist/index.js", build: "tsc", start: "node dist/index.js" };

  return json({
    name,
    version: "0.0.1",
    private: true,
    scripts,
    dependencies: { ...baseDeps, ...wsDeps, ...extraDeps },
  });
}

// ── App source files ───────────────────────────────────────────────────────

function addAppSrcFiles(
  vfs: VirtualFS,
  prefix: string,
  label: string,
  subType: NodeSubType,
  cfg: ProjectConfig
) {
  if (subType === "nextjs") {
    const providerImport =
      cfg.stateMgr === "redux"
        ? `import { Provider } from "@/components/Provider";\n`
        : "";
    const providerWrap = cfg.stateMgr === "redux" ? "Provider" : null;

    file(
      vfs,
      `${prefix}/src/app/layout.tsx`,
      `${providerImport}export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>${providerWrap ? `\n        <${providerWrap}>{children}</${providerWrap}>\n      ` : "{children}"}</body>
    </html>
  );
}
`
    );
    file(
      vfs,
      `${prefix}/src/app/page.tsx`,
      `export default function Page() {
  return (
    <main>
      <h1>${label}</h1>
    </main>
  );
}
`
    );
  } else if (subType === "vite") {
    file(
      vfs,
      `${prefix}/src/main.tsx`,
      `import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
`
    );
    file(vfs, `${prefix}/src/App.tsx`, `export default function App() {\n  return <h1>${label}</h1>;\n}\n`);
  } else {
    file(vfs, `${prefix}/src/index.ts`, `console.log("${label} server starting...");\n`);
  }
}

// ── Package source files ───────────────────────────────────────────────────

function addPackageSrcFiles(vfs: VirtualFS, prefix: string, subType: NodeSubType) {
  if (subType === "ui") {
    file(vfs, `${prefix}/src/index.ts`, `export { Button } from "./Button";\n`);
    file(
      vfs,
      `${prefix}/src/Button.tsx`,
      `import React from "react";
export function Button({ children, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button className="btn" {...props}>{children}</button>;
}
`
    );
  } else if (subType === "tsconfig") {
    file(
      vfs,
      `${prefix}/base.json`,
      json({
        $schema: "https://json.schemastore.org/tsconfig",
        extends: "../../configs/tsconfig.base.json",
        compilerOptions: {},
      })
    );
    file(
      vfs,
      `${prefix}/nextjs.json`,
      json({ extends: "./base.json", compilerOptions: { jsx: "preserve" } })
    );
    file(
      vfs,
      `${prefix}/react-library.json`,
      json({ extends: "./base.json", compilerOptions: { jsx: "react-jsx" } })
    );
  } else if (subType === "eslintconfig") {
    file(
      vfs,
      `${prefix}/index.js`,
      `export { default } from "../../configs/.eslintrc.json";\n`
    );
  } else {
    file(
      vfs,
      `${prefix}/src/index.ts`,
      `export function hello(): string {\n  return "Hello from package";\n}\n`
    );
  }
}

// ── Monorepo scaffold ──────────────────────────────────────────────────────

function scaffoldMonorepo(
  nodes: MonorepoNode[],
  edges: Edge[],
  cfg: ProjectConfig
): VirtualFS {
  const vfs: VirtualFS = {};

  addRootConfigs(vfs);

  const appNodes = nodes.filter((n) => n.data.nodeType === "app");
  const pkgNodes = nodes.filter((n) => n.data.nodeType === "package");

  const wsEntries = [
    ...appNodes.map((n) => `"apps/${kebab(n.data.label)}"`),
    ...pkgNodes.map((n) => `"packages/${kebab(n.data.label)}"`),
  ];

  // Root package.json
  const codegenDev = cfg.enableCodegen ? codegenDevDeps() : {};
  file(
    vfs,
    "package.json",
    json({
      name: "monorepo",
      version: "0.0.1",
      private: true,
      scripts: {
        build: "turbo run build",
        dev: "turbo run dev",
        lint: "turbo run lint",
        format: 'prettier --write "**/*.{ts,tsx,md}"',
        ...(cfg.enableCodegen ? { codegen: "graphql-codegen --config codegen.ts" } : {}),
      },
      devDependencies: {
        turbo: "latest",
        typescript: "^5.0.0",
        prettier: "^3.0.0",
        ...codegenDev,
      },
    })
  );

  // pnpm-workspace.yaml
  file(vfs, "pnpm-workspace.yaml", `packages:\n${wsEntries.map((e) => `  - ${e}`).join("\n")}\n`);

  // turbo.json
  file(
    vfs,
    "turbo.json",
    json({
      $schema: "https://turbo.build/schema.json",
      ui: "tui",
      tasks: {
        build: {
          dependsOn: ["^build"],
          inputs: ["$TURBO_DEFAULT$", ".env*"],
          outputs: [".next/**", "!.next/cache/**", "dist/**"],
        },
        dev: { cache: false, persistent: true },
        lint: { dependsOn: ["^lint"] },
      },
    })
  );

  file(vfs, ".gitignore", `node_modules\n.turbo\ndist\n.next\n*.log\n.env\n.env.local\n`);
  file(vfs, ".prettierrc.json", json({ extends: "./configs/prettier.config.js" }));

  if (cfg.enableCodegen) addCodegenFiles(vfs, "", cfg);

  // Apps
  for (const node of appNodes) {
    const name = kebab(node.data.label);
    const prefix = `apps/${name}`;
    const wsDeps = deps(node.id, edges, nodes);
    const extraDeps = { ...stateMgrDeps(cfg), ...queryDeps(cfg) };

    file(vfs, `${prefix}/package.json`, makeAppPackageJson(pkgName(node.data.label), node.data.subType, extraDeps, wsDeps));
    file(
      vfs,
      `${prefix}/tsconfig.json`,
      json({ extends: "../../configs/tsconfig.base.json", include: ["src"], exclude: ["node_modules", "dist"] })
    );
    file(vfs, `${prefix}/README.md`, `# ${node.data.label}\n`);

    addAppSrcFiles(vfs, prefix, node.data.label, node.data.subType, cfg);
    addStateMgrFiles(vfs, prefix, cfg);
    addQueryFiles(vfs, prefix, cfg);
  }

  // Packages
  for (const node of pkgNodes) {
    const name = kebab(node.data.label);
    const prefix = `packages/${name}`;
    const wsDeps = deps(node.id, edges, nodes);

    const pkgJson: Record<string, unknown> = {
      name: pkgName(node.data.label),
      version: "0.0.1",
      main: "./dist/index.js",
      types: "./dist/index.d.ts",
      scripts: { build: "tsc", dev: "tsc --watch" },
      dependencies: Object.fromEntries(wsDeps.map((d) => [d, "workspace:*"])),
    };
    file(vfs, `${prefix}/package.json`, json(pkgJson));
    file(
      vfs,
      `${prefix}/tsconfig.json`,
      json({ extends: "../../configs/tsconfig.base.json", compilerOptions: { outDir: "./dist", rootDir: "./src" }, include: ["src"] })
    );

    addPackageSrcFiles(vfs, prefix, node.data.subType);
  }

  return vfs;
}

// ── Single project scaffold ────────────────────────────────────────────────

function scaffoldSingle(cfg: ProjectConfig): VirtualFS {
  const vfs: VirtualFS = {};

  addRootConfigs(vfs);

  const extraDeps = { ...stateMgrDeps(cfg), ...queryDeps(cfg) };
  const codegenDev = cfg.enableCodegen ? codegenDevDeps() : {};

  file(
    vfs,
    "package.json",
    json({
      name: "my-app",
      version: "0.0.1",
      private: true,
      scripts: {
        dev: "next dev",
        build: "next build",
        start: "next start",
        lint: "next lint",
        ...(cfg.enableCodegen ? { codegen: "graphql-codegen --config codegen.ts" } : {}),
      },
      dependencies: {
        next: "^16.0.0",
        react: "^19.0.0",
        "react-dom": "^19.0.0",
        ...extraDeps,
      },
      devDependencies: {
        typescript: "^5.0.0",
        "@types/node": "^20.0.0",
        "@types/react": "^19.0.0",
        ...codegenDev,
      },
    })
  );

  file(
    vfs,
    "tsconfig.json",
    json({
      extends: "./configs/tsconfig.base.json",
      compilerOptions: { outDir: ".", rootDir: ".", plugins: [{ name: "next" }] },
      include: ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
      exclude: ["node_modules"],
    })
  );

  file(vfs, "next.config.ts", `import type { NextConfig } from "next";\n\nconst config: NextConfig = {};\n\nexport default config;\n`);
  file(vfs, ".gitignore", `.next\nnode_modules\ndist\n*.log\n.env\n.env.local\n`);

  const providerWrap = cfg.stateMgr === "redux";
  const providerImport = providerWrap ? `import { Provider } from "@/components/Provider";\n` : "";

  file(
    vfs,
    "src/app/layout.tsx",
    `${providerImport}export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>${providerWrap ? `\n        <Provider>{children}</Provider>\n      ` : "{children}"}</body>
    </html>
  );
}
`
  );

  file(
    vfs,
    "src/app/page.tsx",
    `export default function Page() {
  return (
    <main>
      <h1>My App</h1>
    </main>
  );
}
`
  );

  const mockCfg: Parameters<typeof addStateMgrFiles>[2] = cfg;
  addStateMgrFiles(vfs, ".", mockCfg);
  addQueryFiles(vfs, ".", cfg);

  if (cfg.enableCodegen) addCodegenFiles(vfs, ".", cfg);

  return vfs;
}

// ── Public API ─────────────────────────────────────────────────────────────

export function scaffoldEngine(
  nodes: MonorepoNode[],
  edges: Edge[],
  cfg: ProjectConfig
): VirtualFS {
  if (cfg.archMode === "single") return scaffoldSingle(cfg);
  return scaffoldMonorepo(nodes, edges, cfg);
}

// ── JSZip export ───────────────────────────────────────────────────────────

export async function exportZip(vfs: VirtualFS): Promise<void> {
  const JSZip = (await import("jszip")).default;
  const zip = new JSZip();
  const root = zip.folder("project")!;

  for (const [path, { content }] of Object.entries(vfs)) {
    const parts = path.split("/");
    const filename = parts.pop()!;
    let folder = root;
    for (const part of parts) folder = folder.folder(part)!;
    folder.file(filename, content);
  }

  const blob = await zip.generateAsync({ type: "blob" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "project.zip";
  a.click();
  URL.revokeObjectURL(url);
}
