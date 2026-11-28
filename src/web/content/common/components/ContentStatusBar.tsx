"use client";

import ContentStatusBadge from "./ContentStatusBadge";
import { ContentStatus } from "../../../../shared";
import { Button, errorToast } from "@carlonicora/nextjs-jsonapi/components";
import { useTranslations } from "next-intl";
import { useCallback, useState } from "react";

type ContentAction = "propose" | "approve" | "reject";

type ContentStatusBarProps = {
  status: string;
  propose: () => Promise<unknown>;
  approve: () => Promise<unknown>;
  reject: () => Promise<unknown>;
  onChanged?: (entity: any) => void;
};

const NEXT_STATUS: Record<ContentAction, string> = {
  propose: ContentStatus.proposed,
  approve: ContentStatus.knowledge,
  reject: ContentStatus.cluster,
};

/**
 * Badge plus the editorial workflow controls (spec §5.2).
 *
 * The buttons are shown from the status alone — the API owns the "who may do this" rule
 * (C5 predicates), so a user without the right lands on a 403 toast rather than on a
 * client-side guess. Optimistic set with rollback copied from
 * ~/Development/neural-erp .../WarehouseStatusSelect.tsx.
 */
export function ContentStatusBar({ status, propose, approve, reject, onChanged }: ContentStatusBarProps) {
  const t = useTranslations();
  const [currentStatus, setCurrentStatus] = useState<string>(status);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  const run = useCallback(
    async (action: ContentAction, call: () => Promise<unknown>) => {
      const previousStatus = currentStatus;
      setCurrentStatus(NEXT_STATUS[action]);
      setIsSaving(true);

      try {
        const updated = await call();
        onChanged?.(updated);
      } catch (error) {
        setCurrentStatus(previousStatus);
        errorToast({ title: t(`features.content.errors.${action}`), error });
      } finally {
        setIsSaving(false);
      }
    },
    [currentStatus, onChanged, t],
  );

  return (
    <div className="flex flex-row items-center gap-x-2">
      <ContentStatusBadge status={currentStatus} />
      {currentStatus === ContentStatus.cluster && (
        <Button
          size="sm"
          variant="outline"
          disabled={isSaving}
          data-testid="content-propose"
          onClick={() => run("propose", propose)}
        >
          {t(`features.content.actions.propose`)}
        </Button>
      )}
      {currentStatus === ContentStatus.proposed && (
        <>
          <Button size="sm" disabled={isSaving} data-testid="content-approve" onClick={() => run("approve", approve)}>
            {t(`features.content.actions.approve`)}
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={isSaving}
            data-testid="content-reject"
            onClick={() => run("reject", reject)}
          >
            {t(`features.content.actions.reject`)}
          </Button>
        </>
      )}
    </div>
  );
}

export default ContentStatusBar;
