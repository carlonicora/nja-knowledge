import { ContentStatus } from "../../shared";
import { BadRequestException } from "@nestjs/common";

/** Editorial status transitions shared by Document, Article and Discussion. */
export function nextStatus(action: "propose" | "approve" | "reject", current: string): string {
  if (action === "propose" && current === ContentStatus.cluster) return ContentStatus.proposed;
  if (action === "approve" && current === ContentStatus.proposed) return ContentStatus.knowledge;
  if (action === "reject" && (current === ContentStatus.proposed || current === ContentStatus.knowledge))
    return ContentStatus.cluster;
  throw new BadRequestException(`Cannot ${action} content in status ${current}`);
}
