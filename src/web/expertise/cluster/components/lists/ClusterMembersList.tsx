"use client";

import "../../../common/hooks/useExpertiseUserTableStructure";

import { ExpertiseUserFields, ExpertiseUsersTable } from "../../../common/hooks/useExpertiseUserTableStructure";
import { AddUserToClusterDialog } from "../forms/AddUserToClusterDialog";
import { ClusterInterface } from "../../data/ClusterInterface";
import { ClusterService } from "../../data/ClusterService";
import { DataListRetriever, useDataListRetriever } from "@carlonicora/nextjs-jsonapi/client";
import { Button, ContentListTable, errorToast } from "@carlonicora/nextjs-jsonapi/components";
import { Modules, UserInterface } from "@carlonicora/nextjs-jsonapi/core";
import { useTranslations } from "next-intl";
import { ReactNode, useRef, useState } from "react";

type ClusterMembersListProps = {
  cluster: ClusterInterface;
  /** `members` lists PART_OF, `managers` lists MANAGES. */
  variant?: "members" | "managers";
  propagateChanges?: (cluster: ClusterInterface) => void;
};

/**
 * People attached to a cluster.
 *
 * There is no `clusters/:id/users` route in C4 — members, managers and
 * requesters arrive as relationships of the cluster itself — so the retriever
 * reads the rows already on the entity and `ClusterService.findOne` refreshes
 * them after a write. Shape copied from
 * ~/Development/neural-erp/.../LabourCategoryUsersList.tsx (context carries the
 * row actions).
 */
export default function ClusterMembersList({
  cluster,
  variant = "members",
  propagateChanges,
}: ClusterMembersListProps) {
  const t = useTranslations();

  const pick = (value: ClusterInterface) => (variant === "managers" ? value.managers : value.members);

  const [users, setUsers] = useState<UserInterface[]>(pick(cluster));
  const usersRef = useRef<UserInterface[]>(users);

  const data: DataListRetriever<UserInterface> = useDataListRetriever({
    module: Modules.User,
    retriever: async () => usersRef.current,
    retrieverParams: {},
  });

  const reload = async () => {
    const fresh = await ClusterService.findOne({ id: cluster.id });
    // The ref is updated before the refresh so the retriever closure reads the
    // new rows without waiting for React to re-render.
    usersRef.current = pick(fresh);
    setUsers(usersRef.current);
    propagateChanges?.(fresh);
    await data.refresh();
  };

  const remove = async (user: UserInterface) => {
    try {
      if (variant === "managers") await ClusterService.removeManager({ id: cluster.id, userId: user.id });
      else await ClusterService.removeMember({ id: cluster.id, userId: user.id });
      await reload();
    } catch (error) {
      errorToast({ title: t(`features.cluster.access.remove_error`), error });
    }
  };

  const context = {
    renderActions: (user: UserInterface) => (
      <Button variant="ghost" size="sm" onClick={() => remove(user)}>
        {t(`ui.buttons.remove`)}
      </Button>
    ),
  };

  const functions: ReactNode[] = [
    <AddUserToClusterDialog
      key="add-user"
      clusterId={cluster.id}
      variant={variant}
      existingUserIds={users.map((user) => user.id)}
      onSuccess={reload}
    />,
  ];

  return (
    <ContentListTable
      data={data}
      fields={[ExpertiseUserFields.name, ExpertiseUserFields.email, ExpertiseUserFields.actions]}
      tableGeneratorType={ExpertiseUsersTable}
      title={variant === "managers" ? t(`features.cluster.sections.managers`) : t(`features.cluster.sections.members`)}
      functions={functions}
      context={context}
    />
  );
}
