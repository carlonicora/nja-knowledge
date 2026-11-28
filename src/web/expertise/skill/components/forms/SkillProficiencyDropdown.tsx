"use client";

import { SkillService } from "../../data/SkillService";
import {
  errorToast,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@carlonicora/nextjs-jsonapi/components";
import { SkillLevel } from "../../../../../shared";
import { useTranslations } from "next-intl";
import { useState } from "react";

type SkillProficiencyDropdownProps = {
  userId: string;
  proficiency: string;
  skillId: string;
  isEditable: boolean;
  onChange?: () => Promise<void> | void;
};

const proficiencies = Object.values(SkillLevel);

/** Ported verbatim from the earlier codebase's .../SkillProficiencyDropdown.tsx; the level travels on the HAS_SKILL edge. */
export function SkillProficiencyDropdown({
  userId,
  proficiency,
  skillId,
  isEditable,
  onChange,
}: SkillProficiencyDropdownProps) {
  const t = useTranslations();
  const [currentProficiency, setCurrentProficiency] = useState<string>(proficiency || SkillLevel.aware);

  const translatedProficiency = t(`features.skill.proficiency.values.${currentProficiency}`);

  if (!isEditable) return <>{translatedProficiency}</>;

  const handleProficiencyChange = async (newProficiency: string) => {
    const previousProficiency = currentProficiency;
    setCurrentProficiency(newProficiency);

    try {
      await SkillService.updateProficiency({ skillId, userId, proficiency: newProficiency });
      await onChange?.();
    } catch (error) {
      setCurrentProficiency(previousProficiency);
      errorToast({ title: t(`features.skill.proficiency.errors.update_failed`), error });
    }
  };

  return (
    <Select value={currentProficiency} onValueChange={handleProficiencyChange}>
      <SelectTrigger size="sm" className="w-[140px]">
        <SelectValue>{translatedProficiency}</SelectValue>
      </SelectTrigger>
      <SelectContent className="p-1">
        {proficiencies.map((value) => (
          <SelectItem key={value} value={value}>
            {t(`features.skill.proficiency.values.${value}`)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
