"use client";

import { contentStatusVariant } from "../utils/contentStatus";
import { Badge } from "@carlonicora/nextjs-jsonapi/components";
import { useTranslations } from "next-intl";

type ContentStatusBadgeProps = {
  status: string;
};

export function ContentStatusBadge({ status }: ContentStatusBadgeProps) {
  const t = useTranslations();

  return (
    <Badge variant={contentStatusVariant(status)} data-testid="content-status-badge">
      {t(`features.content.status.${status}`)}
    </Badge>
  );
}

export default ContentStatusBadge;
