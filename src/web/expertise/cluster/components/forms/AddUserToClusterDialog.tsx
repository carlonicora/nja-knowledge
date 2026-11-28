"use client";

import { ClusterService } from "../../data/ClusterService";
import {
  Button,
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  EntitySelector,
  errorToast,
} from "@carlonicora/nextjs-jsonapi/components";
import { Modules, UserInterface, UserService } from "@carlonicora/nextjs-jsonapi/core";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";

type AddUserToClusterDialogProps = {
  clusterId: string;
  /** `members` writes PART_OF, `managers` writes MANAGES. */
  variant: "members" | "managers";
  existingUserIds: string[];
  onSuccess: () => Promise<void> | void;
};

/**
 * Copy of `AddUserToCommunityDialog` without the role select: cluster
 * membership carries no role. The picker is the package `EntitySelector`.
 */
export function AddUserToClusterDialog({
  clusterId,
  variant,
  existingUserIds,
  onSuccess,
}: AddUserToClusterDialogProps) {
  const t = useTranslations();
  const [open, setOpen] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  const form = useForm<{ user?: { id: string; name: string } }>({ defaultValues: { user: undefined } });

  const label =
    variant === "managers" ? t(`features.cluster.access.add_manager`) : t(`features.cluster.access.add_user`);

  const submit = async (values: { user?: { id: string; name: string } }) => {
    if (!values.user) return;
    setIsSaving(true);
    try {
      if (variant === "managers") await ClusterService.addManager({ id: clusterId, userId: values.user.id });
      else await ClusterService.addMember({ id: clusterId, userId: values.user.id });
      form.reset({ user: undefined });
      setOpen(false);
      await onSuccess();
    } catch (error) {
      errorToast({ title: t(`features.cluster.access.add_user_failed`), error });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)} data-testid={`cluster-add-${variant}`}>
        {label}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="flex max-w-md flex-col">
          <DialogHeader>
            <DialogTitle>{label}</DialogTitle>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(submit)} className="flex w-full flex-col gap-y-4">
            <EntitySelector<UserInterface>
              id="user"
              form={form}
              module={Modules.User}
              retriever={(params) => UserService.findMany(params)}
              filterData={(data) => data.filter((user) => !existingUserIds.includes(user.id))}
              label={t(`features.cluster.relationships.user.label`)}
              placeholder={t(`features.cluster.relationships.user.placeholder`)}
              isRequired
            />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                {t(`ui.buttons.cancel`)}
              </Button>
              <Button type="submit" disabled={isSaving} data-testid={`cluster-add-${variant}-submit`}>
                {t(`ui.buttons.add`)}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
