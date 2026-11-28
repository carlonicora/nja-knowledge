"use client";

import SkillList from "../lists/SkillList";
import { RoundPageContainer } from "@carlonicora/nextjs-jsonapi/components";
import { KnowledgeModules } from "../../../../knowledge.registry";

function SkillListContainerInternal() {
  return (
    <RoundPageContainer module={KnowledgeModules.ExpertiseSkill} fullWidth>
      <SkillList fullWidth />
    </RoundPageContainer>
  );
}

export default function SkillListContainer() {
  return <SkillListContainerInternal />;
}
