"use client";

import { SkillProvider } from "../../contexts/SkillContext";
import SkillListContainer from "../containers/SkillListContainer";

export function SkillListScreen() {
  return (
    <SkillProvider>
      <SkillListContainer />
    </SkillProvider>
  );
}
