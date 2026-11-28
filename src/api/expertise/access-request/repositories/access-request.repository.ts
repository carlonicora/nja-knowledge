import {
  AbstractRepository,
  buildListOrderByClause,
  codeOrderBy,
  JsonApiCursorInterface,
  Neo4jService,
  SecurityService,
} from "@carlonicora/nestjs-neo4jsonapi";
import { Injectable } from "@nestjs/common";
import { ClsService } from "nestjs-cls";
import { AccessRequest, AccessRequestDescriptor } from "../entities/access-request";
import { accessRequestMeta } from "../entities/access-request.meta";
import {
  AccessRequestClusterRepository,
  AccessRequestCommunityOfExpertiseRepository,
} from "./access-request-target.repository";

/**
 * The manager inbox: a read-only projection of the `REQUESTED_ACCESS_TO` edges into clusters and
 * communities of expertise, mapped through `AccessRequestDescriptor`.
 *
 * The rows come from the two target repositories, whose branches start from the framework's
 * `buildDefaultMatch()` for `Cluster` and `CommunityOfExpertise`: the company scope is the
 * framework's, never a hand-written predicate here.
 */
@Injectable()
export class AccessRequestRepository extends AbstractRepository<
  AccessRequest,
  typeof AccessRequestDescriptor.relationships
> {
  protected readonly descriptor = AccessRequestDescriptor;

  constructor(
    neo4j: Neo4jService,
    securityService: SecurityService,
    clsService: ClsService,
    private readonly clusterTargets: AccessRequestClusterRepository,
    private readonly communityTargets: AccessRequestCommunityOfExpertiseRepository,
  ) {
    super(neo4j, securityService, clsService);
  }

  /**
   * No constraint or index to create: no `:AccessRequest` node exists. The base class would
   * otherwise create an `accessRequest_id` constraint and an `accessRequest_search_index`.
   */
  async onModuleInit(): Promise<void> {}

  async findPendingForManager(params: { cursor: JsonApiCursorInterface }): Promise<AccessRequest[]> {
    const nodeName = accessRequestMeta.nodeName;
    const query = this.neo4j.initQuery({
      serialiser: AccessRequestDescriptor.model,
      cursor: params.cursor,
    });

    // Each branch reads `company` (bound by initQuery when the CLS holds one); without it the
    // framework predicate's `$companyId IS NULL` side applies, as in every buildDefaultMatch().
    const importCompany =
      this.neo4j.bindsRequestContext !== false && this.clsService.get("companyId") ? `WITH company` : ``;

    // The projected row is shaped as a Neo4j node ({ labels, properties }) because
    // that is what EntityFactory.createGraphList maps through the descriptor. The top-level `id`
    // (the mapper ignores it) is the request id again, so the list order has an id tie-break.
    query.query += `
      CALL {
        ${importCompany}
        ${this.clusterTargets.pendingRequestsBranch()}
        UNION ALL
        ${importCompany}
        ${this.communityTargets.pendingRequestsBranch()}
      }
      WITH {
        id: target.id + ":" + requester.id,
        labels: ["${accessRequestMeta.labelName}"],
        properties: {
          id: target.id + ":" + requester.id,
          targetType: head(labels(target)),
          targetId: target.id,
          targetName: target.name,
          userId: requester.id,
          userName: requester.name,
          requestedAt: request.createdAt
        }
      } AS ${nodeName}
      ${buildListOrderByClause({
        nodeAlias: nodeName,
        defaultOrderBy: codeOrderBy(`${nodeName}.properties.requestedAt DESC`),
      })}
      {CURSOR}
      RETURN ${nodeName}
    `;

    return this.neo4j.readMany(query);
  }
}
