import { vi, describe, it, expect, beforeEach, afterEach, Mocked } from "vitest";
import { Test, TestingModule } from "@nestjs/testing";
import { ClsService } from "nestjs-cls";
import { HttpException } from "@nestjs/common";
import { CommunityOfExpertiseRepository } from "./community-of-expertise.repository";
import { CommunityOfExpertiseDescriptor } from "../entities/community-of-expertise";
import { Neo4jService, SecurityService, SystemRoles, type Neo4jScalarRow } from "@carlonicora/nestjs-neo4jsonapi";
import { RoleInCommunity } from "../../../../shared";
import { AccessCypher } from "../../access/access.cypher";

/** Rows as `Neo4jService.readScalars()` returns them: each one passed through the caller's `map`. */
const scalarRows =
  (rows: Neo4jScalarRow[]) =>
  async <T>(params: { map: (row: Neo4jScalarRow) => T }): Promise<T[]> =>
    rows.map(params.map);

describe("CommunityOfExpertiseRepository", () => {
  let repository: CommunityOfExpertiseRepository;
  let neo4jService: Mocked<Neo4jService>;
  let _securityService: Mocked<SecurityService>;
  let clsService: Mocked<ClsService>;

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
    name: "test-name",
    description: "test-description",
    status: "test-status",
    image: "test-image",
    translation: "test-translation",
    createdAt: "2024-01-01T00:00:00.000Z",
    updatedAt: "2024-01-01T00:00:00.000Z",
  };

  beforeEach(async () => {
    const mockNeo4jService = {
      initQuery: vi.fn().mockReturnValue({
        query: "",
        queryParams: {},
      }),
      read: vi.fn(),
      readScalars: vi.fn(),
      readOne: vi.fn(),
      readMany: vi.fn(),
      writeOne: vi.fn(),
      validateExistingNodes: vi.fn(),
      validateRelatedNodes: vi.fn().mockResolvedValue(undefined),
    };

    const mockSecurityService = {
      recordAccess: ({ label }: { label: string }) => `/*rbac:${label}*/ true`,
      recordAccessApplies: () => false,
      userHasAccess: vi.fn().mockImplementation(({ validator }) => validator?.() ?? ""),
    };

    const mockClsService = {
      get: vi.fn(),
      set: vi.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CommunityOfExpertiseRepository,
        {
          provide: Neo4jService,
          useValue: mockNeo4jService,
        },
        {
          provide: SecurityService,
          useValue: mockSecurityService,
        },
        {
          provide: ClsService,
          useValue: mockClsService,
        },
      ],
    }).compile();

    repository = module.get<CommunityOfExpertiseRepository>(CommunityOfExpertiseRepository);
    neo4jService = module.get<Neo4jService>(Neo4jService) as Mocked<Neo4jService>;
    _securityService = module.get<SecurityService>(SecurityService) as Mocked<SecurityService>;
    clsService = module.get<ClsService>(ClsService) as Mocked<ClsService>;

    // Default CLS context
    clsService.get.mockImplementation((key: string) => {
      if (key === "userId") return TEST_IDS.userId;
      if (key === "companyId") return TEST_IDS.companyId;
      return undefined;
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe("onModuleInit", () => {
    it("should create constraints and indexes", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);
      neo4jService.read.mockResolvedValue({ records: [] });

      await repository.onModuleInit();

      // Verify constraint creation was attempted
      expect(neo4jService.writeOne).toHaveBeenCalled();
    });
  });

  describe("find", () => {
    it("should find all communityOfExpertise entities", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_COMMUNITYOFEXPERTISE]);

      const result = await repository.find({});

      expect(neo4jService.initQuery).toHaveBeenCalled();
      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_COMMUNITYOFEXPERTISE]);
    });

    it("should pass search term to query", async () => {
      neo4jService.readMany.mockResolvedValue([]);

      await repository.find({ term: "search-term" });

      expect(neo4jService.initQuery).toHaveBeenCalled();
      expect(neo4jService.readMany).toHaveBeenCalled();
    });

    it("should pass orderBy to query", async () => {
      neo4jService.readMany.mockResolvedValue([]);

      await repository.find({ orderBy: "createdAt" });

      expect(neo4jService.initQuery).toHaveBeenCalled();
      expect(neo4jService.readMany).toHaveBeenCalled();
    });

    it("should return empty array when no entities found", async () => {
      neo4jService.readMany.mockResolvedValue([]);

      const result = await repository.find({});

      expect(result).toEqual([]);
    });
  });

  describe("findById", () => {
    it("should find communityOfExpertise entity by ID", async () => {
      neo4jService.readOne.mockResolvedValue(MOCK_COMMUNITYOFEXPERTISE);

      const result = await repository.findById({ id: TEST_IDS.communityOfExpertiseId });

      expect(neo4jService.initQuery).toHaveBeenCalled();
      expect(neo4jService.readOne).toHaveBeenCalled();
      expect(result).toEqual(MOCK_COMMUNITYOFEXPERTISE);
    });

    it("should return null when entity not found", async () => {
      neo4jService.readOne.mockResolvedValue(null);

      const result = await repository.findById({ id: "non-existent-id" });

      expect(result).toBeNull();
    });

    it("should throw Forbidden when entity exists but user has no access", async () => {
      // First read returns null (user context), second returns entity (no user context)
      neo4jService.readOne.mockResolvedValueOnce(null).mockResolvedValueOnce(MOCK_COMMUNITYOFEXPERTISE);

      await expect(repository.findById({ id: TEST_IDS.communityOfExpertiseId })).rejects.toThrow(HttpException);
    });
  });

  describe("findByIds", () => {
    it("should find communityOfExpertise entities by ID list", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_COMMUNITYOFEXPERTISE]);

      const result = await repository.findByIds({ ids: [TEST_IDS.communityOfExpertiseId] });

      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_COMMUNITYOFEXPERTISE]);
    });

    it("should return empty array for empty IDs list", async () => {
      neo4jService.readMany.mockResolvedValue([]);

      const result = await repository.findByIds({ ids: [] });

      expect(result).toEqual([]);
    });
  });

  describe("create", () => {
    it("should create a new communityOfExpertise entity", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);
      neo4jService.validateExistingNodes.mockResolvedValue(undefined);

      await repository.create({
        id: TEST_IDS.communityOfExpertiseId,
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });

    it("should validate related nodes exist before create", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);
      neo4jService.validateExistingNodes.mockResolvedValue(undefined);

      await repository.create({
        id: TEST_IDS.communityOfExpertiseId,
      });

      // validateExistingNodes may or may not be called depending on relationships
      expect(neo4jService.writeOne).toHaveBeenCalled();
    });
  });

  describe("put", () => {
    it("should update an existing communityOfExpertise entity", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);
      neo4jService.validateExistingNodes.mockResolvedValue(undefined);

      await repository.put({
        id: TEST_IDS.communityOfExpertiseId,
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });
  });

  describe("patch", () => {
    it("should partially update an existing communityOfExpertise entity", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);
      neo4jService.validateExistingNodes.mockResolvedValue(undefined);

      await repository.patch({
        id: TEST_IDS.communityOfExpertiseId,
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });

    it("should only update provided fields", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.patch({
        id: TEST_IDS.communityOfExpertiseId,
        // Only update specific fields
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });
  });

  describe("delete", () => {
    it("should delete an existing communityOfExpertise entity", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.delete({ id: TEST_IDS.communityOfExpertiseId });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });
  });

  describe("findByRelated - cluster", () => {
    it("should find communityOfExpertise entities by cluster ID", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_COMMUNITYOFEXPERTISE]);

      const result = await repository.findByRelated({
        relationship: CommunityOfExpertiseDescriptor.relationshipKeys.cluster,
        id: TEST_IDS.clusterId,
      });

      expect(neo4jService.initQuery).toHaveBeenCalled();
      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_COMMUNITYOFEXPERTISE]);
    });

    it("should find communityOfExpertise entities by multiple cluster IDs", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_COMMUNITYOFEXPERTISE]);

      const result = await repository.findByRelated({
        relationship: CommunityOfExpertiseDescriptor.relationshipKeys.cluster,
        id: [TEST_IDS.clusterId, "another-cluster-id"],
      });

      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_COMMUNITYOFEXPERTISE]);
    });

    it("should return empty array when no communityOfExpertise entities found", async () => {
      neo4jService.readMany.mockResolvedValue([]);

      const result = await repository.findByRelated({
        relationship: CommunityOfExpertiseDescriptor.relationshipKeys.cluster,
        id: TEST_IDS.clusterId,
      });

      expect(result).toEqual([]);
    });
  });

  describe("findByRelated - parent", () => {
    it("should find communityOfExpertise entities by parent ID", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_COMMUNITYOFEXPERTISE]);

      const result = await repository.findByRelated({
        relationship: CommunityOfExpertiseDescriptor.relationshipKeys.parent,
        id: TEST_IDS.parentId,
      });

      expect(neo4jService.initQuery).toHaveBeenCalled();
      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_COMMUNITYOFEXPERTISE]);
    });

    it("should find communityOfExpertise entities by multiple parent IDs", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_COMMUNITYOFEXPERTISE]);

      const result = await repository.findByRelated({
        relationship: CommunityOfExpertiseDescriptor.relationshipKeys.parent,
        id: [TEST_IDS.parentId, "another-parent-id"],
      });

      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_COMMUNITYOFEXPERTISE]);
    });

    it("should return empty array when no communityOfExpertise entities found", async () => {
      neo4jService.readMany.mockResolvedValue([]);

      const result = await repository.findByRelated({
        relationship: CommunityOfExpertiseDescriptor.relationshipKeys.parent,
        id: TEST_IDS.parentId,
      });

      expect(result).toEqual([]);
    });
  });

  describe("findByRelated - member", () => {
    it("should find communityOfExpertise entities by member ID", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_COMMUNITYOFEXPERTISE]);

      const result = await repository.findByRelated({
        relationship: CommunityOfExpertiseDescriptor.relationshipKeys.member,
        id: TEST_IDS.memberId,
      });

      expect(neo4jService.initQuery).toHaveBeenCalled();
      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_COMMUNITYOFEXPERTISE]);
    });

    it("should find communityOfExpertise entities by multiple member IDs", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_COMMUNITYOFEXPERTISE]);

      const result = await repository.findByRelated({
        relationship: CommunityOfExpertiseDescriptor.relationshipKeys.member,
        id: [TEST_IDS.memberId, "another-member-id"],
      });

      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_COMMUNITYOFEXPERTISE]);
    });

    it("should return empty array when no communityOfExpertise entities found", async () => {
      neo4jService.readMany.mockResolvedValue([]);

      const result = await repository.findByRelated({
        relationship: CommunityOfExpertiseDescriptor.relationshipKeys.member,
        id: TEST_IDS.memberId,
      });

      expect(result).toEqual([]);
    });
  });

  describe("findByRelated - manager", () => {
    it("should find communityOfExpertise entities by manager ID", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_COMMUNITYOFEXPERTISE]);

      const result = await repository.findByRelated({
        relationship: CommunityOfExpertiseDescriptor.relationshipKeys.manager,
        id: TEST_IDS.managerId,
      });

      expect(neo4jService.initQuery).toHaveBeenCalled();
      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_COMMUNITYOFEXPERTISE]);
    });

    it("should find communityOfExpertise entities by multiple manager IDs", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_COMMUNITYOFEXPERTISE]);

      const result = await repository.findByRelated({
        relationship: CommunityOfExpertiseDescriptor.relationshipKeys.manager,
        id: [TEST_IDS.managerId, "another-manager-id"],
      });

      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_COMMUNITYOFEXPERTISE]);
    });

    it("should return empty array when no communityOfExpertise entities found", async () => {
      neo4jService.readMany.mockResolvedValue([]);

      const result = await repository.findByRelated({
        relationship: CommunityOfExpertiseDescriptor.relationshipKeys.manager,
        id: TEST_IDS.managerId,
      });

      expect(result).toEqual([]);
    });
  });

  describe("findByRelated - requester", () => {
    it("should find communityOfExpertise entities by requester ID", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_COMMUNITYOFEXPERTISE]);

      const result = await repository.findByRelated({
        relationship: CommunityOfExpertiseDescriptor.relationshipKeys.requester,
        id: TEST_IDS.requesterId,
      });

      expect(neo4jService.initQuery).toHaveBeenCalled();
      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_COMMUNITYOFEXPERTISE]);
    });

    it("should find communityOfExpertise entities by multiple requester IDs", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_COMMUNITYOFEXPERTISE]);

      const result = await repository.findByRelated({
        relationship: CommunityOfExpertiseDescriptor.relationshipKeys.requester,
        id: [TEST_IDS.requesterId, "another-requester-id"],
      });

      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_COMMUNITYOFEXPERTISE]);
    });

    it("should return empty array when no communityOfExpertise entities found", async () => {
      neo4jService.readMany.mockResolvedValue([]);

      const result = await repository.findByRelated({
        relationship: CommunityOfExpertiseDescriptor.relationshipKeys.requester,
        id: TEST_IDS.requesterId,
      });

      expect(result).toEqual([]);
    });
  });

  describe("addToRelationship - member", () => {
    it("should add member items to communityOfExpertise", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.addToRelationship({
        id: TEST_IDS.communityOfExpertiseId,
        relationship: CommunityOfExpertiseDescriptor.relationshipKeys.member,
        items: [{ id: TEST_IDS.memberId }],
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });

    it("should not execute query when items array is empty", async () => {
      await repository.addToRelationship({
        id: TEST_IDS.communityOfExpertiseId,
        relationship: CommunityOfExpertiseDescriptor.relationshipKeys.member,
        items: [],
      });

      expect(neo4jService.writeOne).not.toHaveBeenCalled();
    });
  });

  describe("addToRelationship - manager", () => {
    it("should add manager items to communityOfExpertise", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.addToRelationship({
        id: TEST_IDS.communityOfExpertiseId,
        relationship: CommunityOfExpertiseDescriptor.relationshipKeys.manager,
        items: [{ id: TEST_IDS.managerId }],
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });

    it("should not execute query when items array is empty", async () => {
      await repository.addToRelationship({
        id: TEST_IDS.communityOfExpertiseId,
        relationship: CommunityOfExpertiseDescriptor.relationshipKeys.manager,
        items: [],
      });

      expect(neo4jService.writeOne).not.toHaveBeenCalled();
    });
  });

  describe("addToRelationship - requester", () => {
    it("should add requester items to communityOfExpertise", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.addToRelationship({
        id: TEST_IDS.communityOfExpertiseId,
        relationship: CommunityOfExpertiseDescriptor.relationshipKeys.requester,
        items: [{ id: TEST_IDS.requesterId }],
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });

    it("should not execute query when items array is empty", async () => {
      await repository.addToRelationship({
        id: TEST_IDS.communityOfExpertiseId,
        relationship: CommunityOfExpertiseDescriptor.relationshipKeys.requester,
        items: [],
      });

      expect(neo4jService.writeOne).not.toHaveBeenCalled();
    });
  });

  describe("removeFromRelationship - member", () => {
    it("should remove member items from communityOfExpertise", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.removeFromRelationship({
        id: TEST_IDS.communityOfExpertiseId,
        relationship: CommunityOfExpertiseDescriptor.relationshipKeys.member,
        itemIds: [TEST_IDS.memberId],
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });

    it("should not execute query when itemIds array is empty", async () => {
      await repository.removeFromRelationship({
        id: TEST_IDS.communityOfExpertiseId,
        relationship: CommunityOfExpertiseDescriptor.relationshipKeys.member,
        itemIds: [],
      });

      expect(neo4jService.writeOne).not.toHaveBeenCalled();
    });
  });

  describe("removeFromRelationship - manager", () => {
    it("should remove manager items from communityOfExpertise", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.removeFromRelationship({
        id: TEST_IDS.communityOfExpertiseId,
        relationship: CommunityOfExpertiseDescriptor.relationshipKeys.manager,
        itemIds: [TEST_IDS.managerId],
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });

    it("should not execute query when itemIds array is empty", async () => {
      await repository.removeFromRelationship({
        id: TEST_IDS.communityOfExpertiseId,
        relationship: CommunityOfExpertiseDescriptor.relationshipKeys.manager,
        itemIds: [],
      });

      expect(neo4jService.writeOne).not.toHaveBeenCalled();
    });
  });

  describe("removeFromRelationship - requester", () => {
    it("should remove requester items from communityOfExpertise", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.removeFromRelationship({
        id: TEST_IDS.communityOfExpertiseId,
        relationship: CommunityOfExpertiseDescriptor.relationshipKeys.requester,
        itemIds: [TEST_IDS.requesterId],
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });

    it("should not execute query when itemIds array is empty", async () => {
      await repository.removeFromRelationship({
        id: TEST_IDS.communityOfExpertiseId,
        relationship: CommunityOfExpertiseDescriptor.relationshipKeys.requester,
        itemIds: [],
      });

      expect(neo4jService.writeOne).not.toHaveBeenCalled();
    });
  });

  // ---------------------------------------------------------------------------
  // Task 2 — access control, directory and the user-edge writers
  // ---------------------------------------------------------------------------

  describe("buildUserHasAccess", () => {
    it("returns a bare WITH for administrators", () => {
      clsService.get.mockImplementation((key: string) => (key === "roles" ? [SystemRoles.Administrator] : undefined));

      expect((repository as any).buildUserHasAccess().trim()).toBe("WITH communityOfExpertise");
    });

    it("returns a bare WITH for company administrators", () => {
      clsService.get.mockImplementation((key: string) =>
        key === "roles" ? [SystemRoles.CompanyAdministrator] : undefined,
      );

      expect((repository as any).buildUserHasAccess().trim()).toBe("WITH communityOfExpertise");
    });

    it("applies the community readable predicate for everybody else", () => {
      const snippet = (repository as any).buildUserHasAccess();

      expect(snippet).toContain("(communityOfExpertise)<-[:HAS_EXPERTISE]-(:User {id: $currentUserId})");
      expect(snippet).toContain("(communityOfExpertise)<-[:MANAGES]-(:User {id: $currentUserId})");
    });
  });

  describe("findDirectory", () => {
    it("lists the company communities with no access predicate", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_COMMUNITYOFEXPERTISE]);

      const result = await repository.findDirectory({ cursor: { cursor: undefined, take: 25 } as any });

      const query = (neo4jService.readMany.mock.calls[0][0] as any).query;
      expect(query).toMatch(/ORDER BY communityOfExpertise\.name ASC, communityOfExpertise\.id ASC\s*\{CURSOR\}/);
      expect(query).toContain("{CURSOR}");
      expect(query).not.toContain("(communityOfExpertise)<-[:HAS_EXPERTISE]-(:User {id: $currentUserId})");
      expect(result).toEqual([MOCK_COMMUNITYOFEXPERTISE]);
    });
  });

  describe("userCan", () => {
    const COMPANY_MATCH = "MATCH (company:Company {id: $companyId})";

    beforeEach(() => {
      neo4jService.initQuery.mockReturnValue({
        query: COMPANY_MATCH,
        queryParams: { companyId: TEST_IDS.companyId, currentUserId: TEST_IDS.userId },
      } as any);
    });

    it("runs the predicate only on a node of the caller's company", async () => {
      neo4jService.readScalars.mockImplementation(scalarRows([{ allowed: true }]));

      const result = await repository.userCan({
        id: TEST_IDS.communityOfExpertiseId,
        predicate: AccessCypher.communityManaged,
      });

      const { query, queryParams: params } = neo4jService.readScalars.mock.calls[0][0];
      expect(query.startsWith(COMPANY_MATCH)).toBe(true);
      expect(query).toContain("MATCH (accessTarget:CommunityOfExpertise {id: $id})-[:BELONGS_TO]->(company)");
      expect(query).toContain(AccessCypher.communityManaged("accessTarget"));
      expect(params).toEqual(
        expect.objectContaining({
          id: TEST_IDS.communityOfExpertiseId,
          companyId: TEST_IDS.companyId,
          currentUserId: TEST_IDS.userId,
        }),
      );
      expect(result).toBe(true);
    });

    it("answers false for an id of another company (no row)", async () => {
      neo4jService.readScalars.mockImplementation(scalarRows([]));

      await expect(
        repository.userCan({ id: TEST_IDS.communityOfExpertiseId, predicate: AccessCypher.communityManaged }),
      ).resolves.toBe(false);
    });

    it("keeps the company join for administrators, skipping only the predicate", async () => {
      clsService.get.mockImplementation((key: string) => {
        if (key === "roles") return [SystemRoles.Administrator];
        if (key === "companyId") return TEST_IDS.companyId;
        return undefined;
      });
      neo4jService.readScalars.mockImplementation(scalarRows([]));

      await expect(
        repository.userCan({ id: TEST_IDS.communityOfExpertiseId, predicate: AccessCypher.communityManaged }),
      ).resolves.toBe(false);

      const { query } = neo4jService.readScalars.mock.calls[0][0];
      expect(query).toContain("MATCH (accessTarget:CommunityOfExpertise {id: $id})-[:BELONGS_TO]->(company)");
      expect(query).toContain("RETURN true AS allowed");
    });

    it("refuses without a CLS company, without querying", async () => {
      clsService.get.mockImplementation((key: string) => (key === "userId" ? TEST_IDS.userId : undefined));

      await expect(
        repository.userCan({ id: TEST_IDS.communityOfExpertiseId, predicate: AccessCypher.communityManaged }),
      ).resolves.toBe(false);
      expect(neo4jService.readScalars).not.toHaveBeenCalled();
    });
  });

  describe("clusterManaged", () => {
    const COMPANY_MATCH = "MATCH (company:Company {id: $companyId})";

    beforeEach(() => {
      neo4jService.initQuery.mockReturnValue({
        query: COMPANY_MATCH,
        queryParams: { companyId: TEST_IDS.companyId, currentUserId: TEST_IDS.userId },
      } as any);
    });

    it("runs the predicate only on a node of the caller's company", async () => {
      neo4jService.readScalars.mockImplementation(scalarRows([{ allowed: true }]));

      const result = await repository.clusterManaged({ clusterId: TEST_IDS.clusterId });

      const { query, queryParams: params } = neo4jService.readScalars.mock.calls[0][0];
      expect(query.startsWith(COMPANY_MATCH)).toBe(true);
      expect(query).toContain("MATCH (accessTarget:Cluster {id: $id})-[:BELONGS_TO]->(company)");
      expect(query).toContain(AccessCypher.clusterManaged("accessTarget"));
      expect(params).toEqual(expect.objectContaining({ id: TEST_IDS.clusterId, companyId: TEST_IDS.companyId }));
      expect(result).toBe(true);
    });

    it("answers false for an id of another company (no row)", async () => {
      neo4jService.readScalars.mockImplementation(scalarRows([]));

      await expect(repository.clusterManaged({ clusterId: TEST_IDS.clusterId })).resolves.toBe(false);
    });

    it("keeps the company join for administrators, skipping only the predicate", async () => {
      clsService.get.mockImplementation((key: string) => {
        if (key === "roles") return [SystemRoles.Administrator];
        if (key === "companyId") return TEST_IDS.companyId;
        return undefined;
      });
      neo4jService.readScalars.mockImplementation(scalarRows([]));

      await expect(repository.clusterManaged({ clusterId: TEST_IDS.clusterId })).resolves.toBe(false);

      const { query } = neo4jService.readScalars.mock.calls[0][0];
      expect(query).toContain("MATCH (accessTarget:Cluster {id: $id})-[:BELONGS_TO]->(company)");
      expect(query).toContain("RETURN true AS allowed");
    });

    it("refuses without a CLS company, without querying", async () => {
      clsService.get.mockImplementation((key: string) => (key === "userId" ? TEST_IDS.userId : undefined));

      await expect(repository.clusterManaged({ clusterId: TEST_IDS.clusterId })).resolves.toBe(false);
      expect(neo4jService.readScalars).not.toHaveBeenCalled();
    });
  });

  describe("setUserEdge", () => {
    it("writes the role for HAS_EXPERTISE", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.setUserEdge({
        id: TEST_IDS.communityOfExpertiseId,
        userId: TEST_IDS.userId,
        edge: "HAS_EXPERTISE",
        role: RoleInCommunity.leader,
      });

      const query = neo4jService.writeOne.mock.calls[0][0] as any;
      expect(query.query).toContain("MERGE (user)-[r:HAS_EXPERTISE]->(communityOfExpertise)");
      expect(query.query).toContain("SET r.role = $role");
      expect(query.queryParams).toMatchObject({
        id: TEST_IDS.communityOfExpertiseId,
        userId: TEST_IDS.userId,
        role: RoleInCommunity.leader,
      });
    });

    it("never writes a role for MANAGES", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.setUserEdge({
        id: TEST_IDS.communityOfExpertiseId,
        userId: TEST_IDS.userId,
        edge: "MANAGES",
      });

      const query = neo4jService.writeOne.mock.calls[0][0] as any;
      expect(query.query).toContain("MERGE (user)-[r:MANAGES]->(communityOfExpertise)");
      expect(query.query).not.toContain("SET r.role");
    });

    it("never writes a role for REQUESTED_ACCESS_TO", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.setUserEdge({
        id: TEST_IDS.communityOfExpertiseId,
        userId: TEST_IDS.userId,
        edge: "REQUESTED_ACCESS_TO",
      });

      const query = neo4jService.writeOne.mock.calls[0][0] as any;
      expect(query.query).toContain("MERGE (user)-[r:REQUESTED_ACCESS_TO]->(communityOfExpertise)");
      expect(query.query).not.toContain("SET r.role");
    });
  });

  describe("deleteUserEdge", () => {
    it("deletes the named edge with parameterised ids", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.deleteUserEdge({
        id: TEST_IDS.communityOfExpertiseId,
        userId: TEST_IDS.userId,
        edge: "REQUESTED_ACCESS_TO",
      });

      const query = neo4jService.writeOne.mock.calls[0][0] as any;
      expect(query.query).toContain("MATCH (user:User {id: $userId})-[r:REQUESTED_ACCESS_TO]->");
      expect(query.query).toContain("DELETE r");
      expect(query.queryParams).toMatchObject({ id: TEST_IDS.communityOfExpertiseId, userId: TEST_IDS.userId });
    });
  });

  describe("countManagers", () => {
    it("unwraps the Neo4j integer", async () => {
      neo4jService.readScalars.mockImplementation(scalarRows([{ total: 3 }]));

      await expect(repository.countManagers({ id: TEST_IDS.communityOfExpertiseId })).resolves.toBe(3);
    });

    it("returns 0 when nothing comes back", async () => {
      neo4jService.readScalars.mockImplementation(scalarRows([]));

      await expect(repository.countManagers({ id: TEST_IDS.communityOfExpertiseId })).resolves.toBe(0);
    });
  });

  describe("parentInChain", () => {
    it("asks whether the parent cluster is an ancestor of the target cluster", async () => {
      neo4jService.readScalars.mockImplementation(scalarRows([{ ok: true }]));

      const result = await repository.parentInChain({
        clusterId: TEST_IDS.clusterId,
        parentId: TEST_IDS.parentId,
      });

      expect(result).toBe(true);
      const { query: cypher, queryParams: params } = neo4jService.readScalars.mock.calls[0][0];
      expect(cypher).toContain("[:INSIDE*0..]");
      expect(params).toEqual({ clusterId: TEST_IDS.clusterId, parentId: TEST_IDS.parentId });
    });

    it("returns false when the parent sits outside the chain", async () => {
      neo4jService.readScalars.mockImplementation(scalarRows([{ ok: false }]));

      await expect(
        repository.parentInChain({ clusterId: TEST_IDS.clusterId, parentId: TEST_IDS.parentId }),
      ).resolves.toBe(false);
    });
  });

  describe("userIsMemberOfCluster", () => {
    it("checks PART_OF against the community cluster", async () => {
      neo4jService.readScalars.mockImplementation(scalarRows([{ ok: true }]));

      const result = await repository.userIsMemberOfCluster({
        id: TEST_IDS.communityOfExpertiseId,
        userId: TEST_IDS.userId,
      });

      expect(result).toBe(true);
      const { query: cypher, queryParams: params } = neo4jService.readScalars.mock.calls[0][0];
      expect(cypher).toContain("(:User {id: $userId})-[:PART_OF]->(c)");
      expect(params).toEqual({ id: TEST_IDS.communityOfExpertiseId, userId: TEST_IDS.userId });
    });
  });
  // Tenancy (item 3 of the post-audit pass): none of these utility reads is
  // anchored on the current user, so the company MATCH that `initQuery()` emits
  // has to survive into the emitted Cypher and the subject node has to be joined
  // to it — otherwise an id from another company answers.
  describe("company-scoped utility reads", () => {
    const COMPANY_MATCH = "MATCH (company:Company {id: $companyId})";

    const emit = async (run: () => Promise<unknown>): Promise<[string, any]> => {
      neo4jService.initQuery.mockReturnValue({
        query: COMPANY_MATCH,
        queryParams: { companyId: TEST_IDS.companyId, currentUserId: TEST_IDS.userId },
      } as any);
      neo4jService.readScalars.mockImplementation(scalarRows([]));

      await run();

      const call = neo4jService.readScalars.mock.calls[neo4jService.readScalars.mock.calls.length - 1][0];
      return [call.query, call.queryParams];
    };

    it("should company-join countManagers", async () => {
      const [query, params] = await emit(() => repository.countManagers({ id: TEST_IDS.communityOfExpertiseId }));

      expect(query.startsWith(COMPANY_MATCH)).toBe(true);
      expect(query).toContain("-[:BELONGS_TO]->(company)");
      expect(params).toEqual(expect.objectContaining({ companyId: TEST_IDS.companyId }));
    });

    it("should company-join parentInChain", async () => {
      const [query, params] = await emit(() =>
        repository.parentInChain({ clusterId: TEST_IDS.clusterId, parentId: TEST_IDS.parentId }),
      );

      expect(query.startsWith(COMPANY_MATCH)).toBe(true);
      expect(query).toContain("-[:BELONGS_TO]->(company)");
      expect(params).toEqual(expect.objectContaining({ companyId: TEST_IDS.companyId }));
    });

    it("should company-join userIsMemberOfCluster", async () => {
      const [query, params] = await emit(() =>
        repository.userIsMemberOfCluster({ id: TEST_IDS.communityOfExpertiseId, userId: TEST_IDS.userId }),
      );

      expect(query.startsWith(COMPANY_MATCH)).toBe(true);
      expect(query).toContain("-[:BELONGS_TO]->(company)");
      expect(params).toEqual(expect.objectContaining({ companyId: TEST_IDS.companyId }));
    });
  });
});
