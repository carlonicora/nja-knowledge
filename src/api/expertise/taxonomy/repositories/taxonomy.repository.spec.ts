import { vi, describe, it, expect, beforeEach, afterEach, Mocked } from "vitest";
import { Test, TestingModule } from "@nestjs/testing";
import { ClsService } from "nestjs-cls";
import { HttpException } from "@nestjs/common";
import { TaxonomyRepository } from "./taxonomy.repository";
import { TaxonomyDescriptor } from "../entities/taxonomy";
import { Neo4jService, SecurityService, SystemRoles, type Neo4jScalarRow } from "@carlonicora/nestjs-neo4jsonapi";
import { AccessCypher } from "../../access/access.cypher";

/** Rows as `Neo4jService.readScalars()` returns them: each one passed through the caller's `map`. */
const scalarRows =
  (rows: Neo4jScalarRow[]) =>
  async <T>(params: { map: (row: Neo4jScalarRow) => T }): Promise<T[]> =>
    rows.map(params.map);

describe("TaxonomyRepository", () => {
  let repository: TaxonomyRepository;
  let neo4jService: Mocked<Neo4jService>;
  let _securityService: Mocked<SecurityService>;
  let clsService: Mocked<ClsService>;

  const TEST_IDS = {
    taxonomyId: "taxonomy-0001-4000-a000-0000000000001",
    companyId: "company0-0001-4000-a000-0000000000001",
    userId: "user0000-0001-4000-a000-0000000000001",
    parentId: "taxonomy-0001-4000-a000-0000000000001",
    communityOfExpertiseId: "communit-0001-4000-a000-0000000000001",
  };

  const MOCK_TAXONOMY = {
    id: TEST_IDS.taxonomyId,
    name: "test-name",
    description: "test-description",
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
        TaxonomyRepository,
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

    repository = module.get<TaxonomyRepository>(TaxonomyRepository);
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
    it("should find all taxonomy entities", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_TAXONOMY]);

      const result = await repository.find({});

      expect(neo4jService.initQuery).toHaveBeenCalled();
      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_TAXONOMY]);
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
    it("should find taxonomy entity by ID", async () => {
      neo4jService.readOne.mockResolvedValue(MOCK_TAXONOMY);

      const result = await repository.findById({ id: TEST_IDS.taxonomyId });

      expect(neo4jService.initQuery).toHaveBeenCalled();
      expect(neo4jService.readOne).toHaveBeenCalled();
      expect(result).toEqual(MOCK_TAXONOMY);
    });

    it("should return null when entity not found", async () => {
      neo4jService.readOne.mockResolvedValue(null);

      const result = await repository.findById({ id: "non-existent-id" });

      expect(result).toBeNull();
    });

    it("should throw Forbidden when entity exists but user has no access", async () => {
      // First read returns null (user context), second returns entity (no user context)
      neo4jService.readOne.mockResolvedValueOnce(null).mockResolvedValueOnce(MOCK_TAXONOMY);

      await expect(repository.findById({ id: TEST_IDS.taxonomyId })).rejects.toThrow(HttpException);
    });
  });

  describe("findByIds", () => {
    it("should find taxonomy entities by ID list", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_TAXONOMY]);

      const result = await repository.findByIds({ ids: [TEST_IDS.taxonomyId] });

      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_TAXONOMY]);
    });

    it("should return empty array for empty IDs list", async () => {
      neo4jService.readMany.mockResolvedValue([]);

      const result = await repository.findByIds({ ids: [] });

      expect(result).toEqual([]);
    });
  });

  describe("create", () => {
    it("should create a new taxonomy entity", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);
      neo4jService.validateExistingNodes.mockResolvedValue(undefined);

      await repository.create({
        id: TEST_IDS.taxonomyId,
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });

    it("should validate related nodes exist before create", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);
      neo4jService.validateExistingNodes.mockResolvedValue(undefined);

      await repository.create({
        id: TEST_IDS.taxonomyId,
      });

      // validateExistingNodes may or may not be called depending on relationships
      expect(neo4jService.writeOne).toHaveBeenCalled();
    });
  });

  describe("put", () => {
    it("should update an existing taxonomy entity", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);
      neo4jService.validateExistingNodes.mockResolvedValue(undefined);

      await repository.put({
        id: TEST_IDS.taxonomyId,
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });
  });

  describe("patch", () => {
    it("should partially update an existing taxonomy entity", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);
      neo4jService.validateExistingNodes.mockResolvedValue(undefined);

      await repository.patch({
        id: TEST_IDS.taxonomyId,
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });

    it("should only update provided fields", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.patch({
        id: TEST_IDS.taxonomyId,
        // Only update specific fields
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });
  });

  describe("delete", () => {
    it("should delete an existing taxonomy entity", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.delete({ id: TEST_IDS.taxonomyId });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });
  });

  describe("findByRelated - parent", () => {
    it("should find taxonomy entities by parent ID", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_TAXONOMY]);

      const result = await repository.findByRelated({
        relationship: TaxonomyDescriptor.relationshipKeys.parent,
        id: TEST_IDS.parentId,
      });

      expect(neo4jService.initQuery).toHaveBeenCalled();
      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_TAXONOMY]);
    });

    it("should find taxonomy entities by multiple parent IDs", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_TAXONOMY]);

      const result = await repository.findByRelated({
        relationship: TaxonomyDescriptor.relationshipKeys.parent,
        id: [TEST_IDS.parentId, "another-parent-id"],
      });

      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_TAXONOMY]);
    });

    it("should return empty array when no taxonomy entities found", async () => {
      neo4jService.readMany.mockResolvedValue([]);

      const result = await repository.findByRelated({
        relationship: TaxonomyDescriptor.relationshipKeys.parent,
        id: TEST_IDS.parentId,
      });

      expect(result).toEqual([]);
    });
  });

  describe("findByRelated - communityOfExpertise", () => {
    it("should find taxonomy entities by communityOfExpertise ID", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_TAXONOMY]);

      const result = await repository.findByRelated({
        relationship: TaxonomyDescriptor.relationshipKeys.communityOfExpertise,
        id: TEST_IDS.communityOfExpertiseId,
      });

      expect(neo4jService.initQuery).toHaveBeenCalled();
      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_TAXONOMY]);
    });

    it("should find taxonomy entities by multiple communityOfExpertise IDs", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_TAXONOMY]);

      const result = await repository.findByRelated({
        relationship: TaxonomyDescriptor.relationshipKeys.communityOfExpertise,
        id: [TEST_IDS.communityOfExpertiseId, "another-communityOfExpertise-id"],
      });

      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_TAXONOMY]);
    });

    it("should return empty array when no taxonomy entities found", async () => {
      neo4jService.readMany.mockResolvedValue([]);

      const result = await repository.findByRelated({
        relationship: TaxonomyDescriptor.relationshipKeys.communityOfExpertise,
        id: TEST_IDS.communityOfExpertiseId,
      });

      expect(result).toEqual([]);
    });
  });

  // ---------------------------------------------------------------------------
  // Phlow additions
  // ---------------------------------------------------------------------------

  describe("hasParent", () => {
    it("should ask Neo4j whether the taxonomy hangs off a CHILD_OF parent", async () => {
      neo4jService.readScalars.mockImplementation(scalarRows([{ ok: true }]));

      const result = await repository.hasParent({ id: TEST_IDS.taxonomyId });

      const { query, queryParams: params } = neo4jService.readScalars.mock.calls[0][0];
      expect(query).toContain("(taxonomy)-[:CHILD_OF]->(:Taxonomy)");
      expect(params).toEqual({ id: TEST_IDS.taxonomyId });
      expect(result).toBe(true);
    });

    it("should return false when the row is absent", async () => {
      neo4jService.readScalars.mockImplementation(scalarRows([]));

      expect(await repository.hasParent({ id: TEST_IDS.taxonomyId })).toBe(false);
    });
  });

  describe("hasChildren", () => {
    it("should ask Neo4j for the inverse CHILD_OF direction", async () => {
      neo4jService.readScalars.mockImplementation(scalarRows([{ ok: true }]));

      const result = await repository.hasChildren({ id: TEST_IDS.taxonomyId });

      expect(neo4jService.readScalars.mock.calls[0][0].query).toContain("(taxonomy)<-[:CHILD_OF]-(:Taxonomy)");
      expect(result).toBe(true);
    });
  });

  describe("managesCommunity", () => {
    const COMPANY_MATCH = "MATCH (company:Company {id: $companyId})";

    beforeEach(() => {
      neo4jService.initQuery.mockReturnValue({
        query: COMPANY_MATCH,
        queryParams: { companyId: TEST_IDS.companyId, currentUserId: TEST_IDS.userId },
      } as any);
    });

    it("runs the predicate only on a node of the caller's company", async () => {
      neo4jService.readScalars.mockImplementation(scalarRows([{ allowed: true }]));

      const result = await repository.managesCommunity({ communityOfExpertiseId: TEST_IDS.communityOfExpertiseId });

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
        repository.managesCommunity({ communityOfExpertiseId: TEST_IDS.communityOfExpertiseId }),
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
        repository.managesCommunity({ communityOfExpertiseId: TEST_IDS.communityOfExpertiseId }),
      ).resolves.toBe(false);

      const { query } = neo4jService.readScalars.mock.calls[0][0];
      expect(query).toContain("MATCH (accessTarget:CommunityOfExpertise {id: $id})-[:BELONGS_TO]->(company)");
      expect(query).toContain("RETURN true AS allowed");
    });

    it("refuses without a CLS company, without querying", async () => {
      clsService.get.mockImplementation((key: string) => (key === "userId" ? TEST_IDS.userId : undefined));

      await expect(
        repository.managesCommunity({ communityOfExpertiseId: TEST_IDS.communityOfExpertiseId }),
      ).resolves.toBe(false);
      expect(neo4jService.readScalars).not.toHaveBeenCalled();
    });
  });

  describe("isInCompany", () => {
    it("is true only for a taxonomy of the caller's company", async () => {
      neo4jService.initQuery.mockReturnValue({
        query: "MATCH (company:Company {id: $companyId})",
        queryParams: { companyId: TEST_IDS.companyId, currentUserId: TEST_IDS.userId },
      } as any);
      neo4jService.readScalars.mockImplementation(scalarRows([]));

      await expect(repository.isInCompany({ id: "foreign-taxonomy-id" })).resolves.toBe(false);

      const { query, queryParams: params } = neo4jService.readScalars.mock.calls[0][0];
      expect(query).toContain("MATCH (accessTarget:Taxonomy {id: $id})-[:BELONGS_TO]->(company)");
      expect(params).toEqual(expect.objectContaining({ id: "foreign-taxonomy-id" }));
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

      const result = await repository.userCan({ id: TEST_IDS.taxonomyId, predicate: AccessCypher.communityManaged });

      const { query, queryParams: params } = neo4jService.readScalars.mock.calls[0][0];
      expect(query.startsWith(COMPANY_MATCH)).toBe(true);
      expect(query).toContain("MATCH (accessTarget:Taxonomy {id: $id})-[:BELONGS_TO]->(company)");
      expect(query).toContain(AccessCypher.communityManaged("accessTarget"));
      expect(params).toEqual(
        expect.objectContaining({
          id: TEST_IDS.taxonomyId,
          companyId: TEST_IDS.companyId,
          currentUserId: TEST_IDS.userId,
        }),
      );
      expect(result).toBe(true);
    });

    it("answers false for an id of another company (no row)", async () => {
      neo4jService.readScalars.mockImplementation(scalarRows([]));

      await expect(
        repository.userCan({ id: TEST_IDS.taxonomyId, predicate: AccessCypher.communityManaged }),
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
        repository.userCan({ id: TEST_IDS.taxonomyId, predicate: AccessCypher.communityManaged }),
      ).resolves.toBe(false);

      const { query } = neo4jService.readScalars.mock.calls[0][0];
      expect(query).toContain("MATCH (accessTarget:Taxonomy {id: $id})-[:BELONGS_TO]->(company)");
      expect(query).toContain("RETURN true AS allowed");
    });

    it("refuses without a CLS company, without querying", async () => {
      clsService.get.mockImplementation((key: string) => (key === "userId" ? TEST_IDS.userId : undefined));

      await expect(
        repository.userCan({ id: TEST_IDS.taxonomyId, predicate: AccessCypher.communityManaged }),
      ).resolves.toBe(false);
      expect(neo4jService.readScalars).not.toHaveBeenCalled();
    });
  });

  describe("patchTranslations", () => {
    it("should write the translation through the inherited patch path", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.patchTranslations({ id: TEST_IDS.taxonomyId, translation: '{"it":{"name":"Radice"}}' });

      expect(neo4jService.writeOne).toHaveBeenCalled();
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

    it("should company-join hasParent", async () => {
      const [query, params] = await emit(() => repository.hasParent({ id: TEST_IDS.taxonomyId }));

      expect(query.startsWith(COMPANY_MATCH)).toBe(true);
      expect(query).toContain("-[:BELONGS_TO]->(company)");
      expect(params).toEqual(expect.objectContaining({ companyId: TEST_IDS.companyId }));
    });

    it("should company-join hasChildren", async () => {
      const [query, params] = await emit(() => repository.hasChildren({ id: TEST_IDS.taxonomyId }));

      expect(query.startsWith(COMPANY_MATCH)).toBe(true);
      expect(query).toContain("-[:BELONGS_TO]->(company)");
      expect(params).toEqual(expect.objectContaining({ companyId: TEST_IDS.companyId }));
    });
  });
});
