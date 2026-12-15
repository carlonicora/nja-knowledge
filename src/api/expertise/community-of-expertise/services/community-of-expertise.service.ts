import {
  AbstractService,
  AuditService,
  JsonApiDTOData,
  JsonApiPaginator,
  JsonApiService,
  JsonApiListDocument,
  JsonApiSingleDocument,
  S3ClientKeyService,
} from "@carlonicora/nestjs-neo4jsonapi";
import { BadRequestException, ForbiddenException, Injectable } from "@nestjs/common";
import { RoleInCommunity } from "../../../../shared";
import { KNOWLEDGE_S3_FOLDERS } from "../../../../shared/knowledge.s3.folders";
import { ClsService } from "nestjs-cls";
import { preserveTranslations } from "../../../common/translation.merge";
import { AccessCypher } from "../../access/access.cypher";
import { CommunityOfExpertise } from "../entities/community-of-expertise";
import { CommunityOfExpertiseDescriptor } from "../entities/community-of-expertise";
import { CommunityOfExpertiseRepository } from "../repositories/community-of-expertise.repository";

@Injectable()
export class CommunityOfExpertiseService extends AbstractService<
  CommunityOfExpertise,
  typeof CommunityOfExpertiseDescriptor.relationships
> {
  protected readonly descriptor = CommunityOfExpertiseDescriptor;

  constructor(
    jsonApiService: JsonApiService,
    private readonly communityOfExpertiseRepository: CommunityOfExpertiseRepository,
    clsService: ClsService,
    auditService: AuditService,
    private readonly s3ClientKeys: S3ClientKeyService,
  ) {
    super(
      jsonApiService,
      communityOfExpertiseRepository,
      clsService,
      CommunityOfExpertiseDescriptor.model,
      auditService,
    );
  }

  // Inherited methods:
  // - find, findById, create, put, patch, delete
  // - createFromDTO, putFromDTO
  // - findByRelated

  /** Every community of the company, unfiltered — the browse-and-request list. */
  async findDirectory(params: { query: any }): Promise<JsonApiListDocument> {
    const paginator = new JsonApiPaginator(params.query);
    const data = await this.communityOfExpertiseRepository.findDirectory({
      cursor: paginator.generateCursor(),
    });
    return this.jsonApiService.buildList(CommunityOfExpertiseDescriptor.model, data, paginator);
  }

  async createFromDTO(params: { data: JsonApiDTOData; included?: unknown[] }): Promise<JsonApiSingleDocument> {
    const clusterId = this.relationshipId(params.data, "cluster");
    if (!clusterId) throw new BadRequestException("A community must be inside a cluster");

    // C5: a community is created BY a manager of the cluster it lands in. The
    // cluster is the only anchor at this point — the community does not exist
    // yet, so `assertManaged` has nothing to read.
    if (!(await this.communityOfExpertiseRepository.clusterManaged({ clusterId }))) throw new ForbiddenException();

    const parentId = this.relationshipId(params.data, "parent");
    if (parentId && !(await this.communityOfExpertiseRepository.parentInChain({ clusterId, parentId })))
      throw new BadRequestException("The parent community must sit in the cluster chain");

    if (!params.data.attributes) params.data.attributes = {};

    // The client names the uploaded image: the serialiser signs it as a permanent link for every
    // reader, so a key outside the caller's own communities-of-expertise folder is refused before the row exists.
    await this.s3ClientKeys.assertClientKey({
      key: params.data.attributes.image,
      folder: KNOWLEDGE_S3_FOLDERS.communitiesOfExpertise,
    });

    const id = params.data.id;
    const userId = this.clsService.get("userId");

    // NOT `super.createFromDTO`. `AbstractService.create` ends with
    // `findById`, which applies `buildUserHasAccess` -> `communityReadable` — and
    // at that instant the creator holds NEITHER `HAS_EXPERTISE` NOR `MANAGES` on
    // the brand-new community, so the read-back is refused with 403 and the two
    // grants below never run: every community was created orphaned, with no
    // manager and no leader, behind an error. Create, grant, then read.
    await this.communityOfExpertiseRepository.create(this.mapDTOToParams(params.data));

    await this.communityOfExpertiseRepository.setUserEdge({ id, userId, edge: "MANAGES" });
    await this.communityOfExpertiseRepository.setUserEdge({
      id,
      userId,
      edge: "HAS_EXPERTISE",
      role: RoleInCommunity.leader,
    });

    if (this.auditService)
      await this.auditService.logCreate({
        entityType: CommunityOfExpertiseDescriptor.model.labelName,
        entityId: id,
      });

    return this.findById({ id });
  }

  async putFromDTO(params: { data: JsonApiDTOData; included?: unknown[] }): Promise<JsonApiSingleDocument> {
    const id = params.data.id;
    await this.assertManaged({ id });

    const current = await this.communityOfExpertiseRepository.findById({ id });

    // Moving a community into another cluster hands it to that cluster's managers, so
    // the caller must manage the destination cluster, exactly as on create.
    const newClusterId = this.relationshipId(params.data, "cluster");
    if (
      newClusterId &&
      newClusterId !== current?.cluster?.id &&
      !(await this.communityOfExpertiseRepository.clusterManaged({ clusterId: newClusterId }))
    )
      throw new ForbiddenException();

    const parentId = this.relationshipId(params.data, "parent");
    if (parentId) {
      const clusterId = newClusterId ?? current?.cluster?.id;
      if (!clusterId) throw new BadRequestException("A community must be inside a cluster");
      if (!(await this.communityOfExpertiseRepository.parentInChain({ clusterId, parentId })))
        throw new BadRequestException("The parent community must sit in the cluster chain");
    }

    // The client names the uploaded image: the serialiser signs it as a permanent link for every
    // reader, so a key outside the caller's own communities-of-expertise folder is refused before it is stored.
    await this.s3ClientKeys.assertClientKey({
      key: params.data.attributes?.image,
      folder: KNOWLEDGE_S3_FOLDERS.communitiesOfExpertise,
    });

    params.data.attributes = preserveTranslations(params.data.attributes, current);
    return super.putFromDTO(params);
  }

  /** PATCH mirrors PUT; the cluster, parent and image checks act only when the body carries those keys. */
  async patchFromDTO(params: { data: JsonApiDTOData }): Promise<JsonApiSingleDocument> {
    const id = params.data.id;
    await this.assertManaged({ id });

    const current = await this.communityOfExpertiseRepository.findById({ id });

    const newClusterId = this.relationshipId(params.data, "cluster");
    if (
      newClusterId &&
      newClusterId !== current?.cluster?.id &&
      !(await this.communityOfExpertiseRepository.clusterManaged({ clusterId: newClusterId }))
    )
      throw new ForbiddenException();

    const parentId = this.relationshipId(params.data, "parent");
    if (parentId) {
      const clusterId = newClusterId ?? current?.cluster?.id;
      if (!clusterId) throw new BadRequestException("A community must be inside a cluster");
      if (!(await this.communityOfExpertiseRepository.parentInChain({ clusterId, parentId })))
        throw new BadRequestException("The parent community must sit in the cluster chain");
    }

    if (params.data.attributes && "image" in params.data.attributes)
      await this.s3ClientKeys.assertClientKey({
        key: params.data.attributes.image,
        folder: KNOWLEDGE_S3_FOLDERS.communitiesOfExpertise,
      });

    params.data.attributes = preserveTranslations(params.data.attributes, current);
    return super.patchFromDTO(params);
  }

  async delete(params: { id: string }): Promise<void> {
    await this.assertManaged(params);
    return super.delete(params);
  }

  async requestAccess(params: { id: string }): Promise<void> {
    const userId = this.clsService.get("userId");
    if (!(await this.communityOfExpertiseRepository.userIsMemberOfCluster({ id: params.id, userId })))
      throw new BadRequestException("Join the cluster before requesting access to its communities");
    await this.communityOfExpertiseRepository.setUserEdge({ ...params, userId, edge: "REQUESTED_ACCESS_TO" });
  }

  async approveAccess(params: { id: string; userId: string }): Promise<void> {
    await this.assertManaged(params);
    await this.communityOfExpertiseRepository.setUserEdge({
      ...params,
      edge: "HAS_EXPERTISE",
      role: RoleInCommunity.member,
    });
    await this.communityOfExpertiseRepository.deleteUserEdge({ ...params, edge: "REQUESTED_ACCESS_TO" });
  }

  /** A requester can always withdraw their own request; anyone else must manage the community. */
  async rejectAccess(params: { id: string; userId: string }): Promise<void> {
    if (this.clsService.get("userId") !== params.userId) await this.assertManaged(params);
    await this.communityOfExpertiseRepository.deleteUserEdge({ ...params, edge: "REQUESTED_ACCESS_TO" });
  }

  async removeMember(params: { id: string; userId: string }): Promise<void> {
    await this.assertManaged(params);
    await this.communityOfExpertiseRepository.deleteUserEdge({ ...params, edge: "HAS_EXPERTISE" });
  }

  async updateMemberRole(params: { id: string; userId: string; role: string }): Promise<void> {
    await this.assertManaged(params);
    await this.communityOfExpertiseRepository.setUserEdge({ ...params, edge: "HAS_EXPERTISE" });
  }

  async addManager(params: { id: string; userId: string }): Promise<void> {
    await this.assertManaged(params);
    await this.communityOfExpertiseRepository.setUserEdge({ ...params, edge: "MANAGES" });
  }

  async removeManager(params: { id: string; userId: string }): Promise<void> {
    await this.assertManaged(params);
    if ((await this.communityOfExpertiseRepository.countManagers({ id: params.id })) <= 1)
      throw new BadRequestException("A community keeps at least one manager");
    await this.communityOfExpertiseRepository.deleteUserEdge({ ...params, edge: "MANAGES" });
  }

  private async assertManaged(params: { id: string }): Promise<void> {
    if (
      !(await this.communityOfExpertiseRepository.userCan({
        id: params.id,
        predicate: AccessCypher.communityManaged,
      }))
    )
      throw new ForbiddenException();
  }

  /** JSON:API relationship data is a single object or an array — read the id from either. */
  private relationshipId(data: JsonApiDTOData, key: string): string | undefined {
    const relationship = data.relationships?.[key]?.data;
    if (!relationship) return undefined;
    return Array.isArray(relationship) ? relationship[0]?.id : relationship.id;
  }
}
