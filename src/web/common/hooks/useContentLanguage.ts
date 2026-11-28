"use client";

import { useLocale } from "next-intl";
import { getKnowledgeUiConfig } from "../../config/knowledge.ui.config";

/**
 * The language stored translations are resolved into.
 *
 * The app's `useUserLanguage` hook returns the current user's saved language;
 * when it is missing (anonymous visitor, or a user who never picked one) the UI
 * locale is the fallback.
 */
export function useContentLanguage(): string {
  const language = getKnowledgeUiConfig().useUserLanguage();
  const locale = useLocale();

  return language ?? locale;
}
