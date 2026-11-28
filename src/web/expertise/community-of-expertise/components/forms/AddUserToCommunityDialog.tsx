"use client";

import { CommunityOfExpertiseService } from "../../data/CommunityOfExpertiseService";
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
import { RoleInCommunity } from "../../../../../shared";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";

type AddUserToCommunityDialogProps = {
  communityOfExpertiseId: string;
  existingUserIds: string[];
  onSuccess: () => Promise<void> | void;
};

const roles = Object.values(RoleInCommunity);

/**
 * Ported from the earlier codebase's .../AddUserToCommunityDialog.tsx.
 *
 * Deviation: the backup hand-rolled a search popover; 3.5.10 ships
 * `EntitySelector` (C8's single-picker reference), so the picker is the package
 * component and only the role select and the submit are ported.
 */
export function AddUserToCommunityDialog({
  communityOfExpertiseId,
  existingUserIds,
  onSuccess,
}: AddUserToCommunityDialogProps) {
  const t = useTranslations();
  const [open, setOpen] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  const form = useForm<{ user?: { id: string; name: string }; role: string }>({
    defaultValues: { user: undefined, role: RoleInCommunity.member },
  });

  const submit = async (values: { user?: { id: string; name: string }; role: string }) => {
    if (!values.user) return;
    setIsSaving(true);
    try {
      await CommunityOfExpertiseService.addMember({
        id: communityOfExpertiseId,
        userId: values.user.id,
        role: values.role,
      });
      form.reset({ user: undefined, role: RoleInCommunity.member });
      setOpen(false);
      await onSuccess();
    } catch (error) {
      errorToast({ title: t(`features.communityofexpertise.roles.errors.add_user_failed`), error });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        {t(`features.communityofexpertise.actions.add_user`)}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="flex max-w-md flex-col">
          <DialogHeader>
            <DialogTitle>{t(`features.communityofexpertise.actions.add_user`)}</DialogTitle>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(submit)} className="flex w-full flex-col gap-y-4">
            <EntitySelector<UserInterface>
              id="user"
              form={form}
              module={Modules.User}
              retriever={(params) => UserService.findMany(params)}
              filterData={(data) => data.filter((user) => !existingUserIds.includes(user.id))}
              label={t(`features.communityofexpertise.relationships.user.label`)}
              placeholder={t(`features.communityofexpertise.relationships.user.placeholder`)}
              isRequired
            />
            <FormFieldWrapper form={form} name="role" label={t(`features.communityofexpertise.roles.label`)} isRequired>
              {(field) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="p-1">
                    {roles.map((role) => (
                      <SelectItem key={role} value={role}>
                        {t(`features.communityofexpertise.roles.values.${role}`)}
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
