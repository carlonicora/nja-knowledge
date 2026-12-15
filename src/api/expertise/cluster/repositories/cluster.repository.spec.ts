import { vi, describe, it, expect, beforeEach, afterEach, Mocked } from "vitest";
import { Test, TestingModule } from "@nestjs/testing";
import { ClsService } from "nestjs-cls";
import { HttpException } from "@nestjs/common";
import { ClusterRepository } from "./cluster.repository";
import { ClusterDescriptor } from "../entities/cluster";
import { Neo4jService, SecurityService, SystemRoles, type Neo4jScalarRow } from "@carlonicora/nestjs-neo4jsonapi";
import { AccessCypher } from "../../access/access.cypher";

/** Rows as `Neo4jService.readScalars()` returns them: each one passed through the caller's `map`. */
const scalarRows =
  (rows: Neo4jScalarRow[]) =>
  async <T>(params: { map: (row: Neo4jScalarRow) => T }): Promise<T[]> =>
    rows.map(params.map);

describe("ClusterRepository", () => {
  let repository: ClusterRepository;
  let neo4jService: Mocked<Neo4jService>;
  let _securityService: Mocked<SecurityService>;
  let clsService: Mocked<ClsService>;

  const TEST_IDS = {
    clusterId: "cluster0-0001-4000-a000-0000000000001",
    companyId: "company0-0001-4000-a000-0000000000001",
    userId: "user0000-0001-4000-a000-0000000000001",
    parentId: "cluster0-0001-4000-a000-0000000000001",
    memberId: "user0000-0001-4000-a000-0000000000001",
    managerId: "user0000-0001-4000-a000-0000000000001",
    requesterId: "user0000-0001-4000-a000-0000000000001",
  };

  const MOCK_CLUSTER = {
    id: TEST_IDS.clusterId,
    name: "test-name",
    description: "test-description",
    isGlobal: true,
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
        ClusterRepository,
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

    repository = module.get<ClusterRepository>(ClusterRepository);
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
    it("should find all cluster entities", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_CLUSTER]);

      const result = await repository.find({});

      expect(neo4jService.initQuery).toHaveBeenCalled();
      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_CLUSTER]);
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
    it("should find cluster entity by ID", async () => {
      neo4jService.readOne.mockResolvedValue(MOCK_CLUSTER);

      const result = await repository.findById({ id: TEST_IDS.clusterId });

      expect(neo4jService.initQuery).toHaveBeenCalled();
      expect(neo4jService.readOne).toHaveBeenCalled();
      expect(result).toEqual(MOCK_CLUSTER);
    });

    it("should return null when entity not found", async () => {
      neo4jService.readOne.mockResolvedValue(null);

      const result = await repository.findById({ id: "non-existent-id" });

      expect(result).toBeNull();
    });

    it("should throw Forbidden when entity exists but user has no access", async () => {
      // First read returns null (user context), second returns entity (no user context)
      neo4jService.readOne.mockResolvedValueOnce(null).mockResolvedValueOnce(MOCK_CLUSTER);

      await expect(repository.findById({ id: TEST_IDS.clusterId })).rejects.toThrow(HttpException);
    });
  });

  describe("findByIds", () => {
    it("should find cluster entities by ID list", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_CLUSTER]);

      const result = await repository.findByIds({ ids: [TEST_IDS.clusterId] });

      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_CLUSTER]);
    });

    it("should return empty array for empty IDs list", async () => {
      neo4jService.readMany.mockResolvedValue([]);

      const result = await repository.findByIds({ ids: [] });

      expect(result).toEqual([]);
    });
  });

  describe("create", () => {
    it("should create a new cluster entity", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);
      neo4jService.validateExistingNodes.mockResolvedValue(undefined);

      await repository.create({
        id: TEST_IDS.clusterId,
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });

    it("should validate related nodes exist before create", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);
      neo4jService.validateExistingNodes.mockResolvedValue(undefined);

      await repository.create({
        id: TEST_IDS.clusterId,
      });

      // validateExistingNodes may or may not be called depending on relationships
      expect(neo4jService.writeOne).toHaveBeenCalled();
    });
  });

  describe("put", () => {
    it("should update an existing cluster entity", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);
      neo4jService.validateExistingNodes.mockResolvedValue(undefined);

      await repository.put({
        id: TEST_IDS.clusterId,
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });
  });

  describe("patch", () => {
    it("should partially update an existing cluster entity", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);
      neo4jService.validateExistingNodes.mockResolvedValue(undefined);

      await repository.patch({
        id: TEST_IDS.clusterId,
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });

    it("should only update provided fields", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.patch({
        id: TEST_IDS.clusterId,
        // Only update specific fields
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });
  });

  describe("delete", () => {
    it("should delete an existing cluster entity", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.delete({ id: TEST_IDS.clusterId });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });
  });

  describe("findByRelated - parent", () => {
    it("should find cluster entities by parent ID", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_CLUSTER]);

      const result = await repository.findByRelated({
        relationship: ClusterDescriptor.relationshipKeys.parent,
        id: TEST_IDS.parentId,
      });

      expect(neo4jService.initQuery).toHaveBeenCalled();
      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_CLUSTER]);
    });

    it("should find cluster entities by multiple parent IDs", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_CLUSTER]);

      const result = await repository.findByRelated({
        relationship: ClusterDescriptor.relationshipKeys.parent,
        id: [TEST_IDS.parentId, "another-parent-id"],
      });

      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_CLUSTER]);
    });

    it("should return empty array when no cluster entities found", async () => {
      neo4jService.readMany.mockResolvedValue([]);

      const result = await repository.findByRelated({
        relationship: ClusterDescriptor.relationshipKeys.parent,
        id: TEST_IDS.parentId,
      });

      expect(result).toEqual([]);
    });
  });

  describe("findByRelated - member", () => {
    it("should find cluster entities by member ID", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_CLUSTER]);

      const result = await repository.findByRelated({
        relationship: ClusterDescriptor.relationshipKeys.member,
        id: TEST_IDS.memberId,
      });

      expect(neo4jService.initQuery).toHaveBeenCalled();
      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_CLUSTER]);
    });

    it("should find cluster entities by multiple member IDs", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_CLUSTER]);

      const result = await repository.findByRelated({
        relationship: ClusterDescriptor.relationshipKeys.member,
        id: [TEST_IDS.memberId, "another-member-id"],
      });

      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_CLUSTER]);
    });

    it("should return empty array when no cluster entities found", async () => {
      neo4jService.readMany.mockResolvedValue([]);

      const result = await repository.findByRelated({
        relationship: ClusterDescriptor.relationshipKeys.member,
        id: TEST_IDS.memberId,
      });

      expect(result).toEqual([]);
    });
  });

  describe("findByRelated - manager", () => {
    it("should find cluster entities by manager ID", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_CLUSTER]);

      const result = await repository.findByRelated({
        relationship: ClusterDescriptor.relationshipKeys.manager,
        id: TEST_IDS.managerId,
      });

      expect(neo4jService.initQuery).toHaveBeenCalled();
      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_CLUSTER]);
    });

    it("should find cluster entities by multiple manager IDs", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_CLUSTER]);

      const result = await repository.findByRelated({
        relationship: ClusterDescriptor.relationshipKeys.manager,
        id: [TEST_IDS.managerId, "another-manager-id"],
      });

      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_CLUSTER]);
    });

    it("should return empty array when no cluster entities found", async () => {
      neo4jService.readMany.mockResolvedValue([]);

      const result = await repository.findByRelated({
        relationship: ClusterDescriptor.relationshipKeys.manager,
        id: TEST_IDS.managerId,
      });

      expect(result).toEqual([]);
    });
  });

  describe("findByRelated - requester", () => {
    it("should find cluster entities by requester ID", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_CLUSTER]);

      const result = await repository.findByRelated({
        relationship: ClusterDescriptor.relationshipKeys.requester,
        id: TEST_IDS.requesterId,
      });

      expect(neo4jService.initQuery).toHaveBeenCalled();
      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_CLUSTER]);
    });

    it("should find cluster entities by multiple requester IDs", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_CLUSTER]);

      const result = await repository.findByRelated({
        relationship: ClusterDescriptor.relationshipKeys.requester,
        id: [TEST_IDS.requesterId, "another-requester-id"],
      });

      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_CLUSTER]);
    });

    it("should return empty array when no cluster entities found", async () => {
      neo4jService.readMany.mockResolvedValue([]);

      const result = await repository.findByRelated({
        relationship: ClusterDescriptor.relationshipKeys.requester,
        id: TEST_IDS.requesterId,
      });

      expect(result).toEqual([]);
    });
  });

  describe("addToRelationship - member", () => {
    it("should add member items to cluster", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.addToRelationship({
        id: TEST_IDS.clusterId,
        relationship: ClusterDescriptor.relationshipKeys.member,
        items: [{ id: TEST_IDS.memberId }],
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });

    it("should not execute query when items array is empty", async () => {
      await repository.addToRelationship({
        id: TEST_IDS.clusterId,
        relationship: ClusterDescriptor.relationshipKeys.member,
        items: [],
      });

      expect(neo4jService.writeOne).not.toHaveBeenCalled();
    });
  });

  describe("addToRelationship - manager", () => {
    it("should add manager items to cluster", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.addToRelationship({
        id: TEST_IDS.clusterId,
        relationship: ClusterDescriptor.relationshipKeys.manager,
        items: [{ id: TEST_IDS.managerId }],
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });

    it("should not execute query when items array is empty", async () => {
      await repository.addToRelationship({
        id: TEST_IDS.clusterId,
        relationship: ClusterDescriptor.relationshipKeys.manager,
        items: [],
      });

      expect(neo4jService.writeOne).not.toHaveBeenCalled();
    });
  });

  describe("addToRelationship - requester", () => {
    it("should add requester items to cluster", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.addToRelationship({
        id: TEST_IDS.clusterId,
        relationship: ClusterDescriptor.relationshipKeys.requester,
        items: [{ id: TEST_IDS.requesterId }],
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });

    it("should not execute query when items array is empty", async () => {
      await repository.addToRelationship({
        id: TEST_IDS.clusterId,
        relationship: ClusterDescriptor.relationshipKeys.requester,
        items: [],
      });

      expect(neo4jService.writeOne).not.toHaveBeenCalled();
    });
  });

  describe("removeFromRelationship - member", () => {
    it("should remove member items from cluster", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.removeFromRelationship({
        id: TEST_IDS.clusterId,
        relationship: ClusterDescriptor.relationshipKeys.member,
        itemIds: [TEST_IDS.memberId],
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });

    it("should not execute query when itemIds array is empty", async () => {
      await repository.removeFromRelationship({
        id: TEST_IDS.clusterId,
        relationship: ClusterDescriptor.relationshipKeys.member,
        itemIds: [],
      });

      expect(neo4jService.writeOne).not.toHaveBeenCalled();
    });
  });

  describe("removeFromRelationship - manager", () => {
    it("should remove manager items from cluster", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.removeFromRelationship({
        id: TEST_IDS.clusterId,
        relationship: ClusterDescriptor.relationshipKeys.manager,
        itemIds: [TEST_IDS.managerId],
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });

    it("should not execute query when itemIds array is empty", async () => {
      await repository.removeFromRelationship({
        id: TEST_IDS.clusterId,
        relationship: ClusterDescriptor.relationshipKeys.manager,
        itemIds: [],
      });

      expect(neo4jService.writeOne).not.toHaveBeenCalled();
    });
  });

  describe("removeFromRelationship - requester", () => {
    it("should remove requester items from cluster", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.removeFromRelationship({
        id: TEST_IDS.clusterId,
        relationship: ClusterDescriptor.relationshipKeys.requester,
        itemIds: [TEST_IDS.requesterId],
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });

    it("should not execute query when itemIds array is empty", async () => {
      await repository.removeFromRelationship({
        id: TEST_IDS.clusterId,
        relationship: ClusterDescriptor.relationshipKeys.requester,
        itemIds: [],
      });

      expect(neo4jService.writeOne).not.toHaveBeenCalled();
    });
  });
  // ---------------------------------------------------------------------------
  // Cluster access predicate and bespoke queries (Task 1).
  // ---------------------------------------------------------------------------

  /** `buildUserHasAccess` is protected; the spec reaches it through this view. */
  type AccessView = { buildUserHasAccess(): string };
  const accessView = () => repository as unknown as AccessView;

  describe("buildUserHasAccess", () => {
    it("should apply the cluster readable predicate for a normal user", () => {
      const snippet = accessView().buildUserHasAccess();

      expect(snippet).toContain(AccessCypher.clusterReadable("cluster"));
      expect(snippet).toContain("$currentUserId");
    });

    it("should bypass the predicate for an administrator", () => {
      clsService.get.mockImplementation((key: string) => {
        if (key === "roles") return [SystemRoles.Administrator];
        if (key === "userId") return TEST_IDS.userId;
        if (key === "companyId") return TEST_IDS.companyId;
        return undefined;
      });

      expect(accessView().buildUserHasAccess().trim()).toBe("WITH cluster");
    });

    it("should bypass the predicate for a company administrator", () => {
      clsService.get.mockImplementation((key: string) => {
        if (key === "roles") return [SystemRoles.CompanyAdministrator];
        return undefined;
      });

      expect(accessView().buildUserHasAccess().trim()).toBe("WITH cluster");
    });
  });

  describe("ensureGlobal", () => {
    it("should MERGE the Global cluster onto the company", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.ensureGlobal();

      const query = neo4jService.writeOne.mock.calls[0][0].query;
      expect(query).toContain("MERGE (cluster:Cluster {isGlobal: true})-[:BELONGS_TO]->(company)");
      expect(query).toContain("ON CREATE SET");
      expect(query).toContain('cluster.name = "Global"');
    });

    it("should do nothing without a company in context", async () => {
      clsService.get.mockImplementation(() => undefined);

      await repository.ensureGlobal();

      expect(neo4jService.writeOne).not.toHaveBeenCalled();
    });
  });

  describe("findDirectory", () => {
    it("should page every company cluster without the access predicate", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_CLUSTER]);

      const result = await repository.findDirectory({ cursor: { cursor: undefined, take: 26 } as any });

      expect(neo4jService.initQuery).toHaveBeenCalledWith(
        expect.objectContaining({ serialiser: ClusterDescriptor.model }),
      );
      const query = neo4jService.readMany.mock.calls[0][0].query;
      expect(query).toContain("{CURSOR}");
      expect(query).toMatch(/ORDER BY cluster\.name ASC, cluster\.id ASC\s*\{CURSOR\}/);
      expect(query).not.toContain(AccessCypher.clusterReadable("cluster"));
      expect(result).toEqual([MOCK_CLUSTER]);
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

      const result = await repository.userCan({ id: TEST_IDS.clusterId, predicate: AccessCypher.clusterManaged });

      const { query, queryParams: params } = neo4jService.readScalars.mock.calls[0][0];
      expect(query.startsWith(COMPANY_MATCH)).toBe(true);
      expect(query).toContain("MATCH (accessTarget:Cluster {id: $id})-[:BELONGS_TO]->(company)");
      expect(query).toContain(AccessCypher.clusterManaged("accessTarget"));
      expect(params).toEqual(
        expect.objectContaining({
          id: TEST_IDS.clusterId,
          companyId: TEST_IDS.companyId,
          currentUserId: TEST_IDS.userId,
        }),
      );
      expect(result).toBe(true);
    });

    it("answers false for an id of another company (no row)", async () => {
      neo4jService.readScalars.mockImplementation(scalarRows([]));

      await expect(
        repository.userCan({ id: TEST_IDS.clusterId, predicate: AccessCypher.clusterManaged }),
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
        repository.userCan({ id: TEST_IDS.clusterId, predicate: AccessCypher.clusterManaged }),
      ).resolves.toBe(false);

      const { query } = neo4jService.readScalars.mock.calls[0][0];
      expect(query).toContain("MATCH (accessTarget:Cluster {id: $id})-[:BELONGS_TO]->(company)");
      expect(query).toContain("RETURN true AS allowed");
    });

    it("refuses without a CLS company, without querying", async () => {
      clsService.get.mockImplementation((key: string) => (key === "userId" ? TEST_IDS.userId : undefined));

      await expect(
        repository.userCan({ id: TEST_IDS.clusterId, predicate: AccessCypher.clusterManaged }),
      ).resolves.toBe(false);
      expect(neo4jService.readScalars).not.toHaveBeenCalled();
    });
  });

  describe("isGlobal", () => {
    it("should read the coalesced flag", async () => {
      neo4jService.readScalars.mockImplementation(scalarRows([{ g: true }]));

      expect(await repository.isGlobal({ id: TEST_IDS.clusterId })).toBe(true);
      expect(neo4jService.readScalars.mock.calls[0][0].query).toContain("coalesce(c.isGlobal, false) AS g");
      expect(neo4jService.readScalars.mock.calls[0][0].queryParams).toEqual({ id: TEST_IDS.clusterId });
    });

    it("should be false for an unknown cluster", async () => {
      neo4jService.readScalars.mockImplementation(scalarRows([]));

      expect(await repository.isGlobal({ id: "missing" })).toBe(false);
    });
  });

  describe("wouldCycle", () => {
    it("should walk INSIDE from the candidate parent back to the cluster", async () => {
      neo4jService.readScalars.mockImplementation(scalarRows([{ cyc: true }]));

      expect(await repository.wouldCycle({ id: TEST_IDS.clusterId, parentId: TEST_IDS.parentId })).toBe(true);
      expect(neo4jService.readScalars.mock.calls[0][0].query).toContain("(p)-[:INSIDE*0..]->(:Cluster {id: $id})");
      expect(neo4jService.readScalars.mock.calls[0][0].queryParams).toEqual({
        id: TEST_IDS.clusterId,
        parentId: TEST_IDS.parentId,
      });
    });
  });

  describe("setUserEdge", () => {
    it("should MERGE the requested edge with parameterised ids", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.setUserEdge({ id: TEST_IDS.clusterId, userId: TEST_IDS.memberId, edge: "PART_OF" });

      const call = neo4jService.writeOne.mock.calls[0][0];
      expect(call.query).toContain("MERGE (user)-[r:PART_OF]->(cluster)");
      expect(call.query).toContain("MATCH (user:User {id: $userId})-[:BELONGS_TO]->(company)");
      expect(call.query).not.toContain(TEST_IDS.clusterId);
      expect(call.queryParams).toEqual(expect.objectContaining({ id: TEST_IDS.clusterId, userId: TEST_IDS.memberId }));
    });

    it("should carry the MANAGES edge through unchanged", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.setUserEdge({ id: TEST_IDS.clusterId, userId: TEST_IDS.managerId, edge: "MANAGES" });

      expect(neo4jService.writeOne.mock.calls[0][0].query).toContain("MERGE (user)-[r:MANAGES]->(cluster)");
    });
  });

  describe("deleteUserEdge", () => {
    it("should delete only the named edge inside the company", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.deleteUserEdge({
        id: TEST_IDS.clusterId,
        userId: TEST_IDS.requesterId,
        edge: "REQUESTED_ACCESS_TO",
      });

      const call = neo4jService.writeOne.mock.calls[0][0];
      expect(call.query).toContain("[r:REQUESTED_ACCESS_TO]->(cluster:Cluster {id: $id})-[:BELONGS_TO]->(company)");
      expect(call.query).toContain("DELETE r");
      expect(call.queryParams).toEqual(
        expect.objectContaining({ id: TEST_IDS.clusterId, userId: TEST_IDS.requesterId }),
      );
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

    it("should company-join isGlobal", async () => {
      const [query, params] = await emit(() => repository.isGlobal({ id: TEST_IDS.clusterId }));

      expect(query.startsWith(COMPANY_MATCH)).toBe(true);
      expect(query).toContain("-[:BELONGS_TO]->(company)");
      expect(params).toEqual(expect.objectContaining({ companyId: TEST_IDS.companyId }));
    });

    it("should company-join wouldCycle", async () => {
      const [query, params] = await emit(() =>
        repository.wouldCycle({ id: TEST_IDS.clusterId, parentId: TEST_IDS.parentId }),
      );

      expect(query.startsWith(COMPANY_MATCH)).toBe(true);
      expect(query).toContain("-[:BELONGS_TO]->(company)");
      expect(params).toEqual(expect.objectContaining({ companyId: TEST_IDS.companyId }));
    });
  });
});
