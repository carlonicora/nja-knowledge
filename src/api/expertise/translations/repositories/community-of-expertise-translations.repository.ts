import { AbstractRepository, Neo4jService, SecurityService } from "@carlonicora/nestjs-neo4jsonapi";
import { Injectable } from "@nestjs/common";
import { ClsService } from "nestjs-cls";
import { userCanInCompany } from "../../access/access.cypher";
import {
  CommunityOfExpertise,
  CommunityOfExpertiseDescriptor,
} from "../../community-of-expertise/entities/community-of-expertise";

/**
 * A CommunityOfExpertise repository owned by `TranslationsModule` — twin of
 * `ClusterTranslationsRepository`. See that file for why it exists.
 */
@Injectable()
export class CommunityOfExpertiseTranslationsRepository extends AbstractRepository<
  CommunityOfExpertise,
  typeof CommunityOfExpertiseDescriptor.relationships
> {
  protected readonly descriptor = CommunityOfExpertiseDescriptor;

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
