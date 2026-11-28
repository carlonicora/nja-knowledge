import { SystemRoles } from "@carlonicora/nestjs-neo4jsonapi";
import type { Neo4jService } from "@carlonicora/nestjs-neo4jsonapi";
import type { ClsService } from "nestjs-cls";

/**
 * AccessCypher — the single source of every access predicate.
 *
 * Every function returns a Cypher boolean fragment for a node alias. The
 * fragments are used in two places:
 *
 * 1. `AbstractRepository.buildUserHasAccess()` overrides, so unauthorised rows
 *    never leave Neo4j on the read path;
 * 2. `<X>Repository.userCan()` write-side guards, so services can throw
 *    `ForbiddenException` before mutating.
 *
 * `$currentUserId` is always bound by `Neo4jService.initQuery()` (it reads the
 * CLS `userId`), so the fragments can reference it directly. Note that the
 * `currentUser` alias exists only when the CLS `userId` is set — these
 * fragments deliberately never use it, only the `$currentUserId` parameter.
 *
 * Nothing here interpolates user input: the only interpolated value is the
 * caller's own node alias.
 */
export const AccessCypher = {
  /** cluster readable: Global, member, or manager of it or any ancestor */
  clusterReadable: (n: string): string => `(
    coalesce(${n}.isGlobal, false) = true
    OR EXISTS { MATCH (${n})<-[:PART_OF]-(:User {id: $currentUserId}) }
    OR EXISTS { MATCH (${n})-[:INSIDE*0..]->(:Cluster)<-[:MANAGES]-(:User {id: $currentUserId}) }
  )`,

  /** cluster managed: manager of it or any ancestor */
  clusterManaged: (n: string): string =>
    `EXISTS { MATCH (${n})-[:INSIDE*0..]->(:Cluster)<-[:MANAGES]-(:User {id: $currentUserId}) }`,

  /** community managed: direct manager, or manager of its cluster chain */
  communityManaged: (n: string): string => `(
    EXISTS { MATCH (${n})<-[:MANAGES]-(:User {id: $currentUserId}) }
    OR EXISTS { MATCH (${n})-[:PART_OF]->(:Cluster)-[:INSIDE*0..]->(:Cluster)<-[:MANAGES]-(:User {id: $currentUserId}) }
  )`,

  /** community readable: member or managed */
  communityReadable: (n: string): string => `(
    EXISTS { MATCH (${n})<-[:HAS_EXPERTISE]-(:User {id: $currentUserId}) }
    OR ${AccessCypher.communityManaged(n)}
  )`,

  /** expert by skill: expert/master on a skill composed by a taxonomy tagging the content */
  contentExpert: (n: string): string =>
    `EXISTS { MATCH (${n})<-[:HAS_KNOWLEDGE]-(:Taxonomy)<-[:COMPOSED_BY]-(:ExpertiseSkill)<-[hs:HAS_SKILL]-(:User {id: $currentUserId}) WHERE hs.proficiency IN ['expert','master'] }`,

  /** content readable: knowledge, CoE readable, or expert */
  contentReadable: (n: string): string => `(
    ${n}.status = 'knowledge'
    OR EXISTS { MATCH (${n})-[:CONTAINED_IN]->(${n}_coe:CommunityOfExpertise) WHERE ${AccessCypher.communityReadable(`${n}_coe`)} }
    OR ${AccessCypher.contentExpert(n)}
  )`,

  /** content editable: author, editor, CoE managed, or expert */
  contentEditable: (n: string): string => `(
    EXISTS { MATCH (${n})<-[:PUBLISHED]-(:User {id: $currentUserId}) }
    OR EXISTS { MATCH (${n})<-[:EDITED]-(:User {id: $currentUserId}) }
    OR EXISTS { MATCH (${n})-[:CONTAINED_IN]->(${n}_coe:CommunityOfExpertise) WHERE ${AccessCypher.communityManaged(`${n}_coe`)} }
    OR ${AccessCypher.contentExpert(n)}
  )`,

  /** reply readable through its discussion */
  replyReadable: (n: string): string =>
    `EXISTS { MATCH (${n})-[:IN_REPLY_TO]->(${n}_d:Discussion) WHERE ${AccessCypher.contentReadable(`${n}_d`)} }`,

  /** manager of any CoE inside the Global cluster */
  isGlobalManager: (): string =>
    `EXISTS { MATCH (:User {id: $currentUserId})-[:MANAGES]->(:CommunityOfExpertise)-[:PART_OF]->(g:Cluster) WHERE coalesce(g.isGlobal, false) = true }`,
};

/** Administrator / CompanyAdministrator bypass — read from the CLS `roles` the JwtAuthGuard sets. */
export function isAdministratorRoles(roles: string[] | undefined): boolean {
  return (roles ?? []).some((r) => r === SystemRoles.Administrator || r === SystemRoles.CompanyAdministrator);
}

/**
 * Write-side guard shared by every `<X>Repository.userCan()`: runs `predicate`
 * against the `labelName` node `id`, but ONLY when that node belongs to the
 * caller's CLS company.
 *
 * The node is matched through the `company` alias `initQuery()` binds, so an id
 * of another company's node answers false for everyone. Administrators and
 * company administrators skip the predicate, never the company join: their
 * bypass covers their own company only. Without a CLS company (no request
 * context) nothing is allowed, since an unbound `company` would match any.
 *
 * The boolean is read through `readScalars()`, the pattern for scalar
 * utility reads. `labelName` and the predicate's alias are code constants,
 * never user input; the id stays a `$param`.
 */
export async function userCanInCompany(params: {
  neo4j: Neo4jService;
  clsService: ClsService;
  labelName: string;
  id: string;
  predicate: (n: string) => string;
}): Promise<boolean> {
  if (!params.id || !params.clsService.get("companyId")) return false;

  const alias = "accessTarget";
  const allowed = isAdministratorRoles(params.clsService.get("roles")) ? "true" : params.predicate(alias);

  const query = params.neo4j.initQuery();
  query.queryParams = { ...query.queryParams, id: params.id };
  query.query += `
    MATCH (${alias}:${params.labelName} {id: $id})-[:BELONGS_TO]->(company)
    RETURN ${allowed} AS allowed
  `;
  const [isAllowed] = await params.neo4j.readScalars({
    query: query.query,
    queryParams: query.queryParams,
    map: (row) => row.allowed === true,
  });
  return isAllowed === true;
}
