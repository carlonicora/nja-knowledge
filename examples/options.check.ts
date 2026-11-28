import type { KnowledgeControllerDecorators, KnowledgeModuleConfig } from "@carlonicora/nja-knowledge/api";
import type { KnowledgeUiConfig } from "@carlonicora/nja-knowledge/web";
import type { KnowledgeModuleOptions } from "@carlonicora/nja-knowledge/web/core";

type Exact<T, K extends readonly string[]> = [Exclude<keyof T, K[number]>] extends [never]
  ? [Exclude<K[number], keyof T>] extends [never]
    ? true
    : false
  : false;

export const DOCUMENTED_OPTIONS = {
  apiModule: ["decorators", "imports"],
  apiDecorators: ["controller", "routes"],
  webUi: ["revalidatePaths", "useUserLanguage", "tabs"],
  webModule: ["feature", "pageUrl"],
} as const;

type D = typeof DOCUMENTED_OPTIONS;
export const OPTIONS_MATCH_TYPES: [
  Exact<KnowledgeModuleConfig, D["apiModule"]>,
  Exact<KnowledgeControllerDecorators, D["apiDecorators"]>,
  Exact<KnowledgeUiConfig, D["webUi"]>,
  Exact<KnowledgeModuleOptions, D["webModule"]>,
] = [true, true, true, true];
