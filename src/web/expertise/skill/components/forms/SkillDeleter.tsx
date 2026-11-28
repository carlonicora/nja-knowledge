"use client";

import { SkillInterface } from "../../data/SkillInterface";
import { SkillService } from "../../data/SkillService";
import { CommonDeleter } from "@carlonicora/nextjs-jsonapi/components";
import { usePageUrlGenerator } from "@carlonicora/nextjs-jsonapi/client";

import { useTranslations } from "next-intl";
import { KnowledgeModules } from "../../../../knowledge.registry";

type SkillDeleterProps = {
  skill: SkillInterface;
};

function SkillDeleterInternal({ skill }: SkillDeleterProps) {
  const t = useTranslations();
  const generateUrl = usePageUrlGenerator();

  if (!skill) return null;

  return (
    <CommonDeleter
      type={`skills`}
      deleteFunction={() => SkillService.delete({ skillId: skill.id })}
      redirectTo={
        KnowledgeModules.ExpertiseSkill.pageUrl ? generateUrl({ page: KnowledgeModules.ExpertiseSkill }) : undefined
      }
    />
  );
}

export default function SkillDeleter(props: SkillDeleterProps) {
  return <SkillDeleterInternal {...props} />;
}
