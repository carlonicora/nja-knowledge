"use client";

import type { JsonApiHydratedDataInterface } from "@carlonicora/nextjs-jsonapi/core";
import { SkillProvider } from "../../contexts/SkillContext";
import SkillContainer from "../containers/SkillContainer";

export function SkillDetailScreen({ dehydratedSkill }: { dehydratedSkill: JsonApiHydratedDataInterface }) {
  return (
    <SkillProvider dehydratedSkill={dehydratedSkill}>
      <SkillContainer />
    </SkillProvider>
  );
}
