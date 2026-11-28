"use client";

import { SkillInterface } from "../../data/SkillInterface";
import { SkillService } from "../../data/SkillService";
import {
  Button,
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  errorToast,
  FormFieldWrapper,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@carlonicora/nextjs-jsonapi/components";
import { useCurrentUserContext } from "@carlonicora/nextjs-jsonapi/contexts";
import { SkillLevel } from "../../../../../shared";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";

const skillLevels = Object.values(SkillLevel);

type ClaimSkillButtonProps = {
  skill: SkillInterface;
  onSuccess?: () => Promise<void> | void;
};

/** Ported verbatim from the earlier codebase's .../ClaimSkillButton.tsx. */
export function ClaimSkillButton({ skill, onSuccess }: ClaimSkillButtonProps) {
  const t = useTranslations();
  const { currentUser } = useCurrentUserContext();
  const [open, setOpen] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const form = useForm<{ proficiency: string }>({ defaultValues: { proficiency: SkillLevel.skilled } });

  const hasClaimedSkill = skill.users.some((user) => user.id === currentUser?.id);

  if (!currentUser || hasClaimedSkill) return null;

  const submit = async (values: { proficiency: string }) => {
    setIsLoading(true);
    try {
      await SkillService.claim({ skillId: skill.id, userId: currentUser.id, proficiency: values.proficiency });
      setOpen(false);
      await onSuccess?.();
    } catch (error) {
      errorToast({ title: t(`features.skill.actions.claim_error`), error });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)} data-testid="skill-claim">
        {t(`features.skill.actions.claim`)}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="flex max-w-md flex-col">
          <DialogHeader>
            <DialogTitle>{t(`features.skill.actions.claim_skill_title`)}</DialogTitle>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(submit)} className="flex w-full flex-col gap-y-4">
            <p className="text-sm">{t(`features.skill.actions.claim_skill_description`, { name: skill.name })}</p>
            <FormFieldWrapper form={form} name="proficiency" label={t(`features.skill.proficiency.label`)} isRequired>
              {(field) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="p-1">
                    {skillLevels.map((level) => (
                      <SelectItem key={level} value={level}>
                        {t(`features.skill.proficiency.values.${level}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </FormFieldWrapper>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                {t(`ui.buttons.cancel`)}
              </Button>
              <Button type="submit" disabled={isLoading}>
                {t(`ui.buttons.confirm`)}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
