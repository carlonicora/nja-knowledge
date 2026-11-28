import { AbstractRepository, Neo4jService, SecurityService } from "@carlonicora/nestjs-neo4jsonapi";
import { Injectable } from "@nestjs/common";
import { ClsService } from "nestjs-cls";
import { AccessCypher } from "../../access/access.cypher";
import { Cluster, ClusterDescriptor } from "../../cluster/entities/cluster";
import {
  CommunityOfExpertise,
  CommunityOfExpertiseDescriptor,
} from "../../community-of-expertise/entities/community-of-expertise";

/**
 * The two things an access request can target, each read through its own descriptor so the
 * company scope is the framework's `buildDefaultMatch()` for that label.
 *
 * The cluster and community module files belong to other features, so these are thin
 * repositories over the SAME descriptors (the shape `TranslationsModule` uses). Each one yields
 * one `UNION ALL` branch of `AccessRequestRepository.findPendingForManager()`: the
 * `REQUESTED_ACCESS_TO` edges into the company's targets the current user manages, as
 * `target, requester, request` rows.
 */
@Injectable()
export class AccessRequestClusterRepository extends AbstractRepository<
  Cluster,
  typeof ClusterDescriptor.relationships
> {
  protected readonly descriptor = ClusterDescriptor;

  constructor(neo4j: Neo4jService, securityService: SecurityService, clsService: ClsService) {
    super(neo4j, securityService, clsService);
  }

  /** The managed clusters' pending requests, for use inside a `CALL {}` that imports `company`. */
  pendingRequestsBranch(): string {
    const { nodeName } = this.descriptor.model;
    return `
      ${this.buildDefaultMatch({ blockCompanyAndUser: true })}
      WHERE ${AccessCypher.clusterManaged(nodeName)}
      MATCH (requester:User)-[request:REQUESTED_ACCESS_TO]->(${nodeName})
      RETURN ${nodeName} AS target, requester, request
    `;
  }
}

/** Twin of {@link AccessRequestClusterRepository} for communities of expertise. */
@Injectable()
export class AccessRequestCommunityOfExpertiseRepository extends AbstractRepository<
  CommunityOfExpertise,
  typeof CommunityOfExpertiseDescriptor.relationships
> {
  protected readonly descriptor = CommunityOfExpertiseDescriptor;

  constructor(neo4j: Neo4jService, securityService: SecurityService, clsService: ClsService) {
    super(neo4j, securityService, clsService);
  }

  /** The managed communities' pending requests, for use inside a `CALL {}` that imports `company`. */
  pendingRequestsBranch(): string {
    const { nodeName } = this.descriptor.model;
    return `
      ${this.buildDefaultMatch({ blockCompanyAndUser: true })}
      WHERE ${AccessCypher.communityManaged(nodeName)}
      MATCH (requester:User)-[request:REQUESTED_ACCESS_TO]->(${nodeName})
      RETURN ${nodeName} AS target, requester, request
    `;
  }
}
