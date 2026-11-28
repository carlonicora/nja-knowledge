"use client";

import { CommunityOfExpertiseInterface } from "../../data/CommunityOfExpertiseInterface";
import { CommunityOfExpertiseService } from "../../data/CommunityOfExpertiseService";
import { Badge, Button, errorToast } from "@carlonicora/nextjs-jsonapi/components";
import { useCurrentUserContext } from "@carlonicora/nextjs-jsonapi/contexts";
import { useTranslations } from "next-intl";
import { useState } from "react";

type CommunityAccessButtonsProps = {
  communityOfExpertise: CommunityOfExpertiseInterface;
  propagateChanges?: (communityOfExpertise: CommunityOfExpertiseInterface) => void;
  size?: "small" | "default";
};

/**
 * Join controls for a community of expertise.
 *
 * Ported from the earlier codebase's .../CommunityOfExpertiseJoinButtons.tsx:
 * the immediate join became an access REQUEST (spec §5.1), so the two states are
 * "ask to join" and "waiting for a manager".
 */
export default function CommunityAccessButtons({
  communityOfExpertise,
  propagateChanges,
  size = "default",
}: CommunityAccessButtonsProps) {
  const t = useTranslations();
  const { currentUser } = useCurrentUserContext();
  const [isLoading, setIsLoading] = useState<boolean>(false);
  // Local state, not a re-read, and declared with the other hooks so the early
  // returns below cannot skip it. `reload()` asks the API for the entity by id,
  // and a user who has just asked to JOIN a cluster/community cannot read it yet
  // — the access predicate refuses with 403. Deriving "pending" from that read
  // meant the badge never appeared and a SUCCESSFUL request was reported as a
  // failure ("Could not request access"). The request is the source of truth;
  // the re-read is best effort.
  const [isPending, setIsPending] = useState<boolean>(
    communityOfExpertise.requesters.some((user) => user.id === currentUser?.id),
  );

  if (!currentUser) return null;

  const isMember =
    communityOfExpertise.members.some((user) => user.id === currentUser.id) ||
    communityOfExpertise.managers.some((user) => user.id === currentUser.id);

  if (isMember) return null;

  const buttonSize = size === "small" ? "sm" : "default";

  const reload = async () => {
    if (!propagateChanges) return;
    // Best effort: a requester cannot read the entity it is asking to join.
    try {
      propagateChanges(await CommunityOfExpertiseService.findOne({ id: communityOfExpertise.id }));
    } catch {
      // ignore — the local state above already reflects the write
    }
  };

  const requestAccess = async () => {
    setIsLoading(true);
    try {
      await CommunityOfExpertiseService.requestAccess({ id: communityOfExpertise.id });
      setIsPending(true);
      await reload();
    } catch (error) {
      errorToast({ title: t(`features.communityofexpertise.access.request_error`), error });
    } finally {
      setIsLoading(false);
    }
  };

  const withdrawRequest = async () => {
    setIsLoading(true);
    try {
      await CommunityOfExpertiseService.rejectAccess({ id: communityOfExpertise.id, userId: currentUser.id });
      setIsPending(false);
      await reload();
    } catch (error) {
      errorToast({ title: t(`features.communityofexpertise.access.withdraw_error`), error });
    } finally {
      setIsLoading(false);
    }
  };

  if (isPending)
    return (
      <div className="flex items-center gap-2">
        <Badge variant="softYellow" data-testid="community-request-pending">
          {t(`features.communityofexpertise.access.pending`)}
        </Badge>
        <Button variant="ghost" size={buttonSize} onClick={withdrawRequest} disabled={isLoading}>
          {t(`features.communityofexpertise.access.withdraw`)}
        </Button>
      </div>
    );

  return (
    <Button
      variant="outline"
      size={buttonSize}
      onClick={requestAccess}
      disabled={isLoading}
      data-testid="community-request-access"
    >
      {t(`features.communityofexpertise.access.request`)}
    </Button>
  );
}
