import {
  AbstractService,
  AuditService,
  JsonApiDTOData,
  JsonApiPaginator,
  JsonApiService,
  JsonApiListDocument,
  JsonApiSingleDocument,
} from "@carlonicora/nestjs-neo4jsonapi";
import { BadRequestException, ForbiddenException, Injectable } from "@nestjs/common";
import { ClsService } from "nestjs-cls";
import { preserveTranslations } from "../../../common/translation.merge";
import { AccessCypher } from "../../access/access.cypher";
import { Cluster, ClusterDescriptor } from "../entities/cluster";
import { ClusterRepository } from "../repositories/cluster.repository";

@Injectable()
export class ClusterService extends AbstractService<Cluster, typeof ClusterDescriptor.relationships> {
  protected readonly descriptor = ClusterDescriptor;

  constructor(
    jsonApiService: JsonApiService,
    private readonly clusterRepository: ClusterRepository,
    clsService: ClsService,
    auditService: AuditService,
  ) {
    super(jsonApiService, clusterRepository, clsService, ClusterDescriptor.model, auditService);
  }

  // Inherited methods:
  // - find, findById, create, put, patch, delete
  // - createFromDTO, putFromDTO
  // - findByRelated

  /** Every company always has a Global cluster; the list endpoint is where it is guaranteed. */
  async find(params: { query: any; term?: string; fetchAll?: boolean; sort?: string }): Promise<JsonApiListDocument> {
    await this.clusterRepository.ensureGlobal();
    return super.find(params);
  }

  /**
   * The discovery list: every cluster of the company, readable or not, so a user
   * can find a cluster and request access to it.
   */
  async findDirectory(params: { query: any }): Promise<JsonApiListDocument> {
    await this.clusterRepository.ensureGlobal();

    const paginator = new JsonApiPaginator(params.query);
    const data = await this.clusterRepository.findDirectory({ cursor: paginator.generateCursor() });

    return this.jsonApiService.buildList(ClusterDescriptor.model, data, paginator);
  }

  /**
   * A cluster is always created inside a parent the caller manages, and the
   * creator becomes its manager so the new subtree is never orphaned.
   */
  async createFromDTO(params: { data: JsonApiDTOData; included?: unknown[] }): Promise<JsonApiSingleDocument> {
    const parentId = this.relationshipId(params.data, "parent");
    if (!parentId) throw new BadRequestException("A cluster must be inside a parent cluster");

    await this.assertManaged({ id: parentId });

    await super.createFromDTO(params);

    const userId = this.clsService.get("userId");
    if (userId) await this.clusterRepository.setUserEdge({ id: params.data.id, userId, edge: "MANAGES" });

    return this.findById({ id: params.data.id });
  }

  async putFromDTO(params: { data: JsonApiDTOData; included?: unknown[] }): Promise<JsonApiSingleDocument> {
    const id = params.data.id;
    await this.assertManaged({ id });

    const parentId = this.relationshipId(params.data, "parent");

    if (parentId && (await this.clusterRepository.isGlobal({ id })))
      throw new BadRequestException("The Global cluster cannot be moved");

    if (parentId && (await this.clusterRepository.wouldCycle({ id, parentId })))
      throw new BadRequestException("A cluster cannot be inside itself or one of its descendants");

    const current = await this.clusterRepository.findById({ id });

    // Moving a cluster under a new parent hands it to that parent's managers, so the
    // caller must manage the new parent too, exactly as on create.
    if (parentId && parentId !== current?.parent?.id) await this.assertManaged({ id: parentId });

    params.data.attributes = preserveTranslations(params.data.attributes, current);
    return super.putFromDTO(params);
  }

  /** PATCH mirrors PUT; the move checks act only when the body carries `parent`. */
  async patchFromDTO(params: { data: JsonApiDTOData }): Promise<JsonApiSingleDocument> {
    const id = params.data.id;
    await this.assertManaged({ id });

    const parentId = this.relationshipId(params.data, "parent");

    if (parentId && (await this.clusterRepository.isGlobal({ id })))
      throw new BadRequestException("The Global cluster cannot be moved");

    if (parentId && (await this.clusterRepository.wouldCycle({ id, parentId })))
      throw new BadRequestException("A cluster cannot be inside itself or one of its descendants");

    const current = await this.clusterRepository.findById({ id });

    if (parentId && parentId !== current?.parent?.id) await this.assertManaged({ id: parentId });

    params.data.attributes = preserveTranslations(params.data.attributes, current);
    return super.patchFromDTO(params);
  }

  async delete(params: { id: string }): Promise<void> {
    if (await this.clusterRepository.isGlobal(params))
      throw new BadRequestException("The Global cluster cannot be deleted");

    await this.assertManaged(params);

    return super.delete(params);
  }

  /** The current user asks to join the cluster. */
  async requestAccess(params: { id: string }): Promise<void> {
    await this.clusterRepository.setUserEdge({
      id: params.id,
      userId: this.clsService.get("userId"),
      edge: "REQUESTED_ACCESS_TO",
    });
  }

  /** A manager turns a pending request into membership. */
  async approveAccess(params: { id: string; userId: string }): Promise<void> {
    await this.assertManaged(params);
    await this.clusterRepository.setUserEdge({ ...params, edge: "PART_OF" });
    await this.clusterRepository.deleteUserEdge({ ...params, edge: "REQUESTED_ACCESS_TO" });
  }

  /** A manager rejects a pending request — or the requester withdraws their own. */
  async rejectAccess(params: { id: string; userId: string }): Promise<void> {
    const self = this.clsService.get("userId") === params.userId;
    if (!self) await this.assertManaged(params);

    await this.clusterRepository.deleteUserEdge({ ...params, edge: "REQUESTED_ACCESS_TO" });
  }

  async removeMember(params: { id: string; userId: string }): Promise<void> {
    await this.assertManaged(params);
    await this.clusterRepository.deleteUserEdge({ ...params, edge: "PART_OF" });
  }

  async addManager(params: { id: string; userId: string }): Promise<void> {
    await this.assertManaged(params);
    await this.clusterRepository.setUserEdge({ ...params, edge: "MANAGES" });
  }

  async removeManager(params: { id: string; userId: string }): Promise<void> {
    await this.assertManaged(params);
    await this.clusterRepository.deleteUserEdge({ ...params, edge: "MANAGES" });
  }

  /** Every write on a cluster requires management of it or of one of its ancestors. */
  private async assertManaged(params: { id: string }): Promise<void> {
    if (!(await this.clusterRepository.userCan({ id: params.id, predicate: AccessCypher.clusterManaged })))
      throw new ForbiddenException();
  }

  /** First resource identifier of a JSON:API relationship, whatever its cardinality. */
  private relationshipId(data: JsonApiDTOData, key: string): string | undefined {
    const relationship = data.relationships?.[key]?.data;
    if (!relationship) return undefined;
    return Array.isArray(relationship) ? relationship[0]?.id : relationship.id;
  }
}
