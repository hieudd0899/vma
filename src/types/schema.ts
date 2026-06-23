export type ArchMode = "monorepo" | "single";

export type StateMgr = "none" | "zustand" | "redux" | "mobx";

export type QueryLib = "none" | "tanstack" | "rtk";

export type NodeSubType =
  | "nextjs"
  | "vite"
  | "cms"
  | "ui"
  | "utils"
  | "tsconfig"
  | "eslintconfig";

export type NodeCategory = "app" | "package";

export interface VirtualFile {
  content: string;
  language: string;
}

/** Flat map: file path → { content, language } */
export type VirtualFS = Record<string, VirtualFile>;

export interface ProjectConfig {
  archMode: ArchMode;
  stateMgr: StateMgr;
  queryLib: QueryLib;
  useAxios: boolean;
  enableCodegen: boolean;
}

export const DEFAULT_CONFIG: ProjectConfig = {
  archMode: "monorepo",
  stateMgr: "none",
  queryLib: "none",
  useAxios: false,
  enableCodegen: false,
};
