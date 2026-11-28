"use client";

import { useContentLanguage } from "../../../../common/hooks/useContentLanguage";
import { resolveBlockNoteField } from "../../../common/i18n/resolveBlockNoteField";
import { AddUserToSkillDialog } from "../forms/AddUserToSkillDialog";
import { ClaimSkillButton } from "../forms/ClaimSkillButton";
import { SkillProficiencyDropdown } from "../forms/SkillProficiencyDropdown";
import { SkillInterface } from "../../data/SkillInterface";
import { SkillService } from "../../data/SkillService";
import { TaxonomyBadgesList } from "../../../taxonomy/components/lists/TaxonomyBadgesList";
import {
  BlockNoteEditorContainer,
  Button,
  Card,
  errorToast,
  MicroLabel,
  UserAvatar,
} from "@carlonicora/nextjs-jsonapi/components";
import { useTranslations } from "next-intl";

type SkillContentProps = {
  skill: SkillInterface;
  onChange?: () => Promise<void> | void;
};

export function SkillContent({ skill, onChange }: SkillContentProps) {
  const t = useTranslations();
  const language = useContentLanguage();

  // Stored translations win over the original text for the reader's language (C9).
  const description = resolveBlockNoteField({
    original: skill.description,
    translation: skill.translation,
    field: "description",
    language,
  });

  const reload = async () => {
    await onChange?.();
  };

  const removeUser = async (userId: string) => {
    try {
      await SkillService.removeUser({ skillId: skill.id, userId });
      await reload();
    } catch (error) {
      errorToast({ title: t(`features.skill.proficiency.errors.remove_failed`), error });
    }
  };

  return (
    <div className="flex flex-col gap-y-8">
      <div className="flex flex-col gap-y-3">
        <MicroLabel>{t(`features.skill.fields.description.label`)}</MicroLabel>
        <Card className="flex w-full flex-col p-4">
          <BlockNoteEditorContainer id={skill.id} type="skill" initialContent={description} />
        </Card>
      </div>

      {skill.taxonomies.length > 0 && (
        <div className="flex flex-col gap-y-3">
          <MicroLabel>{t(`entities.taxonomies`, { count: 2 })}</MicroLabel>
          <TaxonomyBadgesList taxonomies={skill.taxonomies} />
        </div>
      )}

      <div className="flex flex-col gap-y-3">
        <div className="flex flex-row items-center justify-between">
          <MicroLabel>{t(`features.skill.sections.holders`)}</MicroLabel>
          <div className="flex flex-row items-center gap-2">
            <ClaimSkillButton skill={skill} onSuccess={reload} />
            <AddUserToSkillDialog
              skillId={skill.id}
              existingUserIds={skill.users.map((user) => user.id)}
              onSuccess={reload}
            />
          </div>
        </div>
        {skill.users.length === 0 ? (
          <span className="text-muted-foreground text-xs">{t(`generic.empty_list`)}</span>
        ) : (
          <Card className="flex w-full flex-col divide-y p-0">
            {skill.users.map((user) => (
              <div
                key={user.id}
                data-testid={`skill-holder-${user.id}`}
                className="flex flex-row items-center justify-between gap-2 p-3"
              >
                <div className="flex flex-row items-center gap-2 text-sm">
                  <UserAvatar user={user} />
                  {user.name}
                </div>
                <div className="flex flex-row items-center gap-2">
                  <SkillProficiencyDropdown
                    userId={user.id}
                    proficiency={user.proficiency}
                    skillId={skill.id}
                    isEditable
                    onChange={reload}
                  />
                  <Button variant="ghost" size="sm" onClick={() => removeUser(user.id)}>
                    {t(`ui.buttons.remove`)}
                  </Button>
                </div>
              </div>
            ))}
          </Card>
        )}
      </div>
    </div>
  );
}
