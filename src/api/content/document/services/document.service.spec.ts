import { vi, describe, it, expect, beforeEach, afterEach, Mocked } from "vitest";
import { Test, TestingModule } from "@nestjs/testing";
import { ClsService } from "nestjs-cls";
import { BadRequestException, NotFoundException, ForbiddenException } from "@nestjs/common";
import { DocumentService } from "./document.service";
import { DocumentRepository } from "../repositories/document.repository";
import { DocumentDescriptor, Document } from "../entities/document";
import { getQueueToken } from "@nestjs/bullmq";
import {
  AbstractService,
  AiStatus,
  AuditService,
  ChunkService,
  ChunkerService,
  S3ClientKeyService,
  S3Service,
  WebSocketService,
  JsonApiService,
  Company,
} from "@carlonicora/nestjs-neo4jsonapi";
import { ContentStatus } from "../../../../shared";
import { KNOWLEDGE_CHUNK_QUEUE_ID } from "../../../../shared/knowledge.queues";

describe("DocumentService", () => {
  let service: DocumentService;
  let repository: Mocked<DocumentRepository>;
  let jsonApiService: Mocked<JsonApiService>;
  let clsService: Mocked<ClsService>;
  let chunkService: any;
  let chunkerService: any;
  let s3Service: any;
  let s3ClientKeys: Mocked<S3ClientKeyService>;
  let webSocketService: any;
  let chunkQueue: any;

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
    type: "documents",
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
    createdAt: new Date("2024-01-01T00:00:00.000Z"),
    updatedAt: new Date("2024-01-01T00:00:00.000Z"),
  } as Document;

  const MOCK_JSONAPI_RESPONSE = {
    data: {
      type: "documents",
      id: TEST_IDS.documentId,
      attributes: MOCK_DOCUMENT,
    },
  };

  const MOCK_JSONAPI_LIST_RESPONSE = {
    data: [
      {
        type: "documents",
        id: TEST_IDS.documentId,
        attributes: MOCK_DOCUMENT,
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
      isGlobalManager: vi.fn(),
      userIsInCommunity: vi.fn(),
      taxonomiesInCompany: vi.fn(),
      updateStatus: vi.fn(),
      updateAiStatus: vi.fn(),
      updateAiStatusForRun: vi.fn().mockResolvedValue(true),
      completeRun: vi.fn().mockResolvedValue(true),
      patchTranslations: vi.fn(),
      addEditor: vi.fn(),
    };

    const mockChunkService = { deleteChunks: vi.fn(), createChunks: vi.fn() };
    const mockChunkerService = {
      generateContentStructureFromFile: vi.fn(),
      generateContentStructureFromMarkdown: vi.fn(),
    };
    const mockS3Service = { generateSignedUrl: vi.fn() };
    const mockS3ClientKeys = { assertClientKey: vi.fn().mockResolvedValue(undefined) };
    const mockWebSocketService = { broadcast: vi.fn(), sendMessageToCompany: vi.fn().mockResolvedValue(undefined) };
    const mockChunkQueue = { add: vi.fn() };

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
        DocumentService,
        {
          provide: DocumentRepository,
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
        { provide: ChunkService, useValue: mockChunkService },
        { provide: ChunkerService, useValue: mockChunkerService },
        { provide: S3Service, useValue: mockS3Service },
        { provide: S3ClientKeyService, useValue: mockS3ClientKeys },
        { provide: WebSocketService, useValue: mockWebSocketService },
        { provide: getQueueToken(KNOWLEDGE_CHUNK_QUEUE_ID), useValue: mockChunkQueue },
      ],
    }).compile();

    service = module.get<DocumentService>(DocumentService);
    repository = module.get<DocumentRepository>(DocumentRepository) as Mocked<DocumentRepository>;
    jsonApiService = module.get<JsonApiService>(JsonApiService) as Mocked<JsonApiService>;
    clsService = module.get<ClsService>(ClsService) as Mocked<ClsService>;
    chunkService = module.get(ChunkService);
    chunkerService = module.get(ChunkerService);
    s3Service = module.get(S3Service);
    s3ClientKeys = module.get(S3ClientKeyService) as Mocked<S3ClientKeyService>;
    webSocketService = module.get(WebSocketService);
    chunkQueue = module.get(getQueueToken(KNOWLEDGE_CHUNK_QUEUE_ID));

    // Default CLS context
    clsService.get.mockImplementation((key: string) => {
      if (key === "userId") return TEST_IDS.userId;
      if (key === "companyId") return TEST_IDS.companyId;
      return undefined;
    });

    // Default access: the caller is allowed. Individual tests flip these.
    repository.userCan.mockResolvedValue(true);
    repository.userIsInCommunity.mockResolvedValue(true);
    repository.taxonomiesInCompany.mockResolvedValue(true);
    repository.isGlobalManager.mockResolvedValue(true);
    mockChunkerService.generateContentStructureFromFile.mockResolvedValue([]);
    mockChunkService.createChunks.mockResolvedValue([]);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe("find", () => {
    it("should return a list of document entities", async () => {
      repository.find.mockResolvedValue([MOCK_DOCUMENT]);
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
    it("should return a single document entity", async () => {
      repository.findById.mockResolvedValue(MOCK_DOCUMENT);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.findById({ id: TEST_IDS.documentId });

      expect(repository.findById).toHaveBeenCalledWith({ id: TEST_IDS.documentId });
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
    it("should create a new document entity", async () => {
      repository.create.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_DOCUMENT);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.create({
        id: TEST_IDS.documentId,
      });

      expect(repository.create).toHaveBeenCalledWith(expect.objectContaining({ id: TEST_IDS.documentId }));
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("createFromDTO", () => {
    it("should create entity from JSON:API DTO", async () => {
      repository.create.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_DOCUMENT);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.createFromDTO({
        data: {
          id: TEST_IDS.documentId,
          type: "documents",
          attributes: {},
          relationships: {
            communityofexpertise: {
              data: { id: TEST_IDS.communityOfExpertiseId, type: "communities-of-expertise" },
            },
          },
        },
      });

      expect(repository.create).toHaveBeenCalled();
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("put", () => {
    it("should update an existing document entity", async () => {
      repository.put.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_DOCUMENT);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.put({
        id: TEST_IDS.documentId,
      });

      expect(repository.put).toHaveBeenCalledWith(expect.objectContaining({ id: TEST_IDS.documentId }));
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("putFromDTO", () => {
    it("should update entity from JSON:API DTO", async () => {
      repository.put.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_DOCUMENT);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.putFromDTO({
        data: {
          id: TEST_IDS.documentId,
          type: "documents",
          attributes: {},
        },
      });

      expect(repository.put).toHaveBeenCalled();
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("patch", () => {
    it("should partially update an existing document entity", async () => {
      repository.patch.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_DOCUMENT);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.patch({
        id: TEST_IDS.documentId,
      });

      expect(repository.patch).toHaveBeenCalledWith(expect.objectContaining({ id: TEST_IDS.documentId }));
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("patchFromDTO", () => {
    it("should partially update entity from JSON:API DTO", async () => {
      repository.patch.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_DOCUMENT);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.patchFromDTO({
        data: {
          id: TEST_IDS.documentId,
          type: "documents",
          attributes: {},
        },
      });

      expect(repository.patch).toHaveBeenCalled();
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("delete", () => {
    it("should delete an existing document entity", async () => {
      repository.findById.mockResolvedValue({
        ...MOCK_DOCUMENT,
        company: { id: TEST_IDS.companyId } as Company,
      });
      repository.delete.mockResolvedValue(undefined);

      await service.delete({ id: TEST_IDS.documentId });

      expect(repository.findById).toHaveBeenCalledWith({ id: TEST_IDS.documentId });
      expect(repository.delete).toHaveBeenCalledWith({ id: TEST_IDS.documentId });
    });

    it("should throw NotFoundException when entity does not exist", async () => {
      repository.findById.mockResolvedValue(null);

      await expect(service.delete({ id: "non-existent-id" })).rejects.toThrow(NotFoundException);
      expect(repository.delete).not.toHaveBeenCalled();
    });

    it("should throw ForbiddenException when user does not have access", async () => {
      repository.findById.mockResolvedValue({
        ...MOCK_DOCUMENT,
        company: { id: "different-company-id" } as Company,
      });

      await expect(service.delete({ id: TEST_IDS.documentId })).rejects.toThrow(ForbiddenException);
      expect(repository.delete).not.toHaveBeenCalled();
    });
  });

  describe("findByRelated - communityOfExpertise", () => {
    it("should find document entities by communityOfExpertise ID", async () => {
      repository.findByRelated.mockResolvedValue([MOCK_DOCUMENT]);
      jsonApiService.buildList.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      const result = await service.findByRelated({
        relationship: DocumentDescriptor.relationshipKeys.communityOfExpertise,
        id: TEST_IDS.communityOfExpertiseId,
        query: {},
      });

      expect(repository.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: DocumentDescriptor.relationshipKeys.communityOfExpertise,
          id: TEST_IDS.communityOfExpertiseId,
        }),
      );
      expect(result).toEqual(MOCK_JSONAPI_LIST_RESPONSE);
    });

    it("should return empty list when no document entities found", async () => {
      repository.findByRelated.mockResolvedValue([]);
      jsonApiService.buildList.mockResolvedValue({ data: [], meta: { total: 0 } });

      const result = await service.findByRelated({
        relationship: DocumentDescriptor.relationshipKeys.communityOfExpertise,
        id: TEST_IDS.communityOfExpertiseId,
        query: {},
      });

      expect(result).toEqual({ data: [], meta: { total: 0 } });
    });
  });

  describe("findByRelated - taxonomy", () => {
    it("should find document entities by taxonomy ID", async () => {
      repository.findByRelated.mockResolvedValue([MOCK_DOCUMENT]);
      jsonApiService.buildList.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      const result = await service.findByRelated({
        relationship: DocumentDescriptor.relationshipKeys.taxonomy,
        id: TEST_IDS.taxonomyId,
        query: {},
      });

      expect(repository.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: DocumentDescriptor.relationshipKeys.taxonomy,
          id: TEST_IDS.taxonomyId,
        }),
      );
      expect(result).toEqual(MOCK_JSONAPI_LIST_RESPONSE);
    });

    it("should return empty list when no document entities found", async () => {
      repository.findByRelated.mockResolvedValue([]);
      jsonApiService.buildList.mockResolvedValue({ data: [], meta: { total: 0 } });

      const result = await service.findByRelated({
        relationship: DocumentDescriptor.relationshipKeys.taxonomy,
        id: TEST_IDS.taxonomyId,
        query: {},
      });

      expect(result).toEqual({ data: [], meta: { total: 0 } });
    });
  });

  describe("findByRelated - editor", () => {
    it("should find document entities by editor ID", async () => {
      repository.findByRelated.mockResolvedValue([MOCK_DOCUMENT]);
      jsonApiService.buildList.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      const result = await service.findByRelated({
        relationship: DocumentDescriptor.relationshipKeys.editor,
        id: TEST_IDS.editorId,
        query: {},
      });

      expect(repository.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: DocumentDescriptor.relationshipKeys.editor,
          id: TEST_IDS.editorId,
        }),
      );
      expect(result).toEqual(MOCK_JSONAPI_LIST_RESPONSE);
    });

    it("should return empty list when no document entities found", async () => {
      repository.findByRelated.mockResolvedValue([]);
      jsonApiService.buildList.mockResolvedValue({ data: [], meta: { total: 0 } });

      const result = await service.findByRelated({
        relationship: DocumentDescriptor.relationshipKeys.editor,
        id: TEST_IDS.editorId,
        query: {},
      });

      expect(result).toEqual({ data: [], meta: { total: 0 } });
    });
  });

  // Relationship endpoints are content edits: the same guard as PUT/DELETE.
  describe("relationship guards", () => {
    it("should refuse addToRelationshipFromDTO when the caller cannot edit", async () => {
      repository.userCan.mockResolvedValue(false);

      await expect(
        service.addToRelationshipFromDTO({
          id: TEST_IDS.documentId,
          relationship: DocumentDescriptor.relationshipKeys.taxonomy,
          data: [{ id: TEST_IDS.documentId, type: "documents" }],
        }),
      ).rejects.toThrow(ForbiddenException);
      expect(repository.addToRelationship).not.toHaveBeenCalled();
    });

    it("should refuse removeFromRelationshipFromDTO when the caller cannot edit", async () => {
      repository.userCan.mockResolvedValue(false);

      await expect(
        service.removeFromRelationshipFromDTO({
          id: TEST_IDS.documentId,
          relationship: DocumentDescriptor.relationshipKeys.taxonomy,
          data: [{ id: TEST_IDS.documentId, type: "documents" }],
        }),
      ).rejects.toThrow(ForbiddenException);
      expect(repository.removeFromRelationship).not.toHaveBeenCalled();
    });
  });

  describe("addToRelationshipFromDTO - taxonomy", () => {
    it("should add taxonomy items to document", async () => {
      repository.addToRelationship.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_DOCUMENT);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.addToRelationshipFromDTO({
        id: TEST_IDS.documentId,
        relationship: DocumentDescriptor.relationshipKeys.taxonomy,
        data: [{ id: TEST_IDS.taxonomyId, type: "taxonomy" }],
      });

      expect(repository.addToRelationship).toHaveBeenCalledWith(
        expect.objectContaining({
          id: TEST_IDS.documentId,
          relationship: DocumentDescriptor.relationshipKeys.taxonomy,
        }),
      );
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("addToRelationshipFromDTO - editor", () => {
    it("should add editor items to document", async () => {
      repository.addToRelationship.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_DOCUMENT);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.addToRelationshipFromDTO({
        id: TEST_IDS.documentId,
        relationship: DocumentDescriptor.relationshipKeys.editor,
        data: [{ id: TEST_IDS.editorId, type: "user" }],
      });

      expect(repository.addToRelationship).toHaveBeenCalledWith(
        expect.objectContaining({
          id: TEST_IDS.documentId,
          relationship: DocumentDescriptor.relationshipKeys.editor,
        }),
      );
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("removeFromRelationshipFromDTO - taxonomy", () => {
    it("should remove taxonomy items from document", async () => {
      repository.removeFromRelationship.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_DOCUMENT);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.removeFromRelationshipFromDTO({
        id: TEST_IDS.documentId,
        relationship: DocumentDescriptor.relationshipKeys.taxonomy,
        data: [{ id: TEST_IDS.taxonomyId, type: "taxonomy" }],
      });

      expect(repository.removeFromRelationship).toHaveBeenCalledWith(
        expect.objectContaining({
          id: TEST_IDS.documentId,
          relationship: DocumentDescriptor.relationshipKeys.taxonomy,
          itemIds: [TEST_IDS.taxonomyId],
        }),
      );
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("removeFromRelationshipFromDTO - editor", () => {
    it("should remove editor items from document", async () => {
      repository.removeFromRelationship.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_DOCUMENT);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.removeFromRelationshipFromDTO({
        id: TEST_IDS.documentId,
        relationship: DocumentDescriptor.relationshipKeys.editor,
        data: [{ id: TEST_IDS.editorId, type: "user" }],
      });

      expect(repository.removeFromRelationship).toHaveBeenCalledWith(
        expect.objectContaining({
          id: TEST_IDS.documentId,
          relationship: DocumentDescriptor.relationshipKeys.editor,
          itemIds: [TEST_IDS.editorId],
        }),
      );
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("createFromDTO (spec §5.2)", () => {
    const dto = () => ({
      data: {
        id: TEST_IDS.documentId,
        type: "documents",
        attributes: { status: "knowledge", aiStatus: "completed" },
        relationships: {
          communityofexpertise: {
            data: { id: TEST_IDS.communityOfExpertiseId, type: "communities-of-expertise" },
          },
        },
      },
    });

    it("forces status=cluster, aiStatus=pending and takes the author from CLS", async () => {
      repository.create.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_DOCUMENT);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await service.createFromDTO(dto());

      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          status: ContentStatus.cluster,
          aiStatus: AiStatus.Pending,
          author: TEST_IDS.userId,
        }),
      );
    });

    it("defaults the language to the caller's, falling back to en", async () => {
      repository.create.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_DOCUMENT);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await service.createFromDTO(dto());

      expect(repository.create).toHaveBeenCalledWith(expect.objectContaining({ language: "en" }));
    });

    it("rejects a payload without a community of expertise", async () => {
      await expect(
        service.createFromDTO({ data: { id: TEST_IDS.documentId, type: "documents", attributes: {} } }),
      ).rejects.toThrow(BadRequestException);
      expect(repository.create).not.toHaveBeenCalled();
    });

    it("refuses a caller who does not belong to the community of expertise", async () => {
      repository.userIsInCommunity.mockResolvedValue(false);

      await expect(service.createFromDTO(dto())).rejects.toThrow(ForbiddenException);
      expect(repository.create).not.toHaveBeenCalled();
    });
  });

  describe("putFromDTO (spec §5.2)", () => {
    const dto = () => ({
      data: {
        id: TEST_IDS.documentId,
        type: "documents",
        attributes: { name: "new", status: "knowledge", aiStatus: "completed" },
      },
    });

    it("keeps the stored status and aiStatus — they move only through propose/approve/reject", async () => {
      repository.put.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue({ ...MOCK_DOCUMENT, status: ContentStatus.cluster, aiStatus: "pending" });
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await service.putFromDTO(dto());

      expect(repository.put).toHaveBeenCalledWith(
        expect.objectContaining({ status: ContentStatus.cluster, aiStatus: "pending" }),
      );
    });

    it("records the caller as an editor", async () => {
      repository.put.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_DOCUMENT);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await service.putFromDTO(dto());

      expect(repository.addEditor).toHaveBeenCalledWith({ id: TEST_IDS.documentId, userId: TEST_IDS.userId });
    });

    it("refuses a caller who cannot edit", async () => {
      repository.userCan.mockResolvedValue(false);

      await expect(service.putFromDTO(dto())).rejects.toThrow(ForbiddenException);
      expect(repository.put).not.toHaveBeenCalled();
    });
  });

  describe("delete", () => {
    it("refuses a caller who cannot edit", async () => {
      repository.userCan.mockResolvedValue(false);

      await expect(service.delete({ id: TEST_IDS.documentId })).rejects.toThrow(ForbiddenException);
      expect(repository.delete).not.toHaveBeenCalled();
    });
  });

  describe("editorial workflow (spec §5.2)", () => {
    beforeEach(() => {
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);
    });

    it("propose moves cluster → proposed", async () => {
      repository.findById.mockResolvedValue({ ...MOCK_DOCUMENT, status: ContentStatus.cluster });

      await service.propose({ id: TEST_IDS.documentId });

      expect(repository.updateStatus).toHaveBeenCalledWith({
        id: TEST_IDS.documentId,
        status: ContentStatus.proposed,
      });
    });

    it("propose refuses a caller who cannot edit", async () => {
      repository.userCan.mockResolvedValue(false);

      await expect(service.propose({ id: TEST_IDS.documentId })).rejects.toThrow(ForbiddenException);
      expect(repository.updateStatus).not.toHaveBeenCalled();
    });

    it("propose rejects an illegal transition", async () => {
      repository.findById.mockResolvedValue({ ...MOCK_DOCUMENT, status: ContentStatus.knowledge });

      await expect(service.propose({ id: TEST_IDS.documentId })).rejects.toThrow(BadRequestException);
    });

    it("approve moves proposed → knowledge", async () => {
      repository.findById.mockResolvedValue({ ...MOCK_DOCUMENT, status: ContentStatus.proposed });

      await service.approve({ id: TEST_IDS.documentId });

      expect(repository.updateStatus).toHaveBeenCalledWith({
        id: TEST_IDS.documentId,
        status: ContentStatus.knowledge,
      });
    });

    it("approve is refused to a non global manager", async () => {
      repository.isGlobalManager.mockResolvedValue(false);

      await expect(service.approve({ id: TEST_IDS.documentId })).rejects.toThrow(ForbiddenException);
      expect(repository.updateStatus).not.toHaveBeenCalled();
    });

    it("reject moves knowledge → cluster", async () => {
      repository.findById.mockResolvedValue({ ...MOCK_DOCUMENT, status: ContentStatus.knowledge });

      await service.reject({ id: TEST_IDS.documentId });

      expect(repository.updateStatus).toHaveBeenCalledWith({
        id: TEST_IDS.documentId,
        status: ContentStatus.cluster,
      });
    });

    it("reject is refused to a non global manager", async () => {
      repository.isGlobalManager.mockResolvedValue(false);

      await expect(service.reject({ id: TEST_IDS.documentId })).rejects.toThrow(ForbiddenException);
    });
  });

  describe("patchTranslations (spec §6)", () => {
    it("merges one language into the stored JSON maps", async () => {
      repository.findById.mockResolvedValue({
        ...MOCK_DOCUMENT,
        translation: undefined,
        abstractTranslation: undefined,
        tldrTranslation: undefined,
      });
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await service.patchTranslations({
        id: TEST_IDS.documentId,
        language: "it",
        fields: { name: "Ciao", tldr: "breve" },
      });

      expect(repository.patchTranslations).toHaveBeenCalledWith({
        id: TEST_IDS.documentId,
        translation: JSON.stringify({ it: { name: "Ciao" } }),
        abstractTranslation: JSON.stringify({}),
        tldrTranslation: JSON.stringify({ it: "breve" }),
      });
    });

    it("refuses a caller who cannot edit", async () => {
      repository.userCan.mockResolvedValue(false);

      await expect(service.patchTranslations({ id: TEST_IDS.documentId, language: "it", fields: {} })).rejects.toThrow(
        ForbiddenException,
      );
    });
  });

  describe("updateAiStatus", () => {
    it("persists the status and broadcasts it (C6 vocabulary)", async () => {
      await service.updateAiStatus({ id: TEST_IDS.documentId, aiStatus: AiStatus.Summarising });

      expect(repository.updateAiStatus).toHaveBeenCalledWith({
        id: TEST_IDS.documentId,
        aiStatus: AiStatus.Summarising,
      });
      expect(webSocketService.sendMessageToCompany).toHaveBeenCalledWith(TEST_IDS.companyId, "graph_creation", {
        type: "document",
        id: TEST_IDS.documentId,
        aiStatus: "summarising",
      });
    });
  });

  describe("summarise worker run writes", () => {
    it("startProcessingRun writes Summarising with the start mark for the run, then sends the event without waiting", async () => {
      webSocketService.sendMessageToCompany.mockReturnValue(new Promise(() => undefined));

      await expect(service.startProcessingRun({ id: TEST_IDS.documentId, runToken: "token-1" })).resolves.toBe(true);

      expect(repository.updateAiStatusForRun).toHaveBeenCalledWith({
        id: TEST_IDS.documentId,
        runToken: "token-1",
        aiStatus: AiStatus.Summarising,
        markStarted: true,
      });
      expect(webSocketService.sendMessageToCompany).toHaveBeenCalledWith(TEST_IDS.companyId, "graph_creation", {
        type: "document",
        id: TEST_IDS.documentId,
        aiStatus: "summarising",
      });
    });

    it("completeProcessingRun stores abstract, tl;dr and Completed in one run write", async () => {
      await expect(
        service.completeProcessingRun({ id: TEST_IDS.documentId, runToken: "token-1", abstract: "a", tldr: "t" }),
      ).resolves.toBe(true);

      expect(repository.completeRun).toHaveBeenCalledWith({
        id: TEST_IDS.documentId,
        runToken: "token-1",
        abstract: "a",
        tldr: "t",
        aiStatus: AiStatus.Completed,
      });
      expect(webSocketService.sendMessageToCompany).toHaveBeenCalledWith(
        TEST_IDS.companyId,
        "graph_creation",
        expect.objectContaining({ aiStatus: "completed" }),
      );
    });

    it("failProcessingRun writes Failed for the run", async () => {
      await expect(service.failProcessingRun({ id: TEST_IDS.documentId, runToken: "token-1" })).resolves.toBe(true);

      expect(repository.updateAiStatusForRun).toHaveBeenCalledWith({
        id: TEST_IDS.documentId,
        runToken: "token-1",
        aiStatus: AiStatus.Failed,
      });
      expect(webSocketService.sendMessageToCompany).toHaveBeenCalledWith(
        TEST_IDS.companyId,
        "graph_creation",
        expect.objectContaining({ aiStatus: "failed" }),
      );
    });

    it("sends no event when the run was superseded (nothing written)", async () => {
      repository.updateAiStatusForRun.mockResolvedValue(false);
      repository.completeRun.mockResolvedValue(false);

      await expect(service.startProcessingRun({ id: TEST_IDS.documentId, runToken: "stale" })).resolves.toBe(false);
      await expect(
        service.completeProcessingRun({ id: TEST_IDS.documentId, runToken: "stale", abstract: "a", tldr: "t" }),
      ).resolves.toBe(false);
      await expect(service.failProcessingRun({ id: TEST_IDS.documentId, runToken: "stale" })).resolves.toBe(false);

      expect(webSocketService.sendMessageToCompany).not.toHaveBeenCalled();
    });

    it("emits nothing without a CLS company", async () => {
      clsService.get.mockImplementation(() => undefined);

      await service.failProcessingRun({ id: TEST_IDS.documentId, runToken: "token-1" });

      expect(webSocketService.sendMessageToCompany).not.toHaveBeenCalled();
      expect(webSocketService.broadcast).not.toHaveBeenCalled();
    });
  });

  describe("queueForProcessing (spec §7)", () => {
    it("clears the old chunks, re-chunks and queues every chunk", async () => {
      repository.findById.mockResolvedValue(MOCK_DOCUMENT);
      s3Service.generateSignedUrl.mockResolvedValue("https://signed");
      chunkerService.generateContentStructureFromFile.mockResolvedValue([{}]);
      chunkService.createChunks.mockResolvedValue([{ id: "chunk-1" }, { id: "chunk-2" }]);

      await service.queueForProcessing({ id: TEST_IDS.documentId });

      expect(repository.updateAiStatus).toHaveBeenCalledWith({
        id: TEST_IDS.documentId,
        aiStatus: AiStatus.InProgress,
      });
      expect(chunkService.deleteChunks).toHaveBeenCalledWith({
        id: TEST_IDS.documentId,
        nodeType: "Document",
      });
      expect(chunkQueue.add).toHaveBeenCalledTimes(2);
      expect(chunkQueue.add).toHaveBeenCalledWith(
        "process_chunk",
        expect.objectContaining({
          chunkId: "chunk-1",
          contentId: TEST_IDS.documentId,
          contentType: "Document",
          language: MOCK_DOCUMENT.language,
        }),
      );
    });

    it("does nothing when there is no body to chunk", async () => {
      repository.findById.mockResolvedValue({ ...MOCK_DOCUMENT, url: undefined });

      await service.queueForProcessing({ id: TEST_IDS.documentId });

      expect(chunkService.deleteChunks).not.toHaveBeenCalled();
      expect(chunkQueue.add).not.toHaveBeenCalled();
    });
  });

  describe("tenant and community boundaries", () => {
    const FOREIGN = "foreign00-0001-4000-a000-0000000000001";
    const createDto = (taxonomyIds: string[] = []) => ({
      data: {
        id: TEST_IDS.documentId,
        type: "documents",
        attributes: { name: "n", url: "companies/company0-0001-4000-a000-0000000000001/documents/d1/d1.1.pdf" },
        relationships: {
          communityofexpertise: { data: { id: TEST_IDS.communityOfExpertiseId, type: "communities-of-expertise" } },
          taxonomies: { data: taxonomyIds.map((id) => ({ id, type: "taxonomies" })) },
        },
      },
    });
    const putDto = (communityId: string, taxonomyIds: string[] = []) => ({
      data: {
        id: TEST_IDS.documentId,
        type: "documents",
        attributes: { name: "n" },
        relationships: {
          communityofexpertise: { data: { id: communityId, type: "communities-of-expertise" } },
          taxonomies: { data: taxonomyIds.map((id) => ({ id, type: "taxonomies" })) },
        },
      },
    });

    it("create refuses another company's taxonomy before writing", async () => {
      repository.taxonomiesInCompany.mockResolvedValue(false);

      await expect(service.createFromDTO(createDto([FOREIGN]))).rejects.toThrow(ForbiddenException);
      expect(repository.taxonomiesInCompany).toHaveBeenCalledWith({ ids: [FOREIGN] });
      expect(repository.create).not.toHaveBeenCalled();
    });

    it("put refuses another company's taxonomy before writing", async () => {
      repository.findById.mockResolvedValue({
        ...MOCK_DOCUMENT,
        communityOfExpertise: { id: TEST_IDS.communityOfExpertiseId },
      } as any);
      repository.taxonomiesInCompany.mockResolvedValue(false);

      await expect(service.putFromDTO(putDto(TEST_IDS.communityOfExpertiseId, [FOREIGN]))).rejects.toThrow(
        ForbiddenException,
      );
      expect(repository.put).not.toHaveBeenCalled();
    });

    it("put refuses moving the content into a community the caller does not belong to", async () => {
      repository.findById.mockResolvedValue({
        ...MOCK_DOCUMENT,
        communityOfExpertise: { id: TEST_IDS.communityOfExpertiseId },
      } as any);
      repository.userIsInCommunity.mockResolvedValue(false);

      await expect(service.putFromDTO(putDto(FOREIGN))).rejects.toThrow(ForbiddenException);
      expect(repository.userIsInCommunity).toHaveBeenCalledWith({ communityOfExpertiseId: FOREIGN });
      expect(repository.put).not.toHaveBeenCalled();
    });

    it("put keeps an unchanged community without a membership check (experts may edit in place)", async () => {
      repository.put.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue({
        ...MOCK_DOCUMENT,
        communityOfExpertise: { id: TEST_IDS.communityOfExpertiseId },
      } as any);
      repository.userIsInCommunity.mockResolvedValue(false);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await service.putFromDTO(putDto(TEST_IDS.communityOfExpertiseId));

      expect(repository.userIsInCommunity).not.toHaveBeenCalled();
      expect(repository.put).toHaveBeenCalled();
    });

    it("never broadcasts the AI status to every tenant", async () => {
      await service.updateAiStatus({ id: TEST_IDS.documentId, aiStatus: AiStatus.Completed });

      expect(webSocketService.broadcast).not.toHaveBeenCalled();
    });

    it("emits no AI status without a CLS company", async () => {
      clsService.get.mockImplementation(() => undefined);

      await service.updateAiStatus({ id: TEST_IDS.documentId, aiStatus: AiStatus.Completed });

      expect(webSocketService.sendMessageToCompany).not.toHaveBeenCalled();
      expect(webSocketService.broadcast).not.toHaveBeenCalled();
    });
  });

  describe("S3 key of the uploaded file (url)", () => {
    const OWN_KEY = "companies/company0-0001-4000-a000-0000000000001/documents/d1/d1.1.pdf";
    const FOREIGN_KEY = "companies/foreign00-0001-4000-a000-0000000000001/documents/d9/d9.1.pdf";
    const dto = (url: string) => ({
      data: {
        id: TEST_IDS.documentId,
        type: "documents",
        attributes: { name: "n", url },
        relationships: {
          communityofexpertise: { data: { id: TEST_IDS.communityOfExpertiseId, type: "communities-of-expertise" } },
        },
      },
    });

    it("create checks the key against the caller's documents folder", async () => {
      repository.create.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_DOCUMENT);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await service.createFromDTO(dto(OWN_KEY));

      expect(s3ClientKeys.assertClientKey).toHaveBeenCalledWith({ key: OWN_KEY, folder: "documents" });
    });

    it("create refuses another company's key before the row exists", async () => {
      s3ClientKeys.assertClientKey.mockRejectedValue(new ForbiddenException("You cannot reference this file."));

      await expect(service.createFromDTO(dto(FOREIGN_KEY))).rejects.toThrow(ForbiddenException);
      expect(repository.create).not.toHaveBeenCalled();
      expect(s3Service.generateSignedUrl).not.toHaveBeenCalled();
    });

    it("put refuses a new key outside the caller's documents folder before writing", async () => {
      repository.findById.mockResolvedValue({ ...MOCK_DOCUMENT, url: OWN_KEY });
      s3ClientKeys.assertClientKey.mockRejectedValue(new ForbiddenException("You cannot reference this file."));

      await expect(service.putFromDTO(dto(FOREIGN_KEY))).rejects.toThrow(ForbiddenException);
      expect(s3ClientKeys.assertClientKey).toHaveBeenCalledWith({ key: FOREIGN_KEY, folder: "documents" });
      expect(repository.put).not.toHaveBeenCalled();
      expect(s3Service.generateSignedUrl).not.toHaveBeenCalled();
    });

    it("put does not re-check an unchanged key", async () => {
      repository.put.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue({ ...MOCK_DOCUMENT, url: OWN_KEY });
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await service.putFromDTO(dto(OWN_KEY));

      expect(s3ClientKeys.assertClientKey).not.toHaveBeenCalled();
      expect(repository.put).toHaveBeenCalled();
    });
  });

  describe("patchFromDTO", () => {
    let patchSpy: ReturnType<typeof vi.spyOn>;
    let queueSpy: ReturnType<typeof vi.spyOn>;

    beforeEach(() => {
      patchSpy = vi.spyOn(AbstractService.prototype, "patchFromDTO").mockResolvedValue(MOCK_JSONAPI_RESPONSE as any);
      queueSpy = vi.spyOn(service, "queueForProcessing").mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_DOCUMENT);
    });

    afterEach(() => vi.restoreAllMocks());

    const patchDto = (attributes: Record<string, unknown>) => ({
      data: { id: TEST_IDS.documentId, type: "documents", attributes },
    });

    it("refuses a PATCH by a user the PUT check refuses", async () => {
      repository.userCan.mockResolvedValue(false);

      await expect(service.patchFromDTO(patchDto({ name: "x" }))).rejects.toThrow(ForbiddenException);
      expect(patchSpy).not.toHaveBeenCalled();
    });

    it("drops status and aiStatus from a PATCH body", async () => {
      await service.patchFromDTO(patchDto({ title: "x", status: "published", aiStatus: "done" }));

      const received = (patchSpy.mock.calls[0][0] as any).data.attributes;
      expect(received).not.toHaveProperty("status");
      expect(received).not.toHaveProperty("aiStatus");
      expect(received.title).toBe("x");
    });

    it("skips the processing queue when the triggering field is absent", async () => {
      await service.patchFromDTO(patchDto({ name: "x" }));

      expect(patchSpy).toHaveBeenCalled();
      expect(queueSpy).not.toHaveBeenCalled();
    });

    it("re-queues processing when url changes", async () => {
      await service.patchFromDTO(patchDto({ url: "changed-url" }));

      expect(queueSpy).toHaveBeenCalledTimes(1);
      expect(queueSpy).toHaveBeenCalledWith({ id: TEST_IDS.documentId });
    });

    it("refuses a url outside the caller's folder", async () => {
      s3ClientKeys.assertClientKey.mockRejectedValue(new ForbiddenException("You cannot reference this file."));

      await expect(service.patchFromDTO(patchDto({ url: "foreign-key" }))).rejects.toThrow(ForbiddenException);
      expect(s3ClientKeys.assertClientKey).toHaveBeenCalledWith({ key: "foreign-key", folder: "documents" });
      expect(patchSpy).not.toHaveBeenCalled();
    });
  });
});
