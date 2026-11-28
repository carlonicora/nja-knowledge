"use client";

import "../../../common/hooks/useExpertiseUserTableStructure";

import { ExpertiseUserFields, ExpertiseUsersTable } from "../../../common/hooks/useExpertiseUserTableStructure";
import { AddUserToCommunityDialog } from "../forms/AddUserToCommunityDialog";
import { CommunityRoleDropdown } from "../forms/CommunityRoleDropdown";
import { CommunityMemberMeta, CommunityOfExpertiseInterface } from "../../data/CommunityOfExpertiseInterface";
import { CommunityOfExpertiseService } from "../../data/CommunityOfExpertiseService";
import { DataListRetriever, useDataListRetriever } from "@carlonicora/nextjs-jsonapi/client";
import { Button, ContentListTable, errorToast } from "@carlonicora/nextjs-jsonapi/components";
import { Modules, UserInterface } from "@carlonicora/nextjs-jsonapi/core";
import { isAdminRole } from "../../../../../shared";
import { useTranslations } from "next-intl";
import { ReactNode, useRef, useState } from "react";

type CommunityMemberRow = UserInterface & CommunityMemberMeta;

type CommunityMembersListProps = {
  communityOfExpertise: CommunityOfExpertiseInterface;
  /** `members` lists HAS_EXPERTISE (with its role), `managers` lists MANAGES. */
  variant?: "members" | "managers";
  propagateChanges?: (communityOfExpertise: CommunityOfExpertiseInterface) => void;
};

/**
 * People attached to a community of expertise.
 *
 * Rows come off the entity's own relationships (C4 has no
 * `communities-of-expertise/:id/members` read) and are refreshed with
 * `findOne` after a write. Shape copied from
 * ~/Development/neural-erp/.../LabourCategoryUsersList.tsx.
 */
export default function CommunityMembersList({
  communityOfExpertise,
  variant = "members",
  propagateChanges,
}: CommunityMembersListProps) {
  const t = useTranslations();

  const pick = (value: CommunityOfExpertiseInterface): CommunityMemberRow[] =>
    (variant === "managers" ? (value.managers as CommunityMemberRow[]) : value.members) ?? [];

  const [users, setUsers] = useState<CommunityMemberRow[]>(pick(communityOfExpertise));
  const usersRef = useRef<CommunityMemberRow[]>(users);

  const data: DataListRetriever<UserInterface> = useDataListRetriever({
    module: Modules.User,
    retriever: async () => usersRef.current,
    retrieverParams: {},
  });

  const reload = async () => {
    const fresh = await CommunityOfExpertiseService.findOne({ id: communityOfExpertise.id });
    // The ref is updated before the refresh so the retriever closure reads the
    // new rows without waiting for React to re-render.
    usersRef.current = pick(fresh);
    setUsers(usersRef.current);
    propagateChanges?.(fresh);
    await data.refresh();
  };

  const remove = async (user: UserInterface) => {
    try {
      if (variant === "managers")
        await CommunityOfExpertiseService.removeManager({ id: communityOfExpertise.id, userId: user.id });
      else await CommunityOfExpertiseService.removeMember({ id: communityOfExpertise.id, userId: user.id });
      await reload();
    } catch (error) {
      errorToast({ title: t(`features.communityofexpertise.access.remove_error`), error });
    }
  };

  const adminCount = users.filter((user) => isAdminRole(user.role)).length;

  const context = {
    metaHeader: t(`features.communityofexpertise.roles.label`),
    renderMeta:
      variant === "members"
        ? (user: UserInterface) => (
            <CommunityRoleDropdown
              userId={user.id}
              role={(user as CommunityMemberRow).role}
              communityOfExpertiseId={communityOfExpertise.id}
              isEditable
              adminCount={adminCount}
              onChange={reload}
            />
          )
        : undefined,
    renderActions: (user: UserInterface) => (
      <Button variant="ghost" size="sm" onClick={() => remove(user)}>
        {t(`ui.buttons.remove`)}
      </Button>
    ),
  };

  const functions: ReactNode[] =
    variant === "members"
      ? [
          <AddUserToCommunityDialog
            key="add-user"
            communityOfExpertiseId={communityOfExpertise.id}
            existingUserIds={users.map((user) => user.id)}
            onSuccess={reload}
          />,
        ]
      : [];

  return (
    <ContentListTable
      data={data}
      fields={
        variant === "members"
          ? [ExpertiseUserFields.name, ExpertiseUserFields.email, ExpertiseUserFields.meta, ExpertiseUserFields.actions]
          : [ExpertiseUserFields.name, ExpertiseUserFields.email, ExpertiseUserFields.actions]
      }
      tableGeneratorType={ExpertiseUsersTable}
      title={
        variant === "managers"
          ? t(`features.communityofexpertise.sections.managers`)
          : t(`features.communityofexpertise.sections.members`)
      }
      functions={functions}
      context={context}
    />
  );
}
