import { vi, describe, it, expect, beforeAll, beforeEach } from "vitest";
import { Test, TestingModule } from "@nestjs/testing";
import {
  ContentCypherService,
  contentMeta,
  modelRegistry,
  Neo4jService,
  SecurityService,
} from "@carlonicora/nestjs-neo4jsonapi";
import { ClsService } from "nestjs-cls";
import { ContentExtensionRepository } from "./content-extension.repository";

describe("ContentExtensionRepository", () => {
  let repository: ContentExtensionRepository;
  let neo4jService: any;
  let moduleRef: TestingModule;

  beforeAll(() => {
    // `getContentModel()` resolves through the global registry, which only
    // `ContentModule.forRoot()` populates at runtime.
    modelRegistry.register({ ...contentMeta, serialiser: class {} } as any);
  });

  beforeEach(async () => {
    const mockNeo4jService = {
      initQuery: vi.fn(() => ({ query: "MATCH (company:Company {id: $companyId})", queryParams: {} })),
      readMany: vi.fn().mockResolvedValue([]),
    };

    const mockContentCypherService = {
      default: vi.fn(
        () =>
          `MATCH (content:Article|Discussion|Document) WHERE $companyId IS NULL OR EXISTS { MATCH (content)-[:BELONGS_TO]-(company) } WITH content, company, currentUser`,
      ),
      returnStatement: vi.fn(() => `RETURN content`),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ContentExtensionRepository,
        { provide: Neo4jService, useValue: mockNeo4jService },
        { provide: ContentCypherService, useValue: mockContentCypherService },
        { provide: SecurityService, useValue: { userHasAccess: vi.fn() } },
        { provide: ClsService, useValue: { get: vi.fn() } },
      ],
    }).compile();

    moduleRef = module;
    repository = module.get(ContentExtensionRepository);
    neo4jService = module.get(Neo4jService);
  });

  describe("findByTaxonomy", () => {
    it("applies the content read predicate and paginates with {CURSOR}", async () => {
      await repository.findByTaxonomy({ taxonomyId: "taxonomy-0001" });

      const { query, queryParams } = neo4jService.readMany.mock.calls[0][0];
      expect(query).toContain("MATCH (content)<-[:HAS_KNOWLEDGE]-(:Taxonomy {id: $taxonomyId})");
      expect(query).toContain("content.status = 'knowledge'");
      expect(query).toContain("CONTAINED_IN");
      expect(query).toContain("$currentUserId");
      expect(query).toContain("{CURSOR}");
      expect(queryParams).toEqual(expect.objectContaining({ taxonomyId: "taxonomy-0001" }));
    });

    it("keeps the company-scoped prefix initQuery produced", async () => {
      await repository.findByTaxonomy({ taxonomyId: "taxonomy-0001" });

      expect(neo4jService.readMany.mock.calls[0][0].query).toContain("MATCH (company:Company {id: $companyId})");
    });

    it("switches to the fulltext branch when a search term is given", async () => {
      await repository.findByTaxonomy({ taxonomyId: "taxonomy-0001", term: "neo4j" });

      const { query } = neo4jService.readMany.mock.calls[0][0];
      expect(query).toContain('db.index.fulltext.queryNodes("search_index", $term)');
      expect(query).toContain("ORDER BY score DESC");
      expect(query).toContain("content.status = 'knowledge'");
    });

    it("scopes every fulltext hit through the framework's company match, never a hand-written join", async () => {
      await repository.findByTaxonomy({ taxonomyId: "taxonomy-0001", term: "neo4j" });

      const { query } = neo4jService.readMany.mock.calls[0][0];
      expect(query).not.toContain("(node)-[:BELONGS_TO]->(company)");
      expect(query).toMatch(
        /WITH node AS content, score, company, currentUser\s*CALL \{\s*WITH content, company, currentUser\s*MATCH \(content:Article\|Discussion\|Document\) WHERE \$companyId IS NULL OR EXISTS \{ MATCH \(content\)-\[:BELONGS_TO\]-\(company\) \}/,
      );
      expect(query).toMatch(/RETURN true AS content_inCompany\s*LIMIT 1\s*\}\s*WITH content, score/);
    });

    it("orders by today's default plus the id tie-break, right before {CURSOR}", async () => {
      await repository.findByTaxonomy({ taxonomyId: "taxonomy-0001" });

      expect(neo4jService.readMany.mock.calls[0][0].query).toMatch(
        /ORDER BY content\.updatedAt DESC, content\.id ASC\s*\{CURSOR\}/,
      );
    });

    it("keeps relevance order with the id tie-break when searching", async () => {
      await repository.findByTaxonomy({ taxonomyId: "taxonomy-0001", term: "neo4j" });

      expect(neo4jService.readMany.mock.calls[0][0].query).toContain("ORDER BY score DESC, content.id ASC");
    });

    it("orders by the validated sort fields", async () => {
      await repository.findByTaxonomy({
        taxonomyId: "taxonomy-0001",
        orderByFields: [{ field: "createdAt", direction: "desc" }],
      });

      expect(neo4jService.readMany.mock.calls[0][0].query).toContain("ORDER BY content.createdAt DESC, content.id ASC");
    });
  });

  describe("base-class hooks", () => {
    it("creates no constraint or index: Content owns no label", async () => {
      neo4jService.writeOne = vi.fn();
      neo4jService.read = vi.fn();

      await repository.onModuleInit();

      expect(neo4jService.writeOne).not.toHaveBeenCalled();
      expect(neo4jService.read).not.toHaveBeenCalled();
    });

    it("starts the plain list from ContentCypherService.default()", async () => {
      const cypher = moduleRef.get(ContentCypherService);

      await repository.findByTaxonomy({ taxonomyId: "taxonomy-0001" });

      expect(cypher.default).toHaveBeenCalledWith(undefined);
      expect(neo4jService.readMany.mock.calls[0][0].query).toContain(
        "EXISTS { MATCH (content)-[:BELONGS_TO]-(company) }",
      );
    });
  });

  describe("findForUserFeed", () => {
    it("matches the current user's communities of expertise and applies the predicate", async () => {
      await repository.findForUserFeed({});

      const { query } = neo4jService.readMany.mock.calls[0][0];
      expect(query).toContain(
        "MATCH (currentUser)-[:HAS_EXPERTISE]->(:CommunityOfExpertise)<-[:CONTAINED_IN]-(content)",
      );
      expect(query).toContain("content.status = 'knowledge'");
      expect(query).toContain("{CURSOR}");
      expect(query).toContain("MATCH (company:Company {id: $companyId})");
    });

    it("orders by today's default plus the id tie-break, right before {CURSOR}", async () => {
      await repository.findForUserFeed({});

      expect(neo4jService.readMany.mock.calls[0][0].query).toMatch(
        /ORDER BY content\.updatedAt DESC, content\.id ASC\s*\{CURSOR\}/,
      );
    });
  });
});
