import JSZip from "jszip";
import type { Edge } from "@xyflow/react";
import type { MonorepoNode, NodeSubType } from "@/store/useMonorepoStore";

function toKebab(label: string): string {
  return label
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "");
}

function getPackageName(label: string): string {
  return `@monorepo/${toKebab(label)}`;
}

function getDeps(
  nodeId: string,
  edges: Edge[],
  nodes: MonorepoNode[]
): string[] {
  const depIds = edges
    .filter((e) => e.source === nodeId)
    .map((e) => e.target);
  return depIds
    .map((id) => nodes.find((n) => n.id === id))
    .filter(Boolean)
    .map((n) => getPackageName(n!.data.label));
}

function makePackageJson(
  name: string,
  deps: string[],
  subType: NodeSubType,
  category: "apps" | "packages"
): string {
  const dependencies: Record<string, string> = {};
  for (const dep of deps) {
    dependencies[dep] = "workspace:*";
  }

  const isApp = category === "apps";

  let scripts: Record<string, string> = {};
  if (subType === "nextjs") {
    scripts = { dev: "next dev", build: "next build", start: "next start", lint: "next lint" };
    dependencies["next"] = "^15.0.0";
    dependencies["react"] = "^19.0.0";
    dependencies["react-dom"] = "^19.0.0";
  } else if (subType === "vite") {
    scripts = { dev: "vite", build: "vite build", preview: "vite preview" };
    dependencies["react"] = "^19.0.0";
    dependencies["react-dom"] = "^19.0.0";
  } else if (subType === "cms") {
    scripts = { dev: "node server.js", build: "tsc", start: "node dist/server.js" };
  } else if (subType === "ui") {
    scripts = { build: "tsc", dev: "tsc --watch" };
    dependencies["react"] = "^19.0.0";
  } else if (subType === "utils") {
    scripts = { build: "tsc", dev: "tsc --watch" };
  } else if (subType === "tsconfig" || subType === "eslintconfig") {
    scripts = {};
  }

  const pkg: Record<string, unknown> = {
    name,
    version: "0.0.1",
    private: isApp,
    ...(isApp ? {} : { main: "./dist/index.js", types: "./dist/index.d.ts", exports: { ".": "./dist/index.js" } }),
    scripts,
    dependencies,
  };

  return JSON.stringify(pkg, null, 2);
}

function makeTsConfig(subType: NodeSubType): string {
  const base = subType === "nextjs"
    ? { extends: "@monorepo/tsconfig/nextjs.json" }
    : subType === "ui"
    ? { extends: "@monorepo/tsconfig/react-library.json" }
    : { extends: "@monorepo/tsconfig/base.json" };

  const config = {
    ...base,
    compilerOptions: {
      outDir: "./dist",
      rootDir: "./src",
    },
    include: ["src"],
    exclude: ["node_modules", "dist"],
  };
  return JSON.stringify(config, null, 2);
}

function makeReadme(label: string, subType: NodeSubType): string {
  const descriptions: Record<NodeSubType, string> = {
    nextjs: "A Next.js application",
    vite: "A React + Vite application",
    cms: "A CMS backend service",
    ui: "A shared UI component library",
    utils: "Shared utility functions",
    tsconfig: "Shared TypeScript configurations",
    eslintconfig: "Shared ESLint configurations",
  };
  return `# ${label}\n\n${descriptions[subType]}\n`;
}

function makeTsConfigPackage(): string {
  const base = {
    $schema: "https://json.schemastore.org/tsconfig",
    display: "Default",
    compilerOptions: {
      strict: true,
      target: "ES2022",
      lib: ["ES2022"],
      module: "ESNext",
      moduleResolution: "bundler",
      skipLibCheck: true,
      declaration: true,
      declarationMap: true,
      sourceMap: true,
    },
  };
  return JSON.stringify(base, null, 2);
}

function makeEslintConfig(): string {
  return `import js from "@eslint/js";
import tsPlugin from "@typescript-eslint/eslint-plugin";
import tsParser from "@typescript-eslint/parser";

/** @type {import("eslint").Linter.Config[]} */
export default [
  js.configs.recommended,
  {
    files: ["**/*.ts", "**/*.tsx"],
    languageOptions: { parser: tsParser },
    plugins: { "@typescript-eslint": tsPlugin },
    rules: {
      ...tsPlugin.configs.recommended.rules,
    },
  },
];
`;
}

