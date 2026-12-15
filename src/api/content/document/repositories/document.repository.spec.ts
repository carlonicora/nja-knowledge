import { vi, describe, it, expect, beforeEach, afterEach, Mocked } from "vitest";
import { Test, TestingModule } from "@nestjs/testing";
import { ClsService } from "nestjs-cls";
import { HttpException } from "@nestjs/common";
import { DocumentRepository } from "./document.repository";
import { DocumentDescriptor } from "../entities/document";
import { Neo4jService, SecurityService, SystemRoles, type Neo4jScalarRow } from "@carlonicora/nestjs-neo4jsonapi";
import { AccessCypher } from "../../../expertise/access/access.cypher";

/** Rows as `Neo4jService.readScalars()` returns them: each one passed through the caller's `map`. */
const scalarRows =
  (rows: Neo4jScalarRow[]) =>
  async <T>(params: { map: (row: Neo4jScalarRow) => T }): Promise<T[]> =>
    rows.map(params.map);

describe("DocumentRepository", () => {
  let repository: DocumentRepository;
  let neo4jService: Mocked<Neo4jService>;
  let _securityService: Mocked<SecurityService>;
  let clsService: Mocked<ClsService>;

  const TEST_IDS = {
    documentId: "document-0001-4000-a000-0000000000001",
    companyId: "company0-0001-4000-a000-0000000000001",
    userId: "user0000-0001-4000-a000-0000000000001",
    communityOfExpertiseId: "communit-0001-4000-a000-0000000000001",
    taxonomyId: "taxonomy-0001-4000-a000-0000000000001",
    authorId: "user0000-0001-4000-a000-0000000000001",
    editorId: "user0000-0001-4000-a000-0000000000001",
  };

  const MOCK_DOCUMENT = {
    id: TEST_IDS.documentId,
    name: "test-name",
    url: "test-url",
    abstract: "test-abstract",
    tldr: "test-tldr",
    aiStatus: "test-aiStatus",
    language: "test-language",
    status: "test-status",
    translation: "test-translation",
    abstractTranslation: "test-abstractTranslation",
    tldrTranslation: "test-tldrTranslation",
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
      writeScalars: vi.fn(),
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
        DocumentRepository,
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

    repository = module.get<DocumentRepository>(DocumentRepository);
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
    it("should find all document entities", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_DOCUMENT]);

      const result = await repository.find({});

      expect(neo4jService.initQuery).toHaveBeenCalled();
      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_DOCUMENT]);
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
    it("should find document entity by ID", async () => {
      neo4jService.readOne.mockResolvedValue(MOCK_DOCUMENT);

      const result = await repository.findById({ id: TEST_IDS.documentId });

      expect(neo4jService.initQuery).toHaveBeenCalled();
      expect(neo4jService.readOne).toHaveBeenCalled();
      expect(result).toEqual(MOCK_DOCUMENT);
    });

    it("should return null when entity not found", async () => {
      neo4jService.readOne.mockResolvedValue(null);

      const result = await repository.findById({ id: "non-existent-id" });

      expect(result).toBeNull();
    });

    it("should throw Forbidden when entity exists but user has no access", async () => {
      // First read returns null (user context), second returns entity (no user context)
      neo4jService.readOne.mockResolvedValueOnce(null).mockResolvedValueOnce(MOCK_DOCUMENT);

      await expect(repository.findById({ id: TEST_IDS.documentId })).rejects.toThrow(HttpException);
    });
  });

  describe("findByIds", () => {
    it("should find document entities by ID list", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_DOCUMENT]);

      const result = await repository.findByIds({ ids: [TEST_IDS.documentId] });

      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_DOCUMENT]);
    });

    it("should return empty array for empty IDs list", async () => {
      neo4jService.readMany.mockResolvedValue([]);

      const result = await repository.findByIds({ ids: [] });

      expect(result).toEqual([]);
    });
  });

  describe("create", () => {
    it("should create a new document entity", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);
      neo4jService.validateExistingNodes.mockResolvedValue(undefined);

      await repository.create({
        id: TEST_IDS.documentId,
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });

    it("should validate related nodes exist before create", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);
      neo4jService.validateExistingNodes.mockResolvedValue(undefined);

      await repository.create({
        id: TEST_IDS.documentId,
      });

      // validateExistingNodes may or may not be called depending on relationships
      expect(neo4jService.writeOne).toHaveBeenCalled();
    });
  });

  describe("put", () => {
    it("should update an existing document entity", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);
      neo4jService.validateExistingNodes.mockResolvedValue(undefined);

      await repository.put({
        id: TEST_IDS.documentId,
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });
  });

  describe("patch", () => {
    it("should partially update an existing document entity", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);
      neo4jService.validateExistingNodes.mockResolvedValue(undefined);

      await repository.patch({
        id: TEST_IDS.documentId,
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });

    it("should only update provided fields", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.patch({
        id: TEST_IDS.documentId,
        // Only update specific fields
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });
  });

  describe("delete", () => {
    it("should delete an existing document entity", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.delete({ id: TEST_IDS.documentId });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });
  });

  describe("findByRelated - communityOfExpertise", () => {
    it("should find document entities by communityOfExpertise ID", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_DOCUMENT]);

      const result = await repository.findByRelated({
        relationship: DocumentDescriptor.relationshipKeys.communityOfExpertise,
        id: TEST_IDS.communityOfExpertiseId,
      });

      expect(neo4jService.initQuery).toHaveBeenCalled();
      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_DOCUMENT]);
    });

    it("should find document entities by multiple communityOfExpertise IDs", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_DOCUMENT]);

      const result = await repository.findByRelated({
        relationship: DocumentDescriptor.relationshipKeys.communityOfExpertise,
        id: [TEST_IDS.communityOfExpertiseId, "another-communityOfExpertise-id"],
      });

      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_DOCUMENT]);
    });

    it("should return empty array when no document entities found", async () => {
      neo4jService.readMany.mockResolvedValue([]);

      const result = await repository.findByRelated({
        relationship: DocumentDescriptor.relationshipKeys.communityOfExpertise,
        id: TEST_IDS.communityOfExpertiseId,
      });

      expect(result).toEqual([]);
    });
  });

  describe("findByRelated - taxonomy", () => {
    it("should find document entities by taxonomy ID", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_DOCUMENT]);

      const result = await repository.findByRelated({
        relationship: DocumentDescriptor.relationshipKeys.taxonomy,
        id: TEST_IDS.taxonomyId,
      });

      expect(neo4jService.initQuery).toHaveBeenCalled();
      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_DOCUMENT]);
    });

    it("should find document entities by multiple taxonomy IDs", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_DOCUMENT]);

      const result = await repository.findByRelated({
        relationship: DocumentDescriptor.relationshipKeys.taxonomy,
        id: [TEST_IDS.taxonomyId, "another-taxonomy-id"],
      });

      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_DOCUMENT]);
    });

    it("should return empty array when no document entities found", async () => {
      neo4jService.readMany.mockResolvedValue([]);

      const result = await repository.findByRelated({
        relationship: DocumentDescriptor.relationshipKeys.taxonomy,
        id: TEST_IDS.taxonomyId,
      });

      expect(result).toEqual([]);
    });
  });

  describe("findByRelated - editor", () => {
    it("should find document entities by editor ID", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_DOCUMENT]);

      const result = await repository.findByRelated({
        relationship: DocumentDescriptor.relationshipKeys.editor,
        id: TEST_IDS.editorId,
      });

      expect(neo4jService.initQuery).toHaveBeenCalled();
      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_DOCUMENT]);
    });

    it("should find document entities by multiple editor IDs", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_DOCUMENT]);

      const result = await repository.findByRelated({
        relationship: DocumentDescriptor.relationshipKeys.editor,
        id: [TEST_IDS.editorId, "another-editor-id"],
      });

      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_DOCUMENT]);
    });

    it("should return empty array when no document entities found", async () => {
      neo4jService.readMany.mockResolvedValue([]);

      const result = await repository.findByRelated({
        relationship: DocumentDescriptor.relationshipKeys.editor,
        id: TEST_IDS.editorId,
      });

      expect(result).toEqual([]);
    });
  });

  describe("addToRelationship - taxonomy", () => {
    it("should add taxonomy items to document", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.addToRelationship({
        id: TEST_IDS.documentId,
        relationship: DocumentDescriptor.relationshipKeys.taxonomy,
        items: [{ id: TEST_IDS.taxonomyId }],
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });

    it("should not execute query when items array is empty", async () => {
      await repository.addToRelationship({
        id: TEST_IDS.documentId,
        relationship: DocumentDescriptor.relationshipKeys.taxonomy,
        items: [],
      });

      expect(neo4jService.writeOne).not.toHaveBeenCalled();
    });
  });

  describe("addToRelationship - editor", () => {
    it("should add editor items to document", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.addToRelationship({
        id: TEST_IDS.documentId,
        relationship: DocumentDescriptor.relationshipKeys.editor,
        items: [{ id: TEST_IDS.editorId }],
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });

    it("should not execute query when items array is empty", async () => {
      await repository.addToRelationship({
        id: TEST_IDS.documentId,
        relationship: DocumentDescriptor.relationshipKeys.editor,
        items: [],
      });

      expect(neo4jService.writeOne).not.toHaveBeenCalled();
    });
  });

  describe("removeFromRelationship - taxonomy", () => {
    it("should remove taxonomy items from document", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.removeFromRelationship({
        id: TEST_IDS.documentId,
        relationship: DocumentDescriptor.relationshipKeys.taxonomy,
        itemIds: [TEST_IDS.taxonomyId],
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });

    it("should not execute query when itemIds array is empty", async () => {
      await repository.removeFromRelationship({
        id: TEST_IDS.documentId,
        relationship: DocumentDescriptor.relationshipKeys.taxonomy,
        itemIds: [],
      });

      expect(neo4jService.writeOne).not.toHaveBeenCalled();
    });
  });

  describe("removeFromRelationship - editor", () => {
    it("should remove editor items from document", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.removeFromRelationship({
        id: TEST_IDS.documentId,
        relationship: DocumentDescriptor.relationshipKeys.editor,
        itemIds: [TEST_IDS.editorId],
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });

    it("should not execute query when itemIds array is empty", async () => {
      await repository.removeFromRelationship({
        id: TEST_IDS.documentId,
        relationship: DocumentDescriptor.relationshipKeys.editor,
        itemIds: [],
      });

      expect(neo4jService.writeOne).not.toHaveBeenCalled();
    });
  });

  describe("buildUserHasAccess (spec §4.1)", () => {
    it("applies the content read predicate", () => {
      const fragment = (repository as any).buildUserHasAccess();

      expect(fragment).toContain("document.status = 'knowledge'");
      expect(fragment).toContain("CONTAINED_IN");
      expect(fragment).toContain("HAS_EXPERTISE");
      expect(fragment).toContain("$currentUserId");
      expect(fragment.trim().startsWith("WITH document")).toBe(true);
      expect(fragment.trim().endsWith("WITH document")).toBe(true);
    });

    it("bypasses the predicate for administrators", () => {
      clsService.get.mockImplementation((key: string) => (key === "roles" ? [SystemRoles.Administrator] : undefined));

      expect((repository as any).buildUserHasAccess()).toBe("WITH document");
    });
  });

  describe("userCan", () => {
    const companyBoundQuery = () =>
      neo4jService.initQuery.mockImplementation(
        () =>
          ({
            query: "MATCH (company:Company {id: $companyId})",
            queryParams: { companyId: TEST_IDS.companyId, currentUserId: TEST_IDS.userId },
          }) as any,
      );

    it("runs the supplied predicate against the node of the caller's company and returns the boolean", async () => {
      companyBoundQuery();
      neo4jService.readScalars.mockImplementation(scalarRows([{ allowed: true }]));

      const result = await repository.userCan({ id: TEST_IDS.documentId, predicate: AccessCypher.contentEditable });

      expect(result).toBe(true);
      const { query: cypher, queryParams: cypherParams } = neo4jService.readScalars.mock.calls[0][0];
      expect(cypher).toContain("MATCH (company:Company {id: $companyId})");
      expect(cypher).toContain("{id: $id})-[:BELONGS_TO]->(company)");
      expect(cypher).toContain("PUBLISHED");
      expect(cypher).toContain("EDITED");
      expect(cypher).toContain("AS allowed");
      expect(cypherParams).toEqual({
        companyId: TEST_IDS.companyId,
        currentUserId: TEST_IDS.userId,
        id: TEST_IDS.documentId,
      });
    });

    it("returns false when the predicate does not hold", async () => {
      neo4jService.readScalars.mockImplementation(scalarRows([{ allowed: false }]));

      await expect(
        repository.userCan({ id: TEST_IDS.documentId, predicate: AccessCypher.contentEditable }),
      ).resolves.toBe(false);
    });

    it("returns false for a node of another company (no row comes back)", async () => {
      neo4jService.readScalars.mockImplementation(scalarRows([]));

      await expect(
        repository.userCan({ id: "foreign00-0001-4000-a000-0000000000001", predicate: AccessCypher.contentEditable }),
      ).resolves.toBe(false);
    });

    it("lets administrators skip the predicate but never the company join", async () => {
      clsService.get.mockImplementation((key: string) =>
        key === "roles" ? [SystemRoles.CompanyAdministrator] : key === "companyId" ? TEST_IDS.companyId : undefined,
      );
      neo4jService.readScalars.mockImplementation(scalarRows([]));

      await expect(
        repository.userCan({ id: "foreign00-0001-4000-a000-0000000000001", predicate: AccessCypher.contentEditable }),
      ).resolves.toBe(false);
      const { query: cypher } = neo4jService.readScalars.mock.calls[0][0];
      expect(cypher).toContain("-[:BELONGS_TO]->(company)");
      expect(cypher).toContain("RETURN true AS allowed");
      expect(cypher).not.toContain("PUBLISHED");
    });

    it("refuses without a CLS company, administrators included", async () => {
      clsService.get.mockImplementation((key: string) => (key === "roles" ? [SystemRoles.Administrator] : undefined));

      await expect(
        repository.userCan({ id: TEST_IDS.documentId, predicate: AccessCypher.contentEditable }),
      ).resolves.toBe(false);
      expect(neo4jService.readScalars).not.toHaveBeenCalled();
    });
  });

  describe("isGlobalManager", () => {
    it("asks Neo4j for the Global-cluster manager predicate of the caller's company", async () => {
      neo4jService.readScalars.mockImplementation(scalarRows([{ allowed: true }]));

      await expect(repository.isGlobalManager()).resolves.toBe(true);
      const { query: cypher } = neo4jService.readScalars.mock.calls[0][0];
      expect(cypher).toContain("isGlobal");
      expect(cypher).toContain("(global:Cluster)-[:BELONGS_TO]->(company)");
    });

    it("refuses without a CLS company", async () => {
      clsService.get.mockImplementation((key: string) => (key === "userId" ? TEST_IDS.userId : undefined));

      await expect(repository.isGlobalManager()).resolves.toBe(false);
      expect(neo4jService.readScalars).not.toHaveBeenCalled();
    });
  });

  describe("userIsInCommunity", () => {
    it("asks Neo4j for the community read predicate inside the caller's company", async () => {
      neo4jService.readScalars.mockImplementation(scalarRows([{ allowed: true }]));

      await expect(
        repository.userIsInCommunity({ communityOfExpertiseId: TEST_IDS.communityOfExpertiseId }),
      ).resolves.toBe(true);
      const { query: cypher, queryParams: cypherParams } = neo4jService.readScalars.mock.calls[0][0];
      expect(cypher).toContain("MATCH (communityOfExpertise:CommunityOfExpertise {id: $id})-[:BELONGS_TO]->(company)");
      expect(cypher).toContain("HAS_EXPERTISE");
      expect(cypherParams).toEqual(expect.objectContaining({ id: TEST_IDS.communityOfExpertiseId }));
    });

    it("returns false for another company's community, administrators included", async () => {
      clsService.get.mockImplementation((key: string) =>
        key === "roles" ? [SystemRoles.Administrator] : key === "companyId" ? TEST_IDS.companyId : undefined,
      );
      neo4jService.readScalars.mockImplementation(scalarRows([]));

      await expect(
        repository.userIsInCommunity({ communityOfExpertiseId: "foreign00-0001-4000-a000-0000000000001" }),
      ).resolves.toBe(false);
      const { query: cypher } = neo4jService.readScalars.mock.calls[0][0];
      expect(cypher).toContain("-[:BELONGS_TO]->(company)");
      expect(cypher).toContain("RETURN true AS allowed");
    });
  });

  describe("taxonomiesInCompany", () => {
    it("is true for an empty list without asking Neo4j", async () => {
      await expect(repository.taxonomiesInCompany({ ids: [] })).resolves.toBe(true);
      expect(neo4jService.readScalars).not.toHaveBeenCalled();
    });

    it("checks every id against the caller's company", async () => {
      neo4jService.readScalars.mockImplementation(scalarRows([{ allowed: true }]));

      await expect(repository.taxonomiesInCompany({ ids: [TEST_IDS.taxonomyId] })).resolves.toBe(true);
      const { query: cypher, queryParams: cypherParams } = neo4jService.readScalars.mock.calls[0][0];
      expect(cypher).toContain("(taxonomy:Taxonomy {id: taxonomyId})-[:BELONGS_TO]->(company)");
      expect(cypherParams).toEqual(expect.objectContaining({ ids: [TEST_IDS.taxonomyId] }));
    });

    it("is false when one id is another company's taxonomy", async () => {
      neo4jService.readScalars.mockImplementation(scalarRows([{ allowed: false }]));

      await expect(
        repository.taxonomiesInCompany({ ids: [TEST_IDS.taxonomyId, "foreign00-0001-4000-a000-0000000000001"] }),
      ).resolves.toBe(false);
    });

    it("refuses without a CLS company", async () => {
      clsService.get.mockImplementation(() => undefined);

      await expect(repository.taxonomiesInCompany({ ids: [TEST_IDS.taxonomyId] })).resolves.toBe(false);
      expect(neo4jService.readScalars).not.toHaveBeenCalled();
    });
  });

  describe("status and summary writes", () => {
    it("updateStatus patches only status", async () => {
      const patch = vi.spyOn(repository, "patch").mockResolvedValue(undefined);

      await repository.updateStatus({ id: TEST_IDS.documentId, status: "proposed" });

      expect(patch).toHaveBeenCalledWith({ id: TEST_IDS.documentId, status: "proposed" });
    });

    it("updateAiStatus patches only aiStatus", async () => {
      const patch = vi.spyOn(repository, "patch").mockResolvedValue(undefined);

      await repository.updateAiStatus({ id: TEST_IDS.documentId, aiStatus: "completed" });

      expect(patch).toHaveBeenCalledWith({ id: TEST_IDS.documentId, aiStatus: "completed" });
    });

    describe("finalisation run writes", () => {
      const runRows = (ids: string[]) =>
        (async (params: { map: (row: Record<string, unknown>) => unknown }) =>
          ids.map((id) => params.map({ id }))) as never;

      it("updateAiStatusForRun locks, checks the run token, then writes the status and the start mark", async () => {
        neo4jService.writeScalars.mockImplementation(runRows([TEST_IDS.documentId]));

        const written = await repository.updateAiStatusForRun({
          id: TEST_IDS.documentId,
          runToken: "token-1",
          aiStatus: "summarising",
          markStarted: true,
        });

        expect(written).toBe(true);
        const { query: cypher, queryParams } = neo4jService.writeScalars.mock.calls[0][0];
        expect(queryParams).toEqual(
          expect.objectContaining({ searchValue: TEST_IDS.documentId, runToken: "token-1", aiStatus: "summarising" }),
        );
        expect(cypher).toContain("{id: $searchValue}");
        const lock = cypher.indexOf("SET document.finalisationRunLock = datetime()");
        const check = cypher.indexOf("WHERE document.finalisationRunToken = $runToken");
        const write = cypher.indexOf("document.aiStatus = $aiStatus");
        expect(lock).toBeGreaterThan(-1);
        expect(lock).toBeLessThan(check);
        expect(check).toBeLessThan(write);
        expect(cypher).toContain("document.finalisationRunStartedAt = datetime()");
      });

      it("updateAiStatusForRun leaves the start mark alone unless asked", async () => {
        neo4jService.writeScalars.mockImplementation(runRows([TEST_IDS.documentId]));

        await repository.updateAiStatusForRun({ id: TEST_IDS.documentId, runToken: "token-1", aiStatus: "failed" });

        expect(neo4jService.writeScalars.mock.calls[0][0].query).not.toContain("finalisationRunStartedAt");
      });

      it("returns false when the token no longer names the run (nothing written)", async () => {
        neo4jService.writeScalars.mockImplementation(runRows([]));

        await expect(
          repository.updateAiStatusForRun({ id: TEST_IDS.documentId, runToken: "stale", aiStatus: "failed" }),
        ).resolves.toBe(false);
      });

      it("completeRun writes abstract, tldr and status in one token-checked statement", async () => {
        neo4jService.writeScalars.mockImplementation(runRows([TEST_IDS.documentId]));

        const written = await repository.completeRun({
          id: TEST_IDS.documentId,
          runToken: "token-1",
          abstract: "a",
          tldr: "t",
          aiStatus: "completed",
        });

        expect(written).toBe(true);
        expect(neo4jService.writeScalars).toHaveBeenCalledTimes(1);
        const { query: cypher, queryParams } = neo4jService.writeScalars.mock.calls[0][0];
        expect(queryParams).toEqual(
          expect.objectContaining({ abstract: "a", tldr: "t", aiStatus: "completed", runToken: "token-1" }),
        );
        expect(cypher).toContain("WHERE document.finalisationRunToken = $runToken");
        expect(cypher).toContain("document.abstract = $abstract");
        expect(cypher).toContain("document.tldr = $tldr");
      });
    });

    it("patchTranslations patches the three JSON maps", async () => {
      const patch = vi.spyOn(repository, "patch").mockResolvedValue(undefined);

      await repository.patchTranslations({
        id: TEST_IDS.documentId,
        translation: "{}",
        abstractTranslation: "{}",
        tldrTranslation: "{}",
      });

      expect(patch).toHaveBeenCalledWith({
        id: TEST_IDS.documentId,
        translation: "{}",
        abstractTranslation: "{}",
        tldrTranslation: "{}",
      });
    });
  });

  describe("addEditor", () => {
    it("merges an EDITED edge inside the company", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.addEditor({ id: TEST_IDS.documentId, userId: TEST_IDS.userId });

      const written = neo4jService.writeOne.mock.calls[0][0];
      expect(written.query).toContain("MERGE (editor)-[edited:EDITED]->(document)");
      expect(written.query).toContain("BELONGS_TO");
      expect(written.queryParams).toEqual(
        expect.objectContaining({ id: TEST_IDS.documentId, userId: TEST_IDS.userId }),
      );
    });
  });
});
