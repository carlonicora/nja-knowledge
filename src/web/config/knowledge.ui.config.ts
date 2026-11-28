"use client";

import type { ModuleWithPermissions } from "@carlonicora/nextjs-jsonapi/core";
import type { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import type { SkillInterface } from "../expertise/skill/data/SkillInterface";
import type { TaxonomyInterface } from "../expertise/taxonomy/data/TaxonomyInterface";

/** An extra tab for the Skill or Taxonomy container: the same shape as the module tabs those containers build. */
export interface KnowledgeTab {
  key: ModuleWithPermissions;
  label: string;
  content: ReactNode;
}

/** The container's own `useTranslations()` result. */
export type KnowledgeTranslate = ReturnType<typeof useTranslations>;

export interface KnowledgeUiConfig {
  revalidatePaths: (path: string) => Promise<void>;
  /** A hook: the current user's saved language, or undefined to fall back to the UI locale. */
  useUserLanguage: () => string | undefined;
  /** Extra tabs, inserted just before the Translations tab. Called during the container's render. */
  tabs?: {
    skill?: (skill: SkillInterface, t: KnowledgeTranslate) => KnowledgeTab[];
    taxonomy?: (taxonomy: TaxonomyInterface, t: KnowledgeTranslate) => KnowledgeTab[];
  };
}

// Stored on globalThis so the CommonJS and ESM builds of the package share one configuration.
const KEY = Symbol.for("nja-knowledge.ui");

export function configureKnowledgeUi(config: KnowledgeUiConfig): void {
  (globalThis as unknown as Record<symbol, unknown>)[KEY] = config;
}

export function getKnowledgeUiConfig(): KnowledgeUiConfig {
  const config = (globalThis as unknown as Record<symbol, unknown>)[KEY] as KnowledgeUiConfig | undefined;
  if (!config) throw new Error("nja-knowledge: configureKnowledgeUi() was not called");
  return config;
}
