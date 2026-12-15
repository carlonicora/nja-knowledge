import { vi, describe, it, expect, beforeEach, afterEach, Mocked } from "vitest";
import { Test, TestingModule } from "@nestjs/testing";
import { ClsService } from "nestjs-cls";
import { BadRequestException, NotFoundException, ForbiddenException } from "@nestjs/common";
import { CommunityOfExpertiseService } from "./community-of-expertise.service";
import { CommunityOfExpertiseRepository } from "../repositories/community-of-expertise.repository";
import { CommunityOfExpertiseDescriptor, CommunityOfExpertise } from "../entities/community-of-expertise";
import {
  AbstractService,
  AuditService,
  JsonApiService,
  Company,
  S3ClientKeyService,
} from "@carlonicora/nestjs-neo4jsonapi";
import { RoleInCommunity } from "../../../../shared";
import { AccessCypher } from "../../access/access.cypher";

describe("CommunityOfExpertiseService", () => {
  let service: CommunityOfExpertiseService;
  let repository: Mocked<CommunityOfExpertiseRepository>;
  let jsonApiService: Mocked<JsonApiService>;
  let clsService: Mocked<ClsService>;
  let s3ClientKeys: Mocked<S3ClientKeyService>;

  const TEST_IDS = {
    communityOfExpertiseId: "communit-0001-4000-a000-0000000000001",
    companyId: "company0-0001-4000-a000-0000000000001",
    userId: "user0000-0001-4000-a000-0000000000001",
    clusterId: "cluster0-0001-4000-a000-0000000000001",
    parentId: "communit-0001-4000-a000-0000000000001",
    memberId: "user0000-0001-4000-a000-0000000000001",
    managerId: "user0000-0001-4000-a000-0000000000001",
    requesterId: "user0000-0001-4000-a000-0000000000001",
  };

  const MOCK_COMMUNITYOFEXPERTISE = {
    id: TEST_IDS.communityOfExpertiseId,
    type: "communities-of-expertise",
    name: "test-name",
    description: "test-description",
    image: "test-image",
    translation: "test-translation",
    createdAt: new Date("2024-01-01T00:00:00.000Z"),
    updatedAt: new Date("2024-01-01T00:00:00.000Z"),
  } as CommunityOfExpertise;

  const MOCK_JSONAPI_RESPONSE = {
    data: {
      type: "communities-of-expertise",
      id: TEST_IDS.communityOfExpertiseId,
      attributes: MOCK_COMMUNITYOFEXPERTISE,
    },
  };

  const MOCK_JSONAPI_LIST_RESPONSE = {
    data: [
      {
        type: "communities-of-expertise",
        id: TEST_IDS.communityOfExpertiseId,
        attributes: MOCK_COMMUNITYOFEXPERTISE,
      },
    ],
    meta: {
      total: 1,
    },
  };

  beforeEach(async () => {
    const mockRepository = {
      find: vi.fn(),
      findById: vi.fn(),
      create: vi.fn(),
      put: vi.fn(),
      patch: vi.fn(),
      delete: vi.fn(),
      findByRelated: vi.fn(),
      addToRelationship: vi.fn(),
      removeFromRelationship: vi.fn(),
      // Task 2 additions
      findDirectory: vi.fn(),
      userCan: vi.fn(),
      setUserEdge: vi.fn(),
      deleteUserEdge: vi.fn(),
      countManagers: vi.fn(),
      parentInChain: vi.fn(),
      userIsMemberOfCluster: vi.fn(),
      clusterManaged: vi.fn(),
    };

    const mockJsonApiService = {
      buildSingle: vi.fn(),
      buildList: vi.fn(),
    };

    const mockClsService = {
      get: vi.fn(),
      set: vi.fn(),
    };

    const mockAuditService = {
      logCreate: vi.fn(),
      logRead: vi.fn(),
      logUpdate: vi.fn(),
      logDelete: vi.fn(),
      findByEntity: vi.fn(),
      findByUser: vi.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CommunityOfExpertiseService,
        {
          provide: CommunityOfExpertiseRepository,
          useValue: mockRepository,
        },
        {
          provide: JsonApiService,
          useValue: mockJsonApiService,
        },
        {
          provide: ClsService,
          useValue: mockClsService,
        },
        {
          provide: AuditService,
          useValue: mockAuditService,
        },
        {
          provide: S3ClientKeyService,
          useValue: { assertClientKey: vi.fn().mockResolvedValue(undefined) },
        },
      ],
    }).compile();

    service = module.get<CommunityOfExpertiseService>(CommunityOfExpertiseService);
    repository = module.get<CommunityOfExpertiseRepository>(
      CommunityOfExpertiseRepository,
    ) as Mocked<CommunityOfExpertiseRepository>;
    jsonApiService = module.get<JsonApiService>(JsonApiService) as Mocked<JsonApiService>;
    clsService = module.get<ClsService>(ClsService) as Mocked<ClsService>;
    s3ClientKeys = module.get<S3ClientKeyService>(S3ClientKeyService) as Mocked<S3ClientKeyService>;

    // Default CLS context
    clsService.get.mockImplementation((key: string) => {
      if (key === "userId") return TEST_IDS.userId;
      if (key === "companyId") return TEST_IDS.companyId;
      return undefined;
    });

    // Task 2 defaults: the caller manages the community and every graph check passes.
    repository.userCan.mockResolvedValue(true);
    repository.parentInChain.mockResolvedValue(true);
    repository.userIsMemberOfCluster.mockResolvedValue(true);
    repository.clusterManaged.mockResolvedValue(true);
    repository.setUserEdge.mockResolvedValue(undefined);
    repository.deleteUserEdge.mockResolvedValue(undefined);
    repository.countManagers.mockResolvedValue(2);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe("find", () => {
    it("should return a list of communityOfExpertise entities", async () => {
      repository.find.mockResolvedValue([MOCK_COMMUNITYOFEXPERTISE]);
      jsonApiService.buildList.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      const result = await service.find({ query: {} });

      expect(repository.find).toHaveBeenCalled();
      expect(jsonApiService.buildList).toHaveBeenCalled();
      expect(result).toEqual(MOCK_JSONAPI_LIST_RESPONSE);
    });

    it("should pass search term to repository", async () => {
      repository.find.mockResolvedValue([]);
      jsonApiService.buildList.mockResolvedValue({ data: [], meta: { total: 0 } });

      await service.find({ query: {}, term: "search-term" });

      expect(repository.find).toHaveBeenCalledWith(expect.objectContaining({ term: "search-term" }));
    });

    it("should pass orderBy to repository", async () => {
      repository.find.mockResolvedValue([]);
      jsonApiService.buildList.mockResolvedValue({ data: [], meta: { total: 0 } });

      await service.find({ query: {}, orderBy: "createdAt" });

      expect(repository.find).toHaveBeenCalledWith(expect.objectContaining({ orderBy: "createdAt" }));
    });
  });

  describe("findById", () => {
    it("should return a single communityOfExpertise entity", async () => {
      repository.findById.mockResolvedValue(MOCK_COMMUNITYOFEXPERTISE);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.findById({ id: TEST_IDS.communityOfExpertiseId });

      expect(repository.findById).toHaveBeenCalledWith({ id: TEST_IDS.communityOfExpertiseId });
      expect(jsonApiService.buildSingle).toHaveBeenCalled();
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });

    it("should throw NotFoundException when entity not found", async () => {
      repository.findById.mockResolvedValue(null);
      jsonApiService.buildSingle.mockImplementation(() => {
        throw new NotFoundException();
      });

      await expect(service.findById({ id: "non-existent-id" })).rejects.toThrow(NotFoundException);
    });
  });

  describe("create", () => {
    it("should create a new communityOfExpertise entity", async () => {
      repository.create.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_COMMUNITYOFEXPERTISE);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.create({
        id: TEST_IDS.communityOfExpertiseId,
      });

      expect(repository.create).toHaveBeenCalledWith(expect.objectContaining({ id: TEST_IDS.communityOfExpertiseId }));
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("createFromDTO", () => {
    it("should create entity from JSON:API DTO", async () => {
      repository.create.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_COMMUNITYOFEXPERTISE);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.createFromDTO({
        data: {
          id: TEST_IDS.communityOfExpertiseId,
          type: "communities-of-expertise",
          attributes: {},
          // A community MUST sit in a cluster - see CommunityOfExpertiseService.createFromDTO
          relationships: { cluster: { data: { id: TEST_IDS.clusterId, type: "clusters" } } },
        },
      });

      expect(repository.create).toHaveBeenCalled();
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("put", () => {
    it("should update an existing communityOfExpertise entity", async () => {
      repository.put.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_COMMUNITYOFEXPERTISE);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.put({
        id: TEST_IDS.communityOfExpertiseId,
      });

      expect(repository.put).toHaveBeenCalledWith(expect.objectContaining({ id: TEST_IDS.communityOfExpertiseId }));
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("putFromDTO", () => {
    it("should update entity from JSON:API DTO", async () => {
      repository.put.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_COMMUNITYOFEXPERTISE);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.putFromDTO({
        data: {
          id: TEST_IDS.communityOfExpertiseId,
          type: "communities-of-expertise",
          attributes: {},
        },
      });

      expect(repository.put).toHaveBeenCalled();
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("patch", () => {
    it("should partially update an existing communityOfExpertise entity", async () => {
      repository.patch.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_COMMUNITYOFEXPERTISE);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.patch({
        id: TEST_IDS.communityOfExpertiseId,
      });

      expect(repository.patch).toHaveBeenCalledWith(expect.objectContaining({ id: TEST_IDS.communityOfExpertiseId }));
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("patchFromDTO", () => {
    it("should partially update entity from JSON:API DTO", async () => {
      repository.patch.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_COMMUNITYOFEXPERTISE);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.patchFromDTO({
        data: {
          id: TEST_IDS.communityOfExpertiseId,
          type: "communities-of-expertise",
          attributes: {},
        },
      });

      expect(repository.patch).toHaveBeenCalled();
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("delete", () => {
    it("should delete an existing communityOfExpertise entity", async () => {
      repository.findById.mockResolvedValue({
        ...MOCK_COMMUNITYOFEXPERTISE,
        company: { id: TEST_IDS.companyId } as Company,
      });
      repository.delete.mockResolvedValue(undefined);

      await service.delete({ id: TEST_IDS.communityOfExpertiseId });

      expect(repository.findById).toHaveBeenCalledWith({ id: TEST_IDS.communityOfExpertiseId });
      expect(repository.delete).toHaveBeenCalledWith({ id: TEST_IDS.communityOfExpertiseId });
    });

    it("should throw NotFoundException when entity does not exist", async () => {
      repository.findById.mockResolvedValue(null);

      await expect(service.delete({ id: "non-existent-id" })).rejects.toThrow(NotFoundException);
      expect(repository.delete).not.toHaveBeenCalled();
    });

    it("should throw ForbiddenException when user does not have access", async () => {
      repository.findById.mockResolvedValue({
        ...MOCK_COMMUNITYOFEXPERTISE,
        company: { id: "different-company-id" } as Company,
      });

      await expect(service.delete({ id: TEST_IDS.communityOfExpertiseId })).rejects.toThrow(ForbiddenException);
      expect(repository.delete).not.toHaveBeenCalled();
    });
  });

  describe("findByRelated - cluster", () => {
    it("should find communityOfExpertise entities by cluster ID", async () => {
      repository.findByRelated.mockResolvedValue([MOCK_COMMUNITYOFEXPERTISE]);
      jsonApiService.buildList.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      const result = await service.findByRelated({
        relationship: CommunityOfExpertiseDescriptor.relationshipKeys.cluster,
        id: TEST_IDS.clusterId,
        query: {},
      });

      expect(repository.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: CommunityOfExpertiseDescriptor.relationshipKeys.cluster,
          id: TEST_IDS.clusterId,
        }),
      );
      expect(result).toEqual(MOCK_JSONAPI_LIST_RESPONSE);
    });

    it("should return empty list when no communityOfExpertise entities found", async () => {
      repository.findByRelated.mockResolvedValue([]);
      jsonApiService.buildList.mockResolvedValue({ data: [], meta: { total: 0 } });

      const result = await service.findByRelated({
        relationship: CommunityOfExpertiseDescriptor.relationshipKeys.cluster,
        id: TEST_IDS.clusterId,
        query: {},
      });

      expect(result).toEqual({ data: [], meta: { total: 0 } });
    });
  });

  describe("findByRelated - parent", () => {
    it("should find communityOfExpertise entities by parent ID", async () => {
      repository.findByRelated.mockResolvedValue([MOCK_COMMUNITYOFEXPERTISE]);
      jsonApiService.buildList.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      const result = await service.findByRelated({
        relationship: CommunityOfExpertiseDescriptor.relationshipKeys.parent,
        id: TEST_IDS.parentId,
        query: {},
      });

      expect(repository.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: CommunityOfExpertiseDescriptor.relationshipKeys.parent,
          id: TEST_IDS.parentId,
        }),
      );
      expect(result).toEqual(MOCK_JSONAPI_LIST_RESPONSE);
    });

    it("should return empty list when no communityOfExpertise entities found", async () => {
      repository.findByRelated.mockResolvedValue([]);
      jsonApiService.buildList.mockResolvedValue({ data: [], meta: { total: 0 } });

      const result = await service.findByRelated({
        relationship: CommunityOfExpertiseDescriptor.relationshipKeys.parent,
        id: TEST_IDS.parentId,
        query: {},
      });

      expect(result).toEqual({ data: [], meta: { total: 0 } });
    });
  });

  describe("findByRelated - member", () => {
    it("should find communityOfExpertise entities by member ID", async () => {
      repository.findByRelated.mockResolvedValue([MOCK_COMMUNITYOFEXPERTISE]);
      jsonApiService.buildList.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      const result = await service.findByRelated({
        relationship: CommunityOfExpertiseDescriptor.relationshipKeys.member,
        id: TEST_IDS.memberId,
        query: {},
      });

      expect(repository.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: CommunityOfExpertiseDescriptor.relationshipKeys.member,
          id: TEST_IDS.memberId,
        }),
      );
      expect(result).toEqual(MOCK_JSONAPI_LIST_RESPONSE);
    });

    it("should return empty list when no communityOfExpertise entities found", async () => {
      repository.findByRelated.mockResolvedValue([]);
      jsonApiService.buildList.mockResolvedValue({ data: [], meta: { total: 0 } });

      const result = await service.findByRelated({
        relationship: CommunityOfExpertiseDescriptor.relationshipKeys.member,
        id: TEST_IDS.memberId,
        query: {},
      });

      expect(result).toEqual({ data: [], meta: { total: 0 } });
    });
  });

  describe("findByRelated - manager", () => {
    it("should find communityOfExpertise entities by manager ID", async () => {
      repository.findByRelated.mockResolvedValue([MOCK_COMMUNITYOFEXPERTISE]);
      jsonApiService.buildList.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      const result = await service.findByRelated({
        relationship: CommunityOfExpertiseDescriptor.relationshipKeys.manager,
        id: TEST_IDS.managerId,
        query: {},
      });

      expect(repository.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: CommunityOfExpertiseDescriptor.relationshipKeys.manager,
          id: TEST_IDS.managerId,
        }),
      );
      expect(result).toEqual(MOCK_JSONAPI_LIST_RESPONSE);
    });

    it("should return empty list when no communityOfExpertise entities found", async () => {
      repository.findByRelated.mockResolvedValue([]);
      jsonApiService.buildList.mockResolvedValue({ data: [], meta: { total: 0 } });

      const result = await service.findByRelated({
        relationship: CommunityOfExpertiseDescriptor.relationshipKeys.manager,
        id: TEST_IDS.managerId,
        query: {},
      });

      expect(result).toEqual({ data: [], meta: { total: 0 } });
    });
  });

  describe("findByRelated - requester", () => {
    it("should find communityOfExpertise entities by requester ID", async () => {
      repository.findByRelated.mockResolvedValue([MOCK_COMMUNITYOFEXPERTISE]);
      jsonApiService.buildList.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      const result = await service.findByRelated({
        relationship: CommunityOfExpertiseDescriptor.relationshipKeys.requester,
        id: TEST_IDS.requesterId,
        query: {},
      });

      expect(repository.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: CommunityOfExpertiseDescriptor.relationshipKeys.requester,
          id: TEST_IDS.requesterId,
        }),
      );
      expect(result).toEqual(MOCK_JSONAPI_LIST_RESPONSE);
    });

    it("should return empty list when no communityOfExpertise entities found", async () => {
      repository.findByRelated.mockResolvedValue([]);
      jsonApiService.buildList.mockResolvedValue({ data: [], meta: { total: 0 } });

      const result = await service.findByRelated({
        relationship: CommunityOfExpertiseDescriptor.relationshipKeys.requester,
        id: TEST_IDS.requesterId,
        query: {},
      });

      expect(result).toEqual({ data: [], meta: { total: 0 } });
    });
  });

  describe("addToRelationshipFromDTO - member", () => {
    it("should add member items to communityOfExpertise", async () => {
      repository.addToRelationship.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_COMMUNITYOFEXPERTISE);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.addToRelationshipFromDTO({
        id: TEST_IDS.communityOfExpertiseId,
        relationship: CommunityOfExpertiseDescriptor.relationshipKeys.member,
        data: [{ id: TEST_IDS.memberId, type: "user" }],
      });

      expect(repository.addToRelationship).toHaveBeenCalledWith(
        expect.objectContaining({
          id: TEST_IDS.communityOfExpertiseId,
          relationship: CommunityOfExpertiseDescriptor.relationshipKeys.member,
        }),
      );
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("addToRelationshipFromDTO - manager", () => {
    it("should add manager items to communityOfExpertise", async () => {
      repository.addToRelationship.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_COMMUNITYOFEXPERTISE);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.addToRelationshipFromDTO({
        id: TEST_IDS.communityOfExpertiseId,
        relationship: CommunityOfExpertiseDescriptor.relationshipKeys.manager,
        data: [{ id: TEST_IDS.managerId, type: "user" }],
      });

      expect(repository.addToRelationship).toHaveBeenCalledWith(
        expect.objectContaining({
          id: TEST_IDS.communityOfExpertiseId,
          relationship: CommunityOfExpertiseDescriptor.relationshipKeys.manager,
        }),
      );
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("addToRelationshipFromDTO - requester", () => {
    it("should add requester items to communityOfExpertise", async () => {
      repository.addToRelationship.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_COMMUNITYOFEXPERTISE);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.addToRelationshipFromDTO({
        id: TEST_IDS.communityOfExpertiseId,
        relationship: CommunityOfExpertiseDescriptor.relationshipKeys.requester,
        data: [{ id: TEST_IDS.requesterId, type: "user" }],
      });

      expect(repository.addToRelationship).toHaveBeenCalledWith(
        expect.objectContaining({
          id: TEST_IDS.communityOfExpertiseId,
          relationship: CommunityOfExpertiseDescriptor.relationshipKeys.requester,
        }),
      );
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("removeFromRelationshipFromDTO - member", () => {
    it("should remove member items from communityOfExpertise", async () => {
      repository.removeFromRelationship.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_COMMUNITYOFEXPERTISE);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.removeFromRelationshipFromDTO({
        id: TEST_IDS.communityOfExpertiseId,
        relationship: CommunityOfExpertiseDescriptor.relationshipKeys.member,
        data: [{ id: TEST_IDS.memberId, type: "user" }],
      });

      expect(repository.removeFromRelationship).toHaveBeenCalledWith(
        expect.objectContaining({
          id: TEST_IDS.communityOfExpertiseId,
          relationship: CommunityOfExpertiseDescriptor.relationshipKeys.member,
          itemIds: [TEST_IDS.memberId],
        }),
      );
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("removeFromRelationshipFromDTO - manager", () => {
    it("should remove manager items from communityOfExpertise", async () => {
      repository.removeFromRelationship.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_COMMUNITYOFEXPERTISE);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.removeFromRelationshipFromDTO({
        id: TEST_IDS.communityOfExpertiseId,
        relationship: CommunityOfExpertiseDescriptor.relationshipKeys.manager,
        data: [{ id: TEST_IDS.managerId, type: "user" }],
      });

      expect(repository.removeFromRelationship).toHaveBeenCalledWith(
        expect.objectContaining({
          id: TEST_IDS.communityOfExpertiseId,
          relationship: CommunityOfExpertiseDescriptor.relationshipKeys.manager,
          itemIds: [TEST_IDS.managerId],
        }),
      );
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("removeFromRelationshipFromDTO - requester", () => {
    it("should remove requester items from communityOfExpertise", async () => {
      repository.removeFromRelationship.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_COMMUNITYOFEXPERTISE);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.removeFromRelationshipFromDTO({
        id: TEST_IDS.communityOfExpertiseId,
        relationship: CommunityOfExpertiseDescriptor.relationshipKeys.requester,
        data: [{ id: TEST_IDS.requesterId, type: "user" }],
      });

      expect(repository.removeFromRelationship).toHaveBeenCalledWith(
        expect.objectContaining({
          id: TEST_IDS.communityOfExpertiseId,
          relationship: CommunityOfExpertiseDescriptor.relationshipKeys.requester,
          itemIds: [TEST_IDS.requesterId],
        }),
      );
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  // ---------------------------------------------------------------------------
  // Task 2 - invariants, access workflow and the manager guard
  // ---------------------------------------------------------------------------

  describe("findDirectory", () => {
    it("builds a JSON:API list from the unfiltered directory query", async () => {
      repository.findDirectory.mockResolvedValue([MOCK_COMMUNITYOFEXPERTISE] as any);
      jsonApiService.buildList.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE as any);

      const result = await service.findDirectory({ query: {} });

      expect(repository.findDirectory).toHaveBeenCalled();
      expect(result).toEqual(MOCK_JSONAPI_LIST_RESPONSE);
    });
  });

  describe("createFromDTO - invariants", () => {
    const dto = (relationships: any, attributes: any = {}) => ({
      data: {
        id: TEST_IDS.communityOfExpertiseId,
        type: "communities-of-expertise",
        attributes,
        relationships,
      },
    });

    it("rejects a community with no cluster", async () => {
      await expect(service.createFromDTO(dto({}))).rejects.toThrow(BadRequestException);
      expect(repository.create).not.toHaveBeenCalled();
    });

    // C5: a community is created BY a manager of the cluster it lands in — the
    // cluster is the only thing to guard on, since the community itself does not
    // exist yet.
    it("refuses a creator who does not manage the target cluster", async () => {
      repository.clusterManaged.mockResolvedValue(false);

      await expect(
        service.createFromDTO(dto({ cluster: { data: { id: TEST_IDS.clusterId, type: "clusters" } } })),
      ).rejects.toThrow(ForbiddenException);

      expect(repository.clusterManaged).toHaveBeenCalledWith({ clusterId: TEST_IDS.clusterId });
      expect(repository.create).not.toHaveBeenCalled();
    });

    it("rejects a parent that sits outside the cluster chain", async () => {
      repository.parentInChain.mockResolvedValue(false);

      await expect(
        service.createFromDTO(
          dto({
            cluster: { data: { id: TEST_IDS.clusterId, type: "clusters" } },
            parent: { data: { id: TEST_IDS.parentId, type: "communities-of-expertise" } },
          }),
        ),
      ).rejects.toThrow(BadRequestException);
      expect(repository.create).not.toHaveBeenCalled();
    });

    it("makes the creator a manager and a leader", async () => {
      repository.create.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_COMMUNITYOFEXPERTISE as any);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE as any);

      await service.createFromDTO(dto({ cluster: { data: { id: TEST_IDS.clusterId, type: "clusters" } } }));

      expect(repository.setUserEdge).toHaveBeenCalledWith({
        id: TEST_IDS.communityOfExpertiseId,
        userId: TEST_IDS.userId,
        edge: "MANAGES",
      });
      expect(repository.setUserEdge).toHaveBeenCalledWith({
        id: TEST_IDS.communityOfExpertiseId,
        userId: TEST_IDS.userId,
        edge: "HAS_EXPERTISE",
        role: RoleInCommunity.leader,
      });
    });

    // REGRESSION: the creator's MANAGES / HAS_EXPERTISE grants must be written
    // BEFORE the entity is read back. `AbstractService.create` ends with
    // `findById`, which applies `communityReadable` — and until the two edges
    // exist the creator cannot read its own new community, so a read-back placed
    // first answered 403 and left the community orphaned.
    it("grants the creator's edges before reading the community back", async () => {
      const order: string[] = [];
      repository.create.mockImplementation(async () => {
        order.push("create");
      });
      repository.setUserEdge.mockImplementation(async () => {
        order.push("setUserEdge");
      });
      repository.findById.mockImplementation(async () => {
        order.push("findById");
        return MOCK_COMMUNITYOFEXPERTISE as any;
      });
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE as any);

      await service.createFromDTO(dto({ cluster: { data: { id: TEST_IDS.clusterId, type: "clusters" } } }));

      expect(order).toEqual(["create", "setUserEdge", "setUserEdge", "findById"]);
    });
  });

  describe("putFromDTO - invariants", () => {
    it("refuses a non-manager", async () => {
      repository.userCan.mockResolvedValue(false);

      await expect(
        service.putFromDTO({
          data: { id: TEST_IDS.communityOfExpertiseId, type: "communities-of-expertise", attributes: {} },
        }),
      ).rejects.toThrow(ForbiddenException);
      expect(repository.put).not.toHaveBeenCalled();
    });

    it("falls back to the stored cluster when the body omits it", async () => {
      repository.put.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue({
        ...MOCK_COMMUNITYOFEXPERTISE,
        cluster: { id: TEST_IDS.clusterId },
      } as any);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE as any);

      await service.putFromDTO({
        data: {
          id: TEST_IDS.communityOfExpertiseId,
          type: "communities-of-expertise",
          attributes: {},
          relationships: { parent: { data: { id: TEST_IDS.parentId, type: "communities-of-expertise" } } },
        },
      });

      expect(repository.parentInChain).toHaveBeenCalledWith({
        clusterId: TEST_IDS.clusterId,
        parentId: TEST_IDS.parentId,
      });
    });

    it("rejects a parent outside the cluster chain", async () => {
      repository.parentInChain.mockResolvedValue(false);
      repository.findById.mockResolvedValue({
        ...MOCK_COMMUNITYOFEXPERTISE,
        cluster: { id: TEST_IDS.clusterId },
      } as any);

      await expect(
        service.putFromDTO({
          data: {
            id: TEST_IDS.communityOfExpertiseId,
            type: "communities-of-expertise",
            attributes: {},
            relationships: {
              cluster: { data: { id: TEST_IDS.clusterId, type: "clusters" } },
              parent: { data: { id: TEST_IDS.parentId, type: "communities-of-expertise" } },
            },
          },
        }),
      ).rejects.toThrow(BadRequestException);
      expect(repository.put).not.toHaveBeenCalled();
    });
  });

  describe("putFromDTO - moving to another cluster", () => {
    const moveDto = () => ({
      data: {
        id: TEST_IDS.communityOfExpertiseId,
        type: "communities-of-expertise",
        attributes: {},
        relationships: { cluster: { data: { id: "cluster0-0002-4000-a000-0000000000002", type: "clusters" } } },
      },
    });

    it("refuses a manager of the community who does not manage the destination cluster", async () => {
      repository.findById.mockResolvedValue({
        ...MOCK_COMMUNITYOFEXPERTISE,
        cluster: { id: TEST_IDS.clusterId },
      } as any);
      repository.clusterManaged.mockResolvedValue(false);

      await expect(service.putFromDTO(moveDto())).rejects.toThrow(ForbiddenException);

      expect(repository.clusterManaged).toHaveBeenCalledWith({ clusterId: "cluster0-0002-4000-a000-0000000000002" });
      expect(repository.put).not.toHaveBeenCalled();
    });

    it("does not re-check the cluster when it is unchanged", async () => {
      repository.findById.mockResolvedValue({
        ...MOCK_COMMUNITYOFEXPERTISE,
        cluster: { id: TEST_IDS.clusterId },
      } as any);
      repository.put.mockResolvedValue(undefined);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE as any);

      await service.putFromDTO({
        data: {
          id: TEST_IDS.communityOfExpertiseId,
          type: "communities-of-expertise",
          attributes: {},
          relationships: { cluster: { data: { id: TEST_IDS.clusterId, type: "clusters" } } },
        },
      });

      expect(repository.clusterManaged).not.toHaveBeenCalled();
      expect(repository.put).toHaveBeenCalled();
    });
  });

  describe("image key (S3 key access)", () => {
    const OWN_KEY = `companies/${TEST_IDS.companyId}/communities-of-expertise/${TEST_IDS.communityOfExpertiseId}/x.1.png`;
    const FOREIGN_KEY = `companies/other-company/exports/e1/export.zip`;

    it("checks the created image key against the communities-of-expertise folder", async () => {
      repository.findById.mockResolvedValue(MOCK_COMMUNITYOFEXPERTISE);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE as any);

      await service.createFromDTO({
        data: {
          id: TEST_IDS.communityOfExpertiseId,
          type: "communities-of-expertise",
          attributes: { image: OWN_KEY },
          relationships: { cluster: { data: { id: TEST_IDS.clusterId, type: "clusters" } } },
        },
      });

      expect(s3ClientKeys.assertClientKey).toHaveBeenCalledWith({ key: OWN_KEY, folder: "communities-of-expertise" });
    });

    it("refuses to create a community pointing at a key the caller may not reference", async () => {
      s3ClientKeys.assertClientKey.mockRejectedValue(new ForbiddenException());

      await expect(
        service.createFromDTO({
          data: {
            id: TEST_IDS.communityOfExpertiseId,
            type: "communities-of-expertise",
            attributes: { image: FOREIGN_KEY },
            relationships: { cluster: { data: { id: TEST_IDS.clusterId, type: "clusters" } } },
          },
        }),
      ).rejects.toThrow(ForbiddenException);

      expect(repository.create).not.toHaveBeenCalled();
      expect(repository.setUserEdge).not.toHaveBeenCalled();
    });

    it("refuses to store a foreign key on update", async () => {
      repository.findById.mockResolvedValue(MOCK_COMMUNITYOFEXPERTISE);
      s3ClientKeys.assertClientKey.mockRejectedValue(new ForbiddenException());

      await expect(
        service.putFromDTO({
          data: {
            id: TEST_IDS.communityOfExpertiseId,
            type: "communities-of-expertise",
            attributes: { image: FOREIGN_KEY },
          },
        }),
      ).rejects.toThrow(ForbiddenException);

      expect(s3ClientKeys.assertClientKey).toHaveBeenCalledWith({
        key: FOREIGN_KEY,
        folder: "communities-of-expertise",
      });
      expect(repository.put).not.toHaveBeenCalled();
    });
  });

  describe("delete - manager guard", () => {
    it("refuses a non-manager", async () => {
      repository.userCan.mockResolvedValue(false);

      await expect(service.delete({ id: TEST_IDS.communityOfExpertiseId })).rejects.toThrow(ForbiddenException);
      expect(repository.delete).not.toHaveBeenCalled();
    });
  });

  describe("requestAccess", () => {
    it("requires cluster membership first", async () => {
      repository.userIsMemberOfCluster.mockResolvedValue(false);

      await expect(service.requestAccess({ id: TEST_IDS.communityOfExpertiseId })).rejects.toThrow(BadRequestException);
      expect(repository.setUserEdge).not.toHaveBeenCalled();
    });

    it("writes the REQUESTED_ACCESS_TO edge for the current user", async () => {
      await service.requestAccess({ id: TEST_IDS.communityOfExpertiseId });

      expect(repository.setUserEdge).toHaveBeenCalledWith({
        id: TEST_IDS.communityOfExpertiseId,
        userId: TEST_IDS.userId,
        edge: "REQUESTED_ACCESS_TO",
      });
    });
  });

  describe("approveAccess", () => {
    it("adds the member then drops the request", async () => {
      await service.approveAccess({ id: TEST_IDS.communityOfExpertiseId, userId: TEST_IDS.memberId });

      expect(repository.setUserEdge).toHaveBeenCalledWith({
        id: TEST_IDS.communityOfExpertiseId,
        userId: TEST_IDS.memberId,
        edge: "HAS_EXPERTISE",
        role: RoleInCommunity.member,
      });
      expect(repository.deleteUserEdge).toHaveBeenCalledWith({
        id: TEST_IDS.communityOfExpertiseId,
        userId: TEST_IDS.memberId,
        edge: "REQUESTED_ACCESS_TO",
      });
    });

    it("refuses a non-manager", async () => {
      repository.userCan.mockResolvedValue(false);

      await expect(
        service.approveAccess({ id: TEST_IDS.communityOfExpertiseId, userId: TEST_IDS.memberId }),
      ).rejects.toThrow(ForbiddenException);
      expect(repository.setUserEdge).not.toHaveBeenCalled();
    });
  });

  describe("rejectAccess", () => {
    it("lets the requester withdraw their own request without a manager check", async () => {
      repository.userCan.mockResolvedValue(false);

      await service.rejectAccess({ id: TEST_IDS.communityOfExpertiseId, userId: TEST_IDS.userId });

      expect(repository.userCan).not.toHaveBeenCalled();
      expect(repository.deleteUserEdge).toHaveBeenCalledWith({
        id: TEST_IDS.communityOfExpertiseId,
        userId: TEST_IDS.userId,
        edge: "REQUESTED_ACCESS_TO",
      });
    });

    it("requires a manager to reject somebody else", async () => {
      repository.userCan.mockResolvedValue(false);

      await expect(
        service.rejectAccess({ id: TEST_IDS.communityOfExpertiseId, userId: "another-user-id" }),
      ).rejects.toThrow(ForbiddenException);
      expect(repository.deleteUserEdge).not.toHaveBeenCalled();
    });
  });

  describe("removeMember", () => {
    it("drops the HAS_EXPERTISE edge", async () => {
      await service.removeMember({ id: TEST_IDS.communityOfExpertiseId, userId: TEST_IDS.memberId });

      expect(repository.deleteUserEdge).toHaveBeenCalledWith({
        id: TEST_IDS.communityOfExpertiseId,
        userId: TEST_IDS.memberId,
        edge: "HAS_EXPERTISE",
      });
    });
  });

  describe("updateMemberRole", () => {
    it("rewrites the role on the HAS_EXPERTISE edge", async () => {
      await service.updateMemberRole({
        id: TEST_IDS.communityOfExpertiseId,
        userId: TEST_IDS.memberId,
        role: RoleInCommunity.expert,
      });

      expect(repository.setUserEdge).toHaveBeenCalledWith({
        id: TEST_IDS.communityOfExpertiseId,
        userId: TEST_IDS.memberId,
        role: RoleInCommunity.expert,
        edge: "HAS_EXPERTISE",
      });
    });

    it("refuses a non-manager", async () => {
      repository.userCan.mockResolvedValue(false);

      await expect(
        service.updateMemberRole({
          id: TEST_IDS.communityOfExpertiseId,
          userId: TEST_IDS.memberId,
          role: RoleInCommunity.expert,
        }),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe("addManager / removeManager", () => {
    it("adds a manager", async () => {
      await service.addManager({ id: TEST_IDS.communityOfExpertiseId, userId: TEST_IDS.managerId });

      expect(repository.setUserEdge).toHaveBeenCalledWith({
        id: TEST_IDS.communityOfExpertiseId,
        userId: TEST_IDS.managerId,
        edge: "MANAGES",
      });
    });

    it("keeps at least one manager", async () => {
      repository.countManagers.mockResolvedValue(1);

      await expect(
        service.removeManager({ id: TEST_IDS.communityOfExpertiseId, userId: TEST_IDS.managerId }),
      ).rejects.toThrow(BadRequestException);
      expect(repository.deleteUserEdge).not.toHaveBeenCalled();
    });

    it("removes a manager when others remain", async () => {
      await service.removeManager({ id: TEST_IDS.communityOfExpertiseId, userId: TEST_IDS.managerId });

      expect(repository.deleteUserEdge).toHaveBeenCalledWith({
        id: TEST_IDS.communityOfExpertiseId,
        userId: TEST_IDS.managerId,
        edge: "MANAGES",
      });
    });
  });

  describe("assertManaged", () => {
    it("always checks the communityManaged predicate", async () => {
      await service.addManager({ id: TEST_IDS.communityOfExpertiseId, userId: TEST_IDS.managerId });

      expect(repository.userCan).toHaveBeenCalledWith({
        id: TEST_IDS.communityOfExpertiseId,
        predicate: AccessCypher.communityManaged,
      });
    });
  });

  describe("patchFromDTO", () => {
    let patchSpy: ReturnType<typeof vi.spyOn>;

    beforeEach(() => {
      patchSpy = vi.spyOn(AbstractService.prototype, "patchFromDTO").mockResolvedValue(MOCK_JSONAPI_RESPONSE as any);
      repository.findById.mockResolvedValue(MOCK_COMMUNITYOFEXPERTISE);
    });

    afterEach(() => vi.restoreAllMocks());

    it("refuses a PATCH by a user the PUT check refuses", async () => {
      repository.userCan.mockResolvedValue(false);

      await expect(
        service.patchFromDTO({
          data: { id: TEST_IDS.communityOfExpertiseId, type: "communities-of-expertise", attributes: { name: "x" } },
        }),
      ).rejects.toThrow(ForbiddenException);
      expect(patchSpy).not.toHaveBeenCalled();
    });

    it("skips the image key check when image is absent", async () => {
      await service.patchFromDTO({
        data: { id: TEST_IDS.communityOfExpertiseId, type: "communities-of-expertise", attributes: { name: "x" } },
      });

      expect(s3ClientKeys.assertClientKey).not.toHaveBeenCalled();
      expect(patchSpy).toHaveBeenCalled();
    });
  });
});
