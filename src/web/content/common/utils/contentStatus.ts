import { ContentStatus } from "../../../../shared";

export type ContentStatusVariant = "softGray" | "softYellow" | "softGreen";

/**
 * Editorial status → Badge variant (`packages/nextjs-jsonapi/src/shadcnui/ui/badge.tsx`).
 * cluster = not yet proposed, proposed = awaiting a global manager, knowledge = approved.
 */
export function contentStatusVariant(status: string | undefined): ContentStatusVariant {
  switch (status) {
    case ContentStatus.proposed:
      return "softYellow";
    case ContentStatus.knowledge:
      return "softGreen";
    case ContentStatus.cluster:
    default:
      return "softGray";
  }
}
