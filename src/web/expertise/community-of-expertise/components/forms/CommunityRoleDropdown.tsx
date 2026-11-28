"use client";

import { CommunityOfExpertiseService } from "../../data/CommunityOfExpertiseService";
import {
  errorToast,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@carlonicora/nextjs-jsonapi/components";
import { isAdminRole, RoleInCommunity } from "../../../../../shared";
import { useTranslations } from "next-intl";
import { useState } from "react";

type CommunityRoleDropdownProps = {
  userId: string;
  role: string;
  communityOfExpertiseId: string;
  isEditable: boolean;
  /** Number of sponsors/leaders in the community: the last one cannot be demoted. */
  adminCount: number;
  onChange?: () => Promise<void> | void;
};

const roles = Object.values(RoleInCommunity);

/** Ported verbatim from the earlier codebase's .../CommunityRoleDropdown.tsx; the role now travels on the HAS_EXPERTISE edge. */
export function CommunityRoleDropdown({
  userId,
  role,
  communityOfExpertiseId,
  isEditable,
  adminCount,
  onChange,
}: CommunityRoleDropdownProps) {
  const t = useTranslations();
  const [currentRole, setCurrentRole] = useState<string>(role || RoleInCommunity.member);

  const isLastAdmin = isAdminRole(currentRole) && adminCount <= 1;
  const translatedRole = t(`features.communityofexpertise.roles.values.${currentRole}`);

  if (!isEditable) return <>{translatedRole}</>;

  const handleRoleChange = async (newRole: string) => {
    const previousRole = currentRole;
    setCurrentRole(newRole);

    try {
      await CommunityOfExpertiseService.updateMemberRole({ id: communityOfExpertiseId, userId, role: newRole });
      await onChange?.();
    } catch (error) {
      setCurrentRole(previousRole);
      errorToast({ title: t(`features.communityofexpertise.roles.errors.update_failed`), error });
    }
  };

  return (
    <Select value={currentRole} onValueChange={handleRoleChange} disabled={isLastAdmin}>
      <SelectTrigger size="sm" className="w-[140px]">
        <SelectValue>{translatedRole}</SelectValue>
      </SelectTrigger>
      <SelectContent className="p-1">
        {roles.map((value) => (
          <SelectItem key={value} value={value}>
            {t(`features.communityofexpertise.roles.values.${value}`)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
