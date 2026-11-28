import { BlockNoteService } from "@carlonicora/nestjs-neo4jsonapi";

/**
 * Convert a stored BlockNote value (a JSON string of blocks) to markdown, for
 * the chunker/summariser. Delegates to the framework's `BlockNoteService` — the
 * repo never hand-rolls a blocks→text walker.
 *
 * Backend-only: the frontend must never convert blocks to text (an editor does
 * that job there).
 */
export function blockNoteToMarkdown(json: string | undefined | null): string {
  if (!json) return "";

  let nodes: any[];
  try {
    const parsed = JSON.parse(json);
    nodes = Array.isArray(parsed) ? parsed : [];
  } catch {
    return "";
  }

  if (nodes.length === 0) return "";

  return new BlockNoteService().convertToMarkdown({ nodes }).trim();
}
