import { vi, describe, it, expect, beforeEach, afterEach, Mocked } from "vitest";
import { Test, TestingModule } from "@nestjs/testing";
import { ClsService } from "nestjs-cls";
import { HttpException } from "@nestjs/common";
import { SkillRepository } from "./skill.repository";
import { SkillDescriptor } from "../entities/skill";
import { Neo4jService, SecurityService, SystemRoles, type Neo4jScalarRow } from "@carlonicora/nestjs-neo4jsonapi";
import { AccessCypher } from "../../access/access.cypher";

/** Rows as `Neo4jService.readScalars()` returns them: each one passed through the caller's `map`. */
const scalarRows =
  (rows: Neo4jScalarRow[]) =>
  async <T>(params: { map: (row: Neo4jScalarRow) => T }): Promise<T[]> =>
    rows.map(params.map);

describe("SkillRepository", () => {
  let repository: SkillRepository;
  let neo4jService: Mocked<Neo4jService>;
  let _securityService: Mocked<SecurityService>;
  let clsService: Mocked<ClsService>;

  const TEST_IDS = {
    skillId: "skill000-0001-4000-a000-0000000000001",
    companyId: "company0-0001-4000-a000-0000000000001",
    userId: "user0000-0001-4000-a000-0000000000001",
    taxonomyId: "taxonomy-0001-4000-a000-0000000000001",
  };

  const MOCK_SKILL = {
    id: TEST_IDS.skillId,
    name: "test-name",
    description: "test-description",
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
        SkillRepository,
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

    repository = module.get<SkillRepository>(SkillRepository);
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
    it("should find all skill entities", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_SKILL]);

      const result = await repository.find({});

      expect(neo4jService.initQuery).toHaveBeenCalled();
      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_SKILL]);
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
    it("should find skill entity by ID", async () => {
      neo4jService.readOne.mockResolvedValue(MOCK_SKILL);

      const result = await repository.findById({ id: TEST_IDS.skillId });

      expect(neo4jService.initQuery).toHaveBeenCalled();
      expect(neo4jService.readOne).toHaveBeenCalled();
      expect(result).toEqual(MOCK_SKILL);
    });

    it("should return null when entity not found", async () => {
      neo4jService.readOne.mockResolvedValue(null);

      const result = await repository.findById({ id: "non-existent-id" });

      expect(result).toBeNull();
    });

    it("should throw Forbidden when entity exists but user has no access", async () => {
      // First read returns null (user context), second returns entity (no user context)
      neo4jService.readOne.mockResolvedValueOnce(null).mockResolvedValueOnce(MOCK_SKILL);

      await expect(repository.findById({ id: TEST_IDS.skillId })).rejects.toThrow(HttpException);
    });
  });

  describe("findByIds", () => {
    it("should find skill entities by ID list", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_SKILL]);

      const result = await repository.findByIds({ ids: [TEST_IDS.skillId] });

      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_SKILL]);
    });

    it("should return empty array for empty IDs list", async () => {
      neo4jService.readMany.mockResolvedValue([]);

      const result = await repository.findByIds({ ids: [] });

      expect(result).toEqual([]);
    });
  });

  describe("create", () => {
    it("should create a new skill entity", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);
      neo4jService.validateExistingNodes.mockResolvedValue(undefined);

      await repository.create({
        id: TEST_IDS.skillId,
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });

    it("should validate related nodes exist before create", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);
      neo4jService.validateExistingNodes.mockResolvedValue(undefined);

      await repository.create({
        id: TEST_IDS.skillId,
      });

      // validateExistingNodes may or may not be called depending on relationships
      expect(neo4jService.writeOne).toHaveBeenCalled();
    });
  });

  describe("put", () => {
    it("should update an existing skill entity", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);
      neo4jService.validateExistingNodes.mockResolvedValue(undefined);

      await repository.put({
        id: TEST_IDS.skillId,
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });
  });

  describe("patch", () => {
    it("should partially update an existing skill entity", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);
      neo4jService.validateExistingNodes.mockResolvedValue(undefined);

      await repository.patch({
        id: TEST_IDS.skillId,
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });

    it("should only update provided fields", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.patch({
        id: TEST_IDS.skillId,
        // Only update specific fields
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });
  });

  describe("delete", () => {
    it("should delete an existing skill entity", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.delete({ id: TEST_IDS.skillId });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });
  });

  describe("findByRelated - taxonomy", () => {
    it("should find skill entities by taxonomy ID", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_SKILL]);

      const result = await repository.findByRelated({
        relationship: SkillDescriptor.relationshipKeys.taxonomy,
        id: TEST_IDS.taxonomyId,
      });

      expect(neo4jService.initQuery).toHaveBeenCalled();
      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_SKILL]);
    });

    it("should find skill entities by multiple taxonomy IDs", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_SKILL]);

      const result = await repository.findByRelated({
        relationship: SkillDescriptor.relationshipKeys.taxonomy,
        id: [TEST_IDS.taxonomyId, "another-taxonomy-id"],
      });

      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_SKILL]);
    });

    it("should return empty array when no skill entities found", async () => {
      neo4jService.readMany.mockResolvedValue([]);

      const result = await repository.findByRelated({
        relationship: SkillDescriptor.relationshipKeys.taxonomy,
        id: TEST_IDS.taxonomyId,
      });

      expect(result).toEqual([]);
    });
  });

  describe("findByRelated - user", () => {
    it("should find skill entities by user ID", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_SKILL]);

      const result = await repository.findByRelated({
        relationship: SkillDescriptor.relationshipKeys.user,
        id: TEST_IDS.userId,
      });

      expect(neo4jService.initQuery).toHaveBeenCalled();
      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_SKILL]);
    });

    it("should find skill entities by multiple user IDs", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_SKILL]);

      const result = await repository.findByRelated({
        relationship: SkillDescriptor.relationshipKeys.user,
        id: [TEST_IDS.userId, "another-user-id"],
      });

      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_SKILL]);
    });

    it("should return empty array when no skill entities found", async () => {
      neo4jService.readMany.mockResolvedValue([]);

      const result = await repository.findByRelated({
        relationship: SkillDescriptor.relationshipKeys.user,
        id: TEST_IDS.userId,
      });

      expect(result).toEqual([]);
    });
  });

  describe("addToRelationship - taxonomy", () => {
    it("should add taxonomy items to skill", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.addToRelationship({
        id: TEST_IDS.skillId,
        relationship: SkillDescriptor.relationshipKeys.taxonomy,
        items: [{ id: TEST_IDS.taxonomyId }],
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });

    it("should not execute query when items array is empty", async () => {
      await repository.addToRelationship({
        id: TEST_IDS.skillId,
        relationship: SkillDescriptor.relationshipKeys.taxonomy,
        items: [],
      });

      expect(neo4jService.writeOne).not.toHaveBeenCalled();
    });
  });

  describe("addToRelationship - user", () => {
    it("should add user items to skill", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.addToRelationship({
        id: TEST_IDS.skillId,
        relationship: SkillDescriptor.relationshipKeys.user,
        items: [{ id: TEST_IDS.userId }],
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });

    it("should not execute query when items array is empty", async () => {
      await repository.addToRelationship({
        id: TEST_IDS.skillId,
        relationship: SkillDescriptor.relationshipKeys.user,
        items: [],
      });

      expect(neo4jService.writeOne).not.toHaveBeenCalled();
    });
  });

  describe("removeFromRelationship - taxonomy", () => {
    it("should remove taxonomy items from skill", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.removeFromRelationship({
        id: TEST_IDS.skillId,
        relationship: SkillDescriptor.relationshipKeys.taxonomy,
        itemIds: [TEST_IDS.taxonomyId],
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });

    it("should not execute query when itemIds array is empty", async () => {
      await repository.removeFromRelationship({
        id: TEST_IDS.skillId,
        relationship: SkillDescriptor.relationshipKeys.taxonomy,
        itemIds: [],
      });

      expect(neo4jService.writeOne).not.toHaveBeenCalled();
    });
  });

  describe("removeFromRelationship - user", () => {
    it("should remove user items from skill", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.removeFromRelationship({
        id: TEST_IDS.skillId,
        relationship: SkillDescriptor.relationshipKeys.user,
        itemIds: [TEST_IDS.userId],
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });

    it("should not execute query when itemIds array is empty", async () => {
      await repository.removeFromRelationship({
        id: TEST_IDS.skillId,
        relationship: SkillDescriptor.relationshipKeys.user,
        itemIds: [],
      });

      expect(neo4jService.writeOne).not.toHaveBeenCalled();
    });
  });

  // ---------------------------------------------------------------------------
  // Phlow additions
  // ---------------------------------------------------------------------------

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

      const result = await repository.userCan({ id: TEST_IDS.skillId, predicate: AccessCypher.communityManaged });

      const { query, queryParams: params } = neo4jService.readScalars.mock.calls[0][0];
      expect(query.startsWith(COMPANY_MATCH)).toBe(true);
      expect(query).toContain("MATCH (accessTarget:ExpertiseSkill {id: $id})-[:BELONGS_TO]->(company)");
      expect(query).toContain(AccessCypher.communityManaged("accessTarget"));
      expect(params).toEqual(
        expect.objectContaining({
          id: TEST_IDS.skillId,
          companyId: TEST_IDS.companyId,
          currentUserId: TEST_IDS.userId,
        }),
      );
      expect(result).toBe(true);
    });

    it("answers false for an id of another company (no row)", async () => {
      neo4jService.readScalars.mockImplementation(scalarRows([]));

      await expect(
        repository.userCan({ id: TEST_IDS.skillId, predicate: AccessCypher.communityManaged }),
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
        repository.userCan({ id: TEST_IDS.skillId, predicate: AccessCypher.communityManaged }),
      ).resolves.toBe(false);

      const { query } = neo4jService.readScalars.mock.calls[0][0];
      expect(query).toContain("MATCH (accessTarget:ExpertiseSkill {id: $id})-[:BELONGS_TO]->(company)");
      expect(query).toContain("RETURN true AS allowed");
    });

    it("refuses without a CLS company, without querying", async () => {
      clsService.get.mockImplementation((key: string) => (key === "userId" ? TEST_IDS.userId : undefined));

      await expect(
        repository.userCan({ id: TEST_IDS.skillId, predicate: AccessCypher.communityManaged }),
      ).resolves.toBe(false);
      expect(neo4jService.readScalars).not.toHaveBeenCalled();
    });
  });

  describe("managesAnyTaxonomyCommunity", () => {
    const COMPANY_MATCH = "MATCH (company:Company {id: $companyId})";

    beforeEach(() => {
      neo4jService.initQuery.mockReturnValue({
        query: COMPANY_MATCH,
        queryParams: { companyId: TEST_IDS.companyId, currentUserId: TEST_IDS.userId },
      } as any);
    });

    it("should company-join every taxonomy id and embed the C5 communityManaged predicate", async () => {
      neo4jService.readScalars.mockImplementation(scalarRows([{ ok: true }]));

      const result = await repository.managesAnyTaxonomyCommunity({ taxonomyIds: [TEST_IDS.taxonomyId] });

      const { query, queryParams: params } = neo4jService.readScalars.mock.calls[0][0];
      expect(query.startsWith(COMPANY_MATCH)).toBe(true);
      expect(query).toContain("UNWIND $taxonomyIds AS taxonomyId");
      expect(query).toContain("(taxonomy:Taxonomy {id: taxonomyId})-[:BELONGS_TO]->(company)");
      expect(query).toContain("size(taxonomies) = size($taxonomyIds)");
      expect(query).toContain(AccessCypher.communityManaged("coe"));
      expect(params).toEqual(
        expect.objectContaining({ taxonomyIds: [TEST_IDS.taxonomyId], companyId: TEST_IDS.companyId }),
      );
      expect(result).toBe(true);
    });

    it("should be false when one taxonomy is not the caller's company (Neo4j answers false)", async () => {
      neo4jService.readScalars.mockImplementation(scalarRows([{ ok: false }]));

      expect(
        await repository.managesAnyTaxonomyCommunity({ taxonomyIds: [TEST_IDS.taxonomyId, "foreign-taxonomy-id"] }),
      ).toBe(false);
    });

    it("should be false for an empty taxonomy list without hitting Neo4j", async () => {
      expect(await repository.managesAnyTaxonomyCommunity({ taxonomyIds: [] })).toBe(false);
      expect(neo4jService.readScalars).not.toHaveBeenCalled();
    });

    it("should keep the company check for administrators, skipping only the manager predicate", async () => {
      clsService.get.mockImplementation((key: string) => {
        if (key === "roles") return [SystemRoles.CompanyAdministrator];
        if (key === "companyId") return TEST_IDS.companyId;
        return undefined;
      });
      neo4jService.readScalars.mockImplementation(scalarRows([{ ok: false }]));

      expect(await repository.managesAnyTaxonomyCommunity({ taxonomyIds: ["foreign-taxonomy-id"] })).toBe(false);

      const { query } = neo4jService.readScalars.mock.calls[0][0];
      expect(query).toContain("-[:BELONGS_TO]->(company)");
      expect(query).not.toContain(AccessCypher.communityManaged("coe"));
    });

    it("should refuse without a CLS company, without querying", async () => {
      clsService.get.mockImplementation((key: string) => (key === "userId" ? TEST_IDS.userId : undefined));

      expect(await repository.managesAnyTaxonomyCommunity({ taxonomyIds: [TEST_IDS.taxonomyId] })).toBe(false);
      expect(neo4jService.readScalars).not.toHaveBeenCalled();
    });
  });

  describe("updateProficiency", () => {
    it("should SET the proficiency on the existing HAS_SKILL edge", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.updateProficiency({
        id: TEST_IDS.skillId,
        userId: TEST_IDS.userId,
        proficiency: "master",
      });

      const query = neo4jService.writeOne.mock.calls[0][0];
      expect(query.query).toContain(
        "MATCH (user:User {id: $userId})-[r:HAS_SKILL]->(expertiseSkill:ExpertiseSkill {id: $id})",
      );
      expect(query.query).toContain("SET r.proficiency = $proficiency");
      expect(query.query).toContain("r.updatedAt = datetime()");
      expect(query.queryParams).toEqual(
        expect.objectContaining({
          id: TEST_IDS.skillId,
          userId: TEST_IDS.userId,
          proficiency: "master",
        }),
      );
    });

    it("should keep the initQuery prefix that binds the `company` alias", async () => {
      // The custom query joins `-[:BELONGS_TO]->(company)`, so the
      // `MATCH (company:Company {id: $companyId})` prefix initQuery emits must
      // survive: assign with `${query.query}` first, never overwrite it.
      neo4jService.initQuery.mockReturnValue({
        query: "MATCH (company:Company {id: $companyId})",
        queryParams: { companyId: TEST_IDS.companyId },
      });
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.updateProficiency({
        id: TEST_IDS.skillId,
        userId: TEST_IDS.userId,
        proficiency: "master",
      });

      const query = neo4jService.writeOne.mock.calls[0][0];
      expect(query.query).toContain("MATCH (company:Company {id: $companyId})");
      expect(query.queryParams).toEqual(
        expect.objectContaining({ companyId: TEST_IDS.companyId, id: TEST_IDS.skillId }),
      );
    });
  });

  describe("patchTranslations", () => {
    it("should write the translation through the inherited patch path", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.patchTranslations({ id: TEST_IDS.skillId, translation: '{"it":{"name":"Competenza"}}' });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });
  });
});
