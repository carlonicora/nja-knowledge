import { Injectable } from "@nestjs/common";
import { ClsService } from "nestjs-cls";
import { AbstractRepository, Neo4jService, SecurityService } from "@carlonicora/nestjs-neo4jsonapi";
import { DiscussionReply, DiscussionReplyDescriptor } from "../entities/discussion-reply";
import { AccessCypher, isAdministratorRoles } from "../../../expertise/access/access.cypher";

@Injectable()
export class DiscussionReplyRepository extends AbstractRepository<
  DiscussionReply,
  typeof DiscussionReplyDescriptor.relationships
> {
  protected readonly descriptor = DiscussionReplyDescriptor;

  constructor(neo4j: Neo4jService, securityService: SecurityService, clsService: ClsService) {
    super(neo4j, securityService, clsService);
  }

  /** A reply is readable exactly when its discussion is (spec §4.1). */
  protected buildUserHasAccess(): string {
    const { nodeName } = this.descriptor.model;
    if (isAdministratorRoles(this.clsService.get("roles"))) return `WITH ${nodeName}`;
    return `WITH ${nodeName}
      WHERE ${AccessCypher.replyReadable(nodeName)}
      WITH ${nodeName}`;
  }

  /**
   * Write-side predicate check. Booleans only — the established raw-record utility-query pattern.
   *
   * Company-joined through `initQuery()`: the id alone is not an anchor, so without the join another
   * company's node would answer (and the administrator bypass would pass it). Administrators still
   * bypass the predicate, never the company.
   */
  async userCan(params: { id: string; predicate: (n: string) => string }): Promise<boolean> {
    if (!this.clsService.get("companyId")) return false;
    const { nodeName, labelName } = this.descriptor.model;
    const isAdministrator = isAdministratorRoles(this.clsService.get("roles"));
    const query = this.neo4j.initQuery();
    query.queryParams = { ...query.queryParams, id: params.id };
    query.query += `
      MATCH (${nodeName}:${labelName} {id: $id})-[:BELONGS_TO]->(company)
      RETURN ${isAdministrator ? "true" : params.predicate(nodeName)} AS allowed
    `;
    const [allowed] = await this.neo4j.readScalars({
      query: query.query,
      queryParams: query.queryParams,
      map: (row) => row.allowed === true,
    });
    return allowed === true;
  }
}
