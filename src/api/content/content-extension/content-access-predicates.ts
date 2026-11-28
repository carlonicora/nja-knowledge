import { AccessCypher } from "../../expertise/access/access.cypher";

/**
 * Per-label access rules for the package `/contents` reads (list, by owner/author,
 * relevance), passed as `contentExtension.accessPredicates` in `main.ts`. Without
 * them every company Article, Discussion, Document and reply is returned regardless
 * of the knowledge access rules. Keyed by every label in `config.contentTypes.types`.
 *
 * Static predicates over the `content` alias: no Administrator bypass on these routes.
 */
export const CONTENT_ACCESS_PREDICATES: Record<string, string> = {
  Article: AccessCypher.contentReadable("content"),
  Discussion: AccessCypher.contentReadable("content"),
  Document: AccessCypher.contentReadable("content"),
  DiscussionReply: AccessCypher.replyReadable("content"),
};
