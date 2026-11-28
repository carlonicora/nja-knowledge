import { vi, describe, it, expect, beforeEach } from "vitest";
import { Test, TestingModule } from "@nestjs/testing";
import { JwtAuthGuard } from "@carlonicora/nestjs-neo4jsonapi";
import type { FastifyReply } from "fastify";
import { ContentExtensionService } from "../services/content-extension.service";
import {
  buildContentExtensionController,
  type ContentExtensionControllerHandlers,
} from "./content-extension.controller";

const ContentExtensionController = buildContentExtensionController();

describe("ContentExtensionController", () => {
  let controller: ContentExtensionControllerHandlers;
  let contentExtensionService: any;

  const mockReply = { send: vi.fn() } as unknown as FastifyReply;

  beforeEach(async () => {
    const mockService = {
      findByTaxonomy: vi.fn().mockResolvedValue({ data: [] }),
      findForUserFeed: vi.fn().mockResolvedValue({ data: [] }),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [ContentExtensionController],
      providers: [{ provide: ContentExtensionService, useValue: mockService }],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get(ContentExtensionController);
    contentExtensionService = module.get(ContentExtensionService);
    vi.clearAllMocks();
    contentExtensionService.findByTaxonomy.mockResolvedValue({ data: [] });
    contentExtensionService.findForUserFeed.mockResolvedValue({ data: [] });
  });

  it("GET taxonomies/:taxonomyId/contents delegates to the service", async () => {
    await controller.findByTaxonomy(mockReply, "taxonomy-0001", {}, "term", undefined, "updatedAt");

    expect(contentExtensionService.findByTaxonomy).toHaveBeenCalledWith(
      expect.objectContaining({ taxonomyId: "taxonomy-0001", term: "term", sort: "updatedAt" }),
    );
    expect(mockReply.send).toHaveBeenCalledWith({ data: [] });
  });

  it("GET contents/feed delegates to the service", async () => {
    await controller.findForUserFeed(mockReply, {});

    expect(contentExtensionService.findForUserFeed).toHaveBeenCalled();
    expect(mockReply.send).toHaveBeenCalledWith({ data: [] });
  });
});
