"use client";

import { Modules } from "@carlonicora/nextjs-jsonapi/core";
import { configureKnowledgeUi } from "@carlonicora/nja-knowledge/web";
import { TrainingList } from "@/features/training/components/TrainingList";
import { useSavedLanguage } from "@/features/user/hooks/useSavedLanguage";
import { revalidatePaths } from "@/utils/revalidation";

configureKnowledgeUi({
  revalidatePaths,
  useUserLanguage: useSavedLanguage,
  tabs: {
    skill: (skill, t) => [
      { key: Modules.Training, label: t(`entities.trainings`, { count: 2 }), content: <TrainingList skill={skill} /> },
    ],
  },
});

export function KnowledgeUiSetup(): null {
  return null;
}
