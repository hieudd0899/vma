Act as a Principal Frontend Engineer specializing in Developer Tooling and Visual Scaffolding. We need to upgrade our "Visual Project Architect" tool in Next.js (App Router) with advanced project structures, conditional boilerplates, and an interactive live-preview code editor.

### 🎯 Key Architectural Upgrades

1. **Architecture Mode Toggle**: 
   - Add a global mode: `Monorepo (pnpm + Turbo)` OR `Single Project`.
   - If `Single Project`, bypass the `apps/` and `packages/` directory split. Generate a flat, standard Next.js directory structure directly at the root.

2. **Centralized Root Configs**:
   - Always include a root-level configurations strategy. Instead of forcing shared tools into isolated workspace packages (e.g., `packages/eslint-config`), place shared configurations (`.eslintrc.json`, `tsconfig.base.json`, `prettier.config.js`) directly into a root `/configs` folder. Sub-apps/packages will extend these root configurations using relative paths.

3. **State Management Injector**:
   - Provide options to select: `None`, `Zustand`, `Redux Toolkit`, or `MobX`.
   - Based on the selection, dynamically:
     - Inject dependencies into the target project's `package.json`.
     - Generate boilerplate files (e.g., `store/useStore.ts` for Zustand; `store/index.ts`, `store/counterSlice.ts`, and a `<Provider>` wrapper for Redux).

4. **Data Fetching & Codegen Pipeline**:
   - Provide query library options: `None`, `TanStack Query (React Query)`, or `RTK Query`.
   - If selected, show a conditional sub-option: `Use Axios? (Yes/No)`. If Yes, generate an `api/axiosInstance.ts` file; if No, use native `fetch`.
   - Show another conditional sub-option: `Enable Codegen? (Yes/No)`. If Yes, inject `graphql-codegen` or `openapi-typescript` devDependencies into `package.json` and generate a root `codegen.ts` or `openapi.config.json` file along with a `"codegen"` script.

5. **Virtual File System & Live Preview Editor**:
   - Build an interactive **Code Previewer** split-screen dashboard.
   - Left Panel: A visual File Tree sidebar displaying the generated folder structure.
   - Right Panel: A code editor component (using `@monaco-editor/react` or a robust text area) allowing users to inspect and **edit the contents of any generated file directly in the browser**.
   - The central store state must update instantly when users type in the editor, ensuring that when they click "Export ZIP", the download includes their manual modifications.

### 📁 Technical Blueprint & Files to Implement

1. **`src/types/schema.ts`**: Define strict TypeScript interfaces for the extended configuration state (architecture mode, state manager, query library, axios flag, codegen flag, and the virtual file system mapping).
2. **`src/store/useProjectStore.ts`**: The Zustand store managing the visual node/graph data AND compilation of these nodes into a mutable virtual file tree object (`Record<string, { content: string, language: string }>`).
3. **`src/lib/scaffoldEngine.ts`**: The core generator function that evaluates all toggle options and dynamically creates file path keys and string code templates.
4. **`src/components/PreviewEditor.tsx`**: The file explorer and code editor viewer syncing live changes back to the state.
5. **`src/app/page.tsx`**: The main interface layout gracefully housing the visual workspace configurer and the live code code previewer tabs.

Apply clean UI design with dark mode styling, intuitive option pickers (cards/switches), and high-performance client-side ZIP generation using `jszip`. Let's build this step-by-step.