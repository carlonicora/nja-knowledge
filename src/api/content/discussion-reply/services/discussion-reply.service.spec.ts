import { vi, describe, it, expect, beforeEach, afterEach, Mocked } from "vitest";
import { Test, TestingModule } from "@nestjs/testing";
import { ClsService } from "nestjs-cls";
import { BadRequestException, NotFoundException, ForbiddenException } from "@nestjs/common";
import { DiscussionReplyService } from "./discussion-reply.service";
import { DiscussionReplyRepository } from "../repositories/discussion-reply.repository";
import { DiscussionReplyDescriptor, DiscussionReply } from "../entities/discussion-reply";
import { AbstractService, AuditService, JsonApiService, Company } from "@carlonicora/nestjs-neo4jsonapi";
import { DiscussionRepository } from "../../discussion/repositories/discussion.repository";

describe("DiscussionReplyService", () => {
  let service: DiscussionReplyService;
  let repository: Mocked<DiscussionReplyRepository>;
  let jsonApiService: Mocked<JsonApiService>;
  let clsService: Mocked<ClsService>;
  let discussionRepository: Mocked<DiscussionRepository>;

  const TEST_IDS = {
    discussionReplyId: "discussi-0001-4000-a000-0000000000001",
    companyId: "company0-0001-4000-a000-0000000000001",
    userId: "user0000-0001-4000-a000-0000000000001",
    discussionId: "discussi-0001-4000-a000-0000000000001",
    authorId: "user0000-0001-4000-a000-0000000000001",
  };

  const MOCK_DISCUSSIONREPLY = {
    id: TEST_IDS.discussionReplyId,
    type: "discussion-replies",
    content: "test-content",
    translation: "test-translation",
    discussion: { id: TEST_IDS.discussionId },
    createdAt: new Date("2024-01-01T00:00:00.000Z"),
    updatedAt: new Date("2024-01-01T00:00:00.000Z"),
  } as DiscussionReply;

  const MOCK_JSONAPI_RESPONSE = {
    data: {
      type: "discussion-replies",
      id: TEST_IDS.discussionReplyId,
      attributes: MOCK_DISCUSSIONREPLY,
    },
  };

  const MOCK_JSONAPI_LIST_RESPONSE = {
    data: [
      {
        type: "discussion-replies",
        id: TEST_IDS.discussionReplyId,
        attributes: MOCK_DISCUSSIONREPLY,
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
      userCan: vi.fn(),
    };

    const mockDiscussionRepository = { userCan: vi.fn() };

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
        DiscussionReplyService,
        {
          provide: DiscussionReplyRepository,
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
        { provide: DiscussionRepository, useValue: mockDiscussionRepository },
      ],
    }).compile();

    service = module.get<DiscussionReplyService>(DiscussionReplyService);
    repository = module.get<DiscussionReplyRepository>(DiscussionReplyRepository) as Mocked<DiscussionReplyRepository>;
    jsonApiService = module.get<JsonApiService>(JsonApiService) as Mocked<JsonApiService>;
    clsService = module.get<ClsService>(ClsService) as Mocked<ClsService>;

    discussionRepository = module.get<DiscussionRepository>(DiscussionRepository) as Mocked<DiscussionRepository>;

    // Default CLS context
    clsService.get.mockImplementation((key: string) => {
      if (key === "userId") return TEST_IDS.userId;
      if (key === "companyId") return TEST_IDS.companyId;
      return undefined;
    });

    // Default access: the caller is the author and can read the thread.
    repository.userCan.mockResolvedValue(true);
    discussionRepository.userCan.mockResolvedValue(true);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe("find", () => {
    it("should return a list of discussionReply entities", async () => {
      repository.find.mockResolvedValue([MOCK_DISCUSSIONREPLY]);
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
    it("should return a single discussionReply entity", async () => {
      repository.findById.mockResolvedValue(MOCK_DISCUSSIONREPLY);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.findById({ id: TEST_IDS.discussionReplyId });

      expect(repository.findById).toHaveBeenCalledWith({ id: TEST_IDS.discussionReplyId });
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
    it("should create a new discussionReply entity", async () => {
      repository.create.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_DISCUSSIONREPLY);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.create({
        id: TEST_IDS.discussionReplyId,
      });

      expect(repository.create).toHaveBeenCalledWith(expect.objectContaining({ id: TEST_IDS.discussionReplyId }));
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("createFromDTO", () => {
    it("should create entity from JSON:API DTO", async () => {
      repository.create.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_DISCUSSIONREPLY);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.createFromDTO({
        data: {
          id: TEST_IDS.discussionReplyId,
          type: "discussion-replies",
          attributes: {},
          relationships: { discussion: { data: { id: TEST_IDS.discussionId, type: "discussions" } } },
        },
      });

      expect(repository.create).toHaveBeenCalled();
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("put", () => {
    it("should update an existing discussionReply entity", async () => {
      repository.put.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_DISCUSSIONREPLY);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.put({
        id: TEST_IDS.discussionReplyId,
      });

      expect(repository.put).toHaveBeenCalledWith(expect.objectContaining({ id: TEST_IDS.discussionReplyId }));
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("putFromDTO", () => {
    it("should update entity from JSON:API DTO", async () => {
      repository.put.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_DISCUSSIONREPLY);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.putFromDTO({
        data: {
          id: TEST_IDS.discussionReplyId,
          type: "discussion-replies",
          attributes: {},
          relationships: { discussion: { data: { id: TEST_IDS.discussionId, type: "discussions" } } },
        },
      });

      expect(repository.put).toHaveBeenCalled();
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("patch", () => {
    it("should partially update an existing discussionReply entity", async () => {
      repository.patch.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_DISCUSSIONREPLY);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.patch({
        id: TEST_IDS.discussionReplyId,
      });

      expect(repository.patch).toHaveBeenCalledWith(expect.objectContaining({ id: TEST_IDS.discussionReplyId }));
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("patchFromDTO", () => {
    it("should partially update entity from JSON:API DTO", async () => {
      repository.patch.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_DISCUSSIONREPLY);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.patchFromDTO({
        data: {
          id: TEST_IDS.discussionReplyId,
          type: "discussion-replies",
          attributes: {},
        },
      });

      expect(repository.patch).toHaveBeenCalled();
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("delete", () => {
    it("should delete an existing discussionReply entity", async () => {
      repository.findById.mockResolvedValue({
        ...MOCK_DISCUSSIONREPLY,
        company: { id: TEST_IDS.companyId } as Company,
      });
      repository.delete.mockResolvedValue(undefined);

      await service.delete({ id: TEST_IDS.discussionReplyId });

      expect(repository.findById).toHaveBeenCalledWith({ id: TEST_IDS.discussionReplyId });
      expect(repository.delete).toHaveBeenCalledWith({ id: TEST_IDS.discussionReplyId });
    });

    it("should throw NotFoundException when entity does not exist", async () => {
      repository.findById.mockResolvedValue(null);

      await expect(service.delete({ id: "non-existent-id" })).rejects.toThrow(NotFoundException);
      expect(repository.delete).not.toHaveBeenCalled();
    });

    it("should throw ForbiddenException when user does not have access", async () => {
      repository.findById.mockResolvedValue({
        ...MOCK_DISCUSSIONREPLY,
        company: { id: "different-company-id" } as Company,
      });

      await expect(service.delete({ id: TEST_IDS.discussionReplyId })).rejects.toThrow(ForbiddenException);
      expect(repository.delete).not.toHaveBeenCalled();
    });
  });

  describe("findByRelated - discussion", () => {
    it("should find discussionReply entities by discussion ID", async () => {
      repository.findByRelated.mockResolvedValue([MOCK_DISCUSSIONREPLY]);
      jsonApiService.buildList.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      const result = await service.findByRelated({
        relationship: DiscussionReplyDescriptor.relationshipKeys.discussion,
        id: TEST_IDS.discussionId,
        query: {},
      });

      expect(repository.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: DiscussionReplyDescriptor.relationshipKeys.discussion,
          id: TEST_IDS.discussionId,
        }),
      );
      expect(result).toEqual(MOCK_JSONAPI_LIST_RESPONSE);
    });

    it("should return empty list when no discussionReply entities found", async () => {
      repository.findByRelated.mockResolvedValue([]);
      jsonApiService.buildList.mockResolvedValue({ data: [], meta: { total: 0 } });

      const result = await service.findByRelated({
        relationship: DiscussionReplyDescriptor.relationshipKeys.discussion,
        id: TEST_IDS.discussionId,
        query: {},
      });

      expect(result).toEqual({ data: [], meta: { total: 0 } });
    });
  });

  describe("createFromDTO (spec §4.1)", () => {
    const dto = () => ({
      data: {
        id: TEST_IDS.discussionReplyId,
        type: "discussion-replies",
        attributes: { content: "hi" },
        relationships: { discussion: { data: { id: TEST_IDS.discussionId, type: "discussions" } } },
      },
    });

    it("takes the author from CLS (descriptor contextKey)", async () => {
      repository.create.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_DISCUSSIONREPLY);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await service.createFromDTO(dto());

      expect(repository.create).toHaveBeenCalledWith(expect.objectContaining({ author: TEST_IDS.userId }));
    });

    it("requires read access to the thread", async () => {
      discussionRepository.userCan.mockResolvedValue(false);

      await expect(service.createFromDTO(dto())).rejects.toThrow(ForbiddenException);
      expect(repository.create).not.toHaveBeenCalled();
    });

    it("rejects a payload without a discussion", async () => {
      await expect(
        service.createFromDTO({
          data: { id: TEST_IDS.discussionReplyId, type: "discussion-replies", attributes: {} },
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe("author-only mutations", () => {
    it("putFromDTO refuses anybody but the author", async () => {
      repository.userCan.mockResolvedValue(false);

      await expect(
        service.putFromDTO({
          data: { id: TEST_IDS.discussionReplyId, type: "discussion-replies", attributes: {} },
        }),
      ).rejects.toThrow(ForbiddenException);
      expect(repository.put).not.toHaveBeenCalled();
    });

    it("delete refuses anybody but the author", async () => {
      repository.userCan.mockResolvedValue(false);

      await expect(service.delete({ id: TEST_IDS.discussionReplyId })).rejects.toThrow(ForbiddenException);
      expect(repository.delete).not.toHaveBeenCalled();
    });

    it("checks the PUBLISHED edge of the current user", async () => {
      repository.put.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_DISCUSSIONREPLY);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await service.putFromDTO({
        data: {
          id: TEST_IDS.discussionReplyId,
          type: "discussion-replies",
          attributes: {},
          relationships: { discussion: { data: { id: TEST_IDS.discussionId, type: "discussions" } } },
        },
      });

      expect(repository.userCan.mock.calls[0][0].predicate("discussionReply")).toContain(
        "PUBLISHED]-(:User {id: $currentUserId})",
      );
    });
  });

  describe("thread and approval cannot be forged by the reply author", () => {
    const putDto = (discussionId: string, meta?: Record<string, unknown>) => ({
      data: {
        id: TEST_IDS.discussionReplyId,
        type: "discussion-replies",
        attributes: { content: "edited" },
        relationships: { discussion: { data: { id: discussionId, type: "discussions" }, meta } },
      },
    });

    it("refuses to move a reply into another discussion", async () => {
      repository.findById.mockResolvedValue(MOCK_DISCUSSIONREPLY);

      await expect(service.putFromDTO(putDto("other000-0001-4000-a000-0000000000001"))).rejects.toThrow(
        BadRequestException,
      );
      expect(repository.put).not.toHaveBeenCalled();
    });

    it("refuses a put without the discussion", async () => {
      repository.findById.mockResolvedValue(MOCK_DISCUSSIONREPLY);

      await expect(
        service.putFromDTO({
          data: { id: TEST_IDS.discussionReplyId, type: "discussion-replies", attributes: { content: "x" } },
        }),
      ).rejects.toThrow(BadRequestException);
      expect(repository.put).not.toHaveBeenCalled();
    });

    it("drops approvedReply from a put, so the author cannot approve their own reply", async () => {
      repository.put.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_DISCUSSIONREPLY);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await service.putFromDTO(putDto(TEST_IDS.discussionId, { approvedReply: true }));

      expect(repository.put).toHaveBeenCalled();
      expect(repository.put.mock.calls[0][0]).not.toHaveProperty("approvedReply");
    });

    it("drops approvedReply from a create, item-level and relationship-level", async () => {
      repository.create.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_DISCUSSIONREPLY);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await service.createFromDTO({
        data: {
          id: TEST_IDS.discussionReplyId,
          type: "discussion-replies",
          attributes: { content: "hi" },
          relationships: {
            discussion: {
              data: { id: TEST_IDS.discussionId, type: "discussions", meta: { approvedReply: true } },
              meta: { approvedReply: true },
            },
          },
        },
      });

      expect(repository.create).toHaveBeenCalled();
      expect(repository.create.mock.calls[0][0]).not.toHaveProperty("approvedReply");
    });
  });

  describe("patchFromDTO", () => {
    let patchSpy: ReturnType<typeof vi.spyOn>;

    beforeEach(() => {
      patchSpy = vi.spyOn(AbstractService.prototype, "patchFromDTO").mockResolvedValue(MOCK_JSONAPI_RESPONSE as any);
      repository.findById.mockResolvedValue(MOCK_DISCUSSIONREPLY);
    });

    afterEach(() => vi.restoreAllMocks());

    it("refuses a PATCH by a user the PUT check refuses", async () => {
      repository.userCan.mockResolvedValue(false);

      await expect(
        service.patchFromDTO({
          data: { id: TEST_IDS.discussionReplyId, type: "discussion-replies", attributes: { content: "x" } },
        }),
      ).rejects.toThrow(ForbiddenException);
      expect(patchSpy).not.toHaveBeenCalled();
    });

    it("strips approvedReply from relationship meta", async () => {
      await service.patchFromDTO({
        data: {
          id: TEST_IDS.discussionReplyId,
          type: "discussion-replies",
          attributes: { content: "x" },
          relationships: {
            discussion: {
              data: { id: TEST_IDS.discussionId, type: "discussions", meta: { approvedReply: true } },
              meta: { approvedReply: true },
            },
          },
        },
      });

      const relationship = (patchSpy.mock.calls[0][0] as any).data.relationships.discussion;
      expect(relationship.meta).not.toHaveProperty("approvedReply");
      expect(relationship.data.meta).not.toHaveProperty("approvedReply");
    });

    it("refuses a discussion change", async () => {
      await expect(
        service.patchFromDTO({
          data: {
            id: TEST_IDS.discussionReplyId,
            type: "discussion-replies",
            attributes: {},
            relationships: {
              discussion: { data: { id: "other000-0001-4000-a000-0000000000001", type: "discussions" } },
            },
          },
        }),
      ).rejects.toThrow(BadRequestException);
      expect(patchSpy).not.toHaveBeenCalled();
    });
  });
});
