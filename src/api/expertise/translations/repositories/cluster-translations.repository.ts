import { AbstractRepository, Neo4jService, SecurityService } from "@carlonicora/nestjs-neo4jsonapi";
import { Injectable } from "@nestjs/common";
import { ClsService } from "nestjs-cls";
import { userCanInCompany } from "../../access/access.cypher";
import { Cluster, ClusterDescriptor } from "../../cluster/entities/cluster";

/**
 * A Cluster repository owned by `TranslationsModule`.
 *
 * The cluster module files belong to another task, so the translations routes
 * keep their own thin repository over the SAME `ClusterDescriptor`. It adds
 * nothing but the write-side `userCan` guard (C5); reads and the `patch` used
 * by `ClusterTranslationsService` are the inherited ones.
 */
@Injectable()
export class ClusterTranslationsRepository extends AbstractRepository<Cluster, typeof ClusterDescriptor.relationships> {
  protected readonly descriptor = ClusterDescriptor;

  constructor(neo4j: Neo4jService, securityService: SecurityService, clsService: ClsService) {
    super(neo4j, securityService, clsService);
  }

  /**
   * Write-side access check. Utility query returning a single boolean — the
   * established exception to the "never touch raw records" rule (no entity is
   * mapped here).
   */
  async userCan(params: { id: string; predicate: (n: string) => string }): Promise<boolean> {
    // Company-joined: an id of another company's node answers false, administrators included.
    return userCanInCompany({
      neo4j: this.neo4j,
      clsService: this.clsService,
      labelName: this.descriptor.model.labelName,
      id: params.id,
      predicate: params.predicate,
    });
  }
}
