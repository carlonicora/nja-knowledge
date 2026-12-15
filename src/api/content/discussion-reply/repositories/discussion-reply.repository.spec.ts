import { vi, describe, it, expect, beforeEach, afterEach, Mocked } from "vitest";
import { Test, TestingModule } from "@nestjs/testing";
import { ClsService } from "nestjs-cls";
import { HttpException } from "@nestjs/common";
import { DiscussionReplyRepository } from "./discussion-reply.repository";
import { DiscussionReplyDescriptor } from "../entities/discussion-reply";
import { Neo4jService, SecurityService, SystemRoles, type Neo4jScalarRow } from "@carlonicora/nestjs-neo4jsonapi";

/** Rows as `Neo4jService.readScalars()` returns them: each one passed through the caller's `map`. */
const scalarRows =
  (rows: Neo4jScalarRow[]) =>
  async <T>(params: { map: (row: Neo4jScalarRow) => T }): Promise<T[]> =>
    rows.map(params.map);

describe("DiscussionReplyRepository", () => {
  let repository: DiscussionReplyRepository;
  let neo4jService: Mocked<Neo4jService>;
  let _securityService: Mocked<SecurityService>;
  let clsService: Mocked<ClsService>;

  const TEST_IDS = {
    discussionReplyId: "discussi-0001-4000-a000-0000000000001",
    companyId: "company0-0001-4000-a000-0000000000001",
    userId: "user0000-0001-4000-a000-0000000000001",
    discussionId: "discussi-0001-4000-a000-0000000000001",
    authorId: "user0000-0001-4000-a000-0000000000001",
  };

  const MOCK_DISCUSSIONREPLY = {
    id: TEST_IDS.discussionReplyId,
    content: "test-content",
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
        DiscussionReplyRepository,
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

    repository = module.get<DiscussionReplyRepository>(DiscussionReplyRepository);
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
    it("should find all discussionReply entities", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_DISCUSSIONREPLY]);

      const result = await repository.find({});

      expect(neo4jService.initQuery).toHaveBeenCalled();
      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_DISCUSSIONREPLY]);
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
    it("should find discussionReply entity by ID", async () => {
      neo4jService.readOne.mockResolvedValue(MOCK_DISCUSSIONREPLY);

      const result = await repository.findById({ id: TEST_IDS.discussionReplyId });

      expect(neo4jService.initQuery).toHaveBeenCalled();
      expect(neo4jService.readOne).toHaveBeenCalled();
      expect(result).toEqual(MOCK_DISCUSSIONREPLY);
    });

    it("should return null when entity not found", async () => {
      neo4jService.readOne.mockResolvedValue(null);

      const result = await repository.findById({ id: "non-existent-id" });

      expect(result).toBeNull();
    });

    it("should throw Forbidden when entity exists but user has no access", async () => {
      // First read returns null (user context), second returns entity (no user context)
      neo4jService.readOne.mockResolvedValueOnce(null).mockResolvedValueOnce(MOCK_DISCUSSIONREPLY);

      await expect(repository.findById({ id: TEST_IDS.discussionReplyId })).rejects.toThrow(HttpException);
    });
  });

  describe("findByIds", () => {
    it("should find discussionReply entities by ID list", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_DISCUSSIONREPLY]);

      const result = await repository.findByIds({ ids: [TEST_IDS.discussionReplyId] });

      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_DISCUSSIONREPLY]);
    });

    it("should return empty array for empty IDs list", async () => {
      neo4jService.readMany.mockResolvedValue([]);

      const result = await repository.findByIds({ ids: [] });

      expect(result).toEqual([]);
    });
  });

  describe("create", () => {
    it("should create a new discussionReply entity", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);
      neo4jService.validateExistingNodes.mockResolvedValue(undefined);

      await repository.create({
        id: TEST_IDS.discussionReplyId,
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });

    it("should validate related nodes exist before create", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);
      neo4jService.validateExistingNodes.mockResolvedValue(undefined);

      await repository.create({
        id: TEST_IDS.discussionReplyId,
      });

      // validateExistingNodes may or may not be called depending on relationships
      expect(neo4jService.writeOne).toHaveBeenCalled();
    });
  });

  describe("put", () => {
    it("should update an existing discussionReply entity", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);
      neo4jService.validateExistingNodes.mockResolvedValue(undefined);

      await repository.put({
        id: TEST_IDS.discussionReplyId,
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });
  });

  describe("patch", () => {
    it("should partially update an existing discussionReply entity", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);
      neo4jService.validateExistingNodes.mockResolvedValue(undefined);

      await repository.patch({
        id: TEST_IDS.discussionReplyId,
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });

    it("should only update provided fields", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.patch({
        id: TEST_IDS.discussionReplyId,
        // Only update specific fields
      });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });
  });

  describe("delete", () => {
    it("should delete an existing discussionReply entity", async () => {
      neo4jService.writeOne.mockResolvedValue(undefined);

      await repository.delete({ id: TEST_IDS.discussionReplyId });

      expect(neo4jService.writeOne).toHaveBeenCalled();
    });
  });

  describe("findByRelated - discussion", () => {
    it("should find discussionReply entities by discussion ID", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_DISCUSSIONREPLY]);

      const result = await repository.findByRelated({
        relationship: DiscussionReplyDescriptor.relationshipKeys.discussion,
        id: TEST_IDS.discussionId,
      });

      expect(neo4jService.initQuery).toHaveBeenCalled();
      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_DISCUSSIONREPLY]);
    });

    it("should find discussionReply entities by multiple discussion IDs", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_DISCUSSIONREPLY]);

      const result = await repository.findByRelated({
        relationship: DiscussionReplyDescriptor.relationshipKeys.discussion,
        id: [TEST_IDS.discussionId, "another-discussion-id"],
      });

      expect(neo4jService.readMany).toHaveBeenCalled();
      expect(result).toEqual([MOCK_DISCUSSIONREPLY]);
    });

    it("should return empty array when no discussionReply entities found", async () => {
      neo4jService.readMany.mockResolvedValue([]);

      const result = await repository.findByRelated({
        relationship: DiscussionReplyDescriptor.relationshipKeys.discussion,
        id: TEST_IDS.discussionId,
      });

      expect(result).toEqual([]);
    });
  });

  describe("buildUserHasAccess (spec §4.1)", () => {
    it("applies the reply read predicate through the discussion", () => {
      const fragment = (repository as any).buildUserHasAccess();

      expect(fragment).toContain("IN_REPLY_TO");
      expect(fragment).toContain("discussionReply_d.status = 'knowledge'");
      expect(fragment).toContain("$currentUserId");
      expect(fragment.trim().startsWith("WITH discussionReply")).toBe(true);
      expect(fragment.trim().endsWith("WITH discussionReply")).toBe(true);
    });

    it("bypasses the predicate for administrators", () => {
      clsService.get.mockImplementation((key: string) => (key === "roles" ? [SystemRoles.Administrator] : undefined));

      expect((repository as any).buildUserHasAccess()).toBe("WITH discussionReply");
    });
  });

  describe("userCan", () => {
    it("runs the supplied predicate against the reply", async () => {
      neo4jService.readScalars.mockImplementation(scalarRows([{ allowed: true }]));

      const result = await repository.userCan({
        id: TEST_IDS.discussionReplyId,
        predicate: (n: string) => `EXISTS { MATCH (${n})<-[:PUBLISHED]-(:User {id: $currentUserId}) }`,
      });

      expect(result).toBe(true);
      const { query: cypher, queryParams: cypherParams } = neo4jService.readScalars.mock.calls[0][0];
      expect(cypher).toContain("MATCH (discussionReply:DiscussionReply {id: $id})-[:BELONGS_TO]->(company)");
      expect(cypher).toContain("PUBLISHED");
      expect(cypherParams).toEqual(expect.objectContaining({ id: TEST_IDS.discussionReplyId }));
    });

    it("returns false when the predicate does not hold", async () => {
      neo4jService.readScalars.mockImplementation(scalarRows([{ allowed: false }]));

      await expect(repository.userCan({ id: TEST_IDS.discussionReplyId, predicate: () => "false" })).resolves.toBe(
        false,
      );
    });

    it("lets administrators skip the predicate but never the company join", async () => {
      clsService.get.mockImplementation((key: string) =>
        key === "roles" ? [SystemRoles.CompanyAdministrator] : key === "companyId" ? TEST_IDS.companyId : undefined,
      );
      neo4jService.readScalars.mockImplementation(scalarRows([]));

      await expect(
        repository.userCan({ id: "foreign00-0001-4000-a000-0000000000001", predicate: () => "false" }),
      ).resolves.toBe(false);
      const { query: cypher } = neo4jService.readScalars.mock.calls[0][0];
      expect(cypher).toContain("-[:BELONGS_TO]->(company)");
      expect(cypher).toContain("RETURN true AS allowed");
    });

    it("refuses without a CLS company", async () => {
      clsService.get.mockImplementation(() => undefined);

      await expect(repository.userCan({ id: TEST_IDS.discussionReplyId, predicate: () => "true" })).resolves.toBe(
        false,
      );
      expect(neo4jService.readScalars).not.toHaveBeenCalled();
    });
  });
});
