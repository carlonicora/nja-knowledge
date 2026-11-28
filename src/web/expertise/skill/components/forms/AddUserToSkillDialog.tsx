"use client";

import { SkillService } from "../../data/SkillService";
import {
  Button,
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  EntitySelector,
  errorToast,
  FormFieldWrapper,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@carlonicora/nextjs-jsonapi/components";
import { Modules, UserInterface, UserService } from "@carlonicora/nextjs-jsonapi/core";
import { SkillLevel } from "../../../../../shared";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";

type AddUserToSkillDialogProps = {
  skillId: string;
  existingUserIds: string[];
  onSuccess: () => Promise<void> | void;
};

const proficiencies = Object.values(SkillLevel);

/**
 * Ported from the earlier codebase's .../AddUserToSkillDialog.tsx.
 *
 * Deviation: the backup hand-rolled a search popover; 3.5.10 ships
 * `EntitySelector` (C8's single-picker reference), so the picker is the package
 * component and only the proficiency select and the submit are ported.
 */
export function AddUserToSkillDialog({ skillId, existingUserIds, onSuccess }: AddUserToSkillDialogProps) {
  const t = useTranslations();
  const [open, setOpen] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  const form = useForm<{ user?: { id: string; name: string }; proficiency: string }>({
    defaultValues: { user: undefined, proficiency: SkillLevel.aware },
  });

  const submit = async (values: { user?: { id: string; name: string }; proficiency: string }) => {
    if (!values.user) return;
    setIsSaving(true);
    try {
      await SkillService.claim({ skillId, userId: values.user.id, proficiency: values.proficiency });
      form.reset({ user: undefined, proficiency: SkillLevel.aware });
      setOpen(false);
      await onSuccess();
    } catch (error) {
      errorToast({ title: t(`features.skill.proficiency.errors.add_user_failed`), error });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        {t(`features.skill.actions.add_user`)}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="flex max-w-md flex-col">
          <DialogHeader>
            <DialogTitle>{t(`features.skill.actions.add_user`)}</DialogTitle>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(submit)} className="flex w-full flex-col gap-y-4">
            <EntitySelector<UserInterface>
              id="user"
              form={form}
              module={Modules.User}
              retriever={(params) => UserService.findMany(params)}
              filterData={(data) => data.filter((user) => !existingUserIds.includes(user.id))}
              label={t(`features.skill.relationships.user.label`)}
              placeholder={t(`features.skill.relationships.user.placeholder`)}
              isRequired
            />
            <FormFieldWrapper form={form} name="proficiency" label={t(`features.skill.proficiency.label`)} isRequired>
              {(field) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="p-1">
                    {proficiencies.map((proficiency) => (
                      <SelectItem key={proficiency} value={proficiency}>
                        {t(`features.skill.proficiency.values.${proficiency}`)}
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
              <Button type="submit" disabled={isSaving}>
                {t(`ui.buttons.add`)}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
