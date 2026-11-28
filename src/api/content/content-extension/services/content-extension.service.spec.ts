import { vi, describe, it, expect, beforeAll, beforeEach } from "vitest";
import { BadRequestException } from "@nestjs/common";
import { Test, TestingModule } from "@nestjs/testing";
import { ClsService } from "nestjs-cls";
import { contentMeta, JsonApiService, modelRegistry } from "@carlonicora/nestjs-neo4jsonapi";
import { ContentExtensionRepository } from "../repositories/content-extension.repository";
import { ContentExtensionService } from "./content-extension.service";

describe("ContentExtensionService", () => {
  let service: ContentExtensionService;
  let repository: any;
  let jsonApiService: any;

  beforeAll(() => {
    modelRegistry.register({ ...contentMeta, serialiser: class {} } as any);
  });

  beforeEach(async () => {
    const mockRepository = {
      findByTaxonomy: vi.fn().mockResolvedValue([]),
      findForUserFeed: vi.fn().mockResolvedValue([]),
    };
    const mockJsonApiService = { buildList: vi.fn().mockReturnValue({ data: [] }) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ContentExtensionService,
        { provide: ContentExtensionRepository, useValue: mockRepository },
        { provide: JsonApiService, useValue: mockJsonApiService },
        { provide: ClsService, useValue: { get: vi.fn() } },
      ],
    }).compile();

    service = module.get(ContentExtensionService);
    repository = module.get(ContentExtensionRepository);
    jsonApiService = module.get(JsonApiService);
  });

  it("findByTaxonomy passes the cursor and builds a JSON:API list", async () => {
    const result = await service.findByTaxonomy({ taxonomyId: "taxonomy-0001", query: {}, term: "x" });

    expect(repository.findByTaxonomy).toHaveBeenCalledWith(
      expect.objectContaining({ taxonomyId: "taxonomy-0001", term: "x", cursor: expect.anything() }),
    );
    expect(jsonApiService.buildList).toHaveBeenCalled();
    expect(result).toEqual({ data: [] });
  });

  it("findByTaxonomy hands the repository no sort when none is requested", async () => {
    await service.findByTaxonomy({ taxonomyId: "taxonomy-0001", query: {} });

    expect(repository.findByTaxonomy).toHaveBeenCalledWith(expect.objectContaining({ orderByFields: undefined }));
  });

  it("findByTaxonomy validates the JSON:API sort into sort criteria", async () => {
    await service.findByTaxonomy({ taxonomyId: "taxonomy-0001", query: {}, sort: "-createdAt,name" });

    expect(repository.findByTaxonomy).toHaveBeenCalledWith(
      expect.objectContaining({
        orderByFields: [
          { field: "createdAt", direction: "desc" },
          { field: "name", direction: "asc" },
        ],
      }),
    );
  });

  it("findByTaxonomy answers 400 for a sort field outside the allow-list", async () => {
    await expect(
      service.findByTaxonomy({ taxonomyId: "taxonomy-0001", query: {}, sort: "name; MATCH (n) DETACH DELETE n" }),
    ).rejects.toThrow(BadRequestException);
    await expect(service.findByTaxonomy({ taxonomyId: "taxonomy-0001", query: {}, sort: "status" })).rejects.toThrow(
      BadRequestException,
    );
    expect(repository.findByTaxonomy).not.toHaveBeenCalled();
  });

  it("findForUserFeed passes the cursor and builds a JSON:API list", async () => {
    await service.findForUserFeed({ query: {} });

    expect(repository.findForUserFeed).toHaveBeenCalledWith(expect.objectContaining({ cursor: expect.anything() }));
    expect(jsonApiService.buildList).toHaveBeenCalled();
  });
});