export async function generateBoilerplate(
  nodes: MonorepoNode[],
  edges: Edge[]
): Promise<void> {
  const zip = new JSZip();
  const root = zip.folder("monorepo")!;

  const appNodes = nodes.filter((n) => n.data.nodeType === "app");
  const pkgNodes = nodes.filter((n) => n.data.nodeType === "package");

  const workspaceNames: string[] = [
    ...appNodes.map((n) => `apps/${toKebab(n.data.label)}`),
    ...pkgNodes.map((n) => `packages/${toKebab(n.data.label)}`),
  ];

  // Root package.json
  const rootPkg = {
    name: "monorepo",
    version: "0.0.1",
    private: true,
    scripts: {
      build: "turbo run build",
      dev: "turbo run dev",
      lint: "turbo run lint",
      format: "prettier --write \"**/*.{ts,tsx,md}\"",
    },
    devDependencies: {
      turbo: "latest",
      prettier: "^3.0.0",
      typescript: "^5.0.0",
    },
  };
  root.file("package.json", JSON.stringify(rootPkg, null, 2));

  // pnpm-workspace.yaml
  const workspaceYaml = `packages:\n${workspaceNames.map((w) => `  - '${w}'`).join("\n")}\n`;
  root.file("pnpm-workspace.yaml", workspaceYaml);

  // turbo.json
  const turboJson = {
    $schema: "https://turbo.build/schema.json",
    ui: "tui",
    tasks: {
      build: {
        dependsOn: ["^build"],
        inputs: ["$TURBO_DEFAULT$", ".env*"],
        outputs: [".next/**", "!.next/cache/**", "dist/**"],
      },
      dev: {
        cache: false,
        persistent: true,
      },
      lint: {
        dependsOn: ["^lint"],
      },
    },
  };
  root.file("turbo.json", JSON.stringify(turboJson, null, 2));

  // .prettierrc
  root.file(
    ".prettierrc",
    JSON.stringify({ semi: true, singleQuote: false, tabWidth: 2, trailingComma: "es5" }, null, 2)
  );

  // .gitignore
  root.file(
    ".gitignore",
    `node_modules\n.turbo\ndist\n.next\n*.log\n.env\n.env.local\n`
  );

  // Apps
  const appsFolder = root.folder("apps")!;
  for (const node of appNodes) {
    const name = toKebab(node.data.label);
    const pkgName = getPackageName(node.data.label);
    const deps = getDeps(node.id, edges, nodes);
    const folder = appsFolder.folder(name)!;

    folder.file("package.json", makePackageJson(pkgName, deps, node.data.subType, "apps"));
    folder.file("tsconfig.json", makeTsConfig(node.data.subType));
    folder.file("README.md", makeReadme(node.data.label, node.data.subType));

    const src = folder.folder("src")!;
    if (node.data.subType === "nextjs") {
      const app = src.folder("app")!;
      app.file("page.tsx", `export default function Page() {\n  return <main><h1>${node.data.label}</h1></main>;\n}\n`);
      app.file("layout.tsx", `export default function RootLayout({ children }: { children: React.ReactNode }) {\n  return (\n    <html lang="en">\n      <body>{children}</body>\n    </html>\n  );\n}\n`);
    } else if (node.data.subType === "vite") {
      src.file("main.tsx", `import React from "react";\nimport ReactDOM from "react-dom/client";\nimport App from "./App";\n\nReactDOM.createRoot(document.getElementById("root")!).render(<React.StrictMode><App /></React.StrictMode>);\n`);
      src.file("App.tsx", `export default function App() {\n  return <h1>${node.data.label}</h1>;\n}\n`);
    } else {
      src.file("index.ts", `console.log("${node.data.label} server starting...");\n`);
    }
  }

  // Packages
  const pkgsFolder = root.folder("packages")!;
  for (const node of pkgNodes) {
    const name = toKebab(node.data.label);
    const pkgName = getPackageName(node.data.label);
    const deps = getDeps(node.id, edges, nodes);
    const folder = pkgsFolder.folder(name)!;

    folder.file("package.json", makePackageJson(pkgName, deps, node.data.subType, "packages"));
    folder.file("README.md", makeReadme(node.data.label, node.data.subType));

    if (node.data.subType === "tsconfig") {
      folder.file("base.json", makeTsConfigPackage());
      folder.file("nextjs.json", JSON.stringify({ extends: "./base.json", compilerOptions: { jsx: "preserve", lib: ["DOM", "DOM.Iterable", "ES2022"] } }, null, 2));
      folder.file("react-library.json", JSON.stringify({ extends: "./base.json", compilerOptions: { jsx: "react-jsx", lib: ["DOM", "DOM.Iterable", "ES2022"] } }, null, 2));
    } else if (node.data.subType === "eslintconfig") {
      folder.file("index.js", makeEslintConfig());
      folder.file("tsconfig.json", makeTsConfig(node.data.subType));
    } else if (node.data.subType === "ui") {
      folder.file("tsconfig.json", makeTsConfig(node.data.subType));
      const src = folder.folder("src")!;
      src.file("index.ts", `export { Button } from "./Button";\n`);
      src.file("Button.tsx", `import React from "react";\n\nexport function Button({ children, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {\n  return <button {...props}>{children}</button>;\n}\n`);
    } else {
      folder.file("tsconfig.json", makeTsConfig(node.data.subType));
      const src = folder.folder("src")!;
      src.file("index.ts", `export function hello(): string {\n  return "Hello from ${node.data.label}";\n}\n`);
    }
  }

  const blob = await zip.generateAsync({ type: "blob" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "monorepo.zip";
  anchor.click();
  URL.revokeObjectURL(url);
}
