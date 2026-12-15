import { JsonApiCursorInterface, Neo4jService, SecurityService } from "@carlonicora/nestjs-neo4jsonapi";
import { Test, TestingModule } from "@nestjs/testing";
import { ClsService } from "nestjs-cls";
import { beforeEach, describe, expect, it, Mocked, vi } from "vitest";
import { AccessRequestRepository } from "./access-request.repository";
import {
  AccessRequestClusterRepository,
  AccessRequestCommunityOfExpertiseRepository,
} from "./access-request-target.repository";
import { AccessRequestDescriptor } from "../entities/access-request";

describe("AccessRequestRepository", () => {
  let repository: AccessRequestRepository;
  let neo4jService: Mocked<Neo4jService>;
  let cls: Record<string, string | undefined>;

  const CURSOR: JsonApiCursorInterface = { take: 25 };

  const MOCK_ACCESS_REQUEST = {
    id: "cluster0-0001-4000-a000-0000000000001:user0000-0001-4000-a000-0000000000001",
    targetType: "Cluster",
    targetId: "cluster0-0001-4000-a000-0000000000001",
    targetName: "Global",
    userId: "user0000-0001-4000-a000-0000000000001",
    userName: "Ada",
  };

  const readQuery = (): string => neo4jService.readMany.mock.calls[0][0].query;

  beforeEach(async () => {
    cls = { companyId: "company0-0001-4000-a000-0000000000001", userId: "user0000-0001-4000-a000-0000000000001" };

    const mockNeo4jService = {
      initQuery: vi.fn().mockReturnValue({ query: "MATCH (company:Company {id: $companyId})", queryParams: {} }),
      read: vi.fn(),
      readMany: vi.fn().mockResolvedValue([]),
      writeOne: vi.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AccessRequestRepository,
        AccessRequestClusterRepository,
        AccessRequestCommunityOfExpertiseRepository,
        { provide: Neo4jService, useValue: mockNeo4jService },
        {
          provide: SecurityService,
          useValue: {
            recordAccess: ({ label }: { label: string }) => `/*rbac:${label}*/ true`,
            recordAccessApplies: () => false,
            userHasAccess: vi.fn(),
          },
        },
        { provide: ClsService, useValue: { get: vi.fn((key: string) => cls[key]) } },
      ],
    }).compile();

    repository = module.get<AccessRequestRepository>(AccessRequestRepository);
    neo4jService = module.get<Neo4jService>(Neo4jService) as Mocked<Neo4jService>;
  });

  describe("onModuleInit", () => {
    it("creates no constraint or index: no :AccessRequest node exists", async () => {
      await repository.onModuleInit();

      expect(neo4jService.writeOne).not.toHaveBeenCalled();
      expect(neo4jService.read).not.toHaveBeenCalled();
    });
  });

  describe("findPendingForManager", () => {
    it("returns typed rows through readMany with the descriptor serialiser", async () => {
      neo4jService.readMany.mockResolvedValue([MOCK_ACCESS_REQUEST]);

      const result = await repository.findPendingForManager({ cursor: CURSOR });

      expect(result).toEqual([MOCK_ACCESS_REQUEST]);
      expect(neo4jService.initQuery).toHaveBeenCalledWith(
        expect.objectContaining({ serialiser: AccessRequestDescriptor.model, cursor: CURSOR }),
      );
    });

    it("scopes each target through the framework's buildDefaultMatch, never a hand-written join", async () => {
      await repository.findPendingForManager({ cursor: CURSOR });

      const query = readQuery();
      expect(query).toContain("MATCH (company:Company {id: $companyId})");
      expect(query).not.toContain("(target)-[:BELONGS_TO]->(company)");
      expect(query).toMatch(
        /MATCH \(cluster:Cluster\)\s*WHERE \(\$companyId IS NULL\s*OR EXISTS \{\s*MATCH \(cluster\)-\[:BELONGS_TO\]-\(company\)\s*\}/,
      );
      expect(query).toMatch(
        /MATCH \(communityOfExpertise:CommunityOfExpertise\)\s*WHERE \(\$companyId IS NULL\s*OR EXISTS \{\s*MATCH \(communityOfExpertise\)-\[:BELONGS_TO\]-\(company\)\s*\}/,
      );
    });

    it("imports the bound company into both UNION ALL branches", async () => {
      await repository.findPendingForManager({ cursor: CURSOR });

      expect(readQuery()).toMatch(
        /CALL \{\s*WITH company\s*MATCH \(cluster:Cluster\)[\s\S]*UNION ALL\s*WITH company\s*MATCH/,
      );
    });

    it("imports nothing when the request carries no company", async () => {
      cls.companyId = undefined;

      await repository.findPendingForManager({ cursor: CURSOR });

      expect(readQuery()).not.toContain("WITH company");
    });

    it("keeps only requests on targets the current user manages", async () => {
      await repository.findPendingForManager({ cursor: CURSOR });

      const query = readQuery();
      expect(query).toContain("(requester:User)-[request:REQUESTED_ACCESS_TO]->(cluster)");
      expect(query).toContain("(requester:User)-[request:REQUESTED_ACCESS_TO]->(communityOfExpertise)");
      expect(query).toContain("(cluster)-[:INSIDE*0..]->(:Cluster)<-[:MANAGES]-(:User {id: $currentUserId})");
      expect(query).toContain("(communityOfExpertise)<-[:MANAGES]-(:User {id: $currentUserId})");
      expect(query).toContain("RETURN cluster AS target, requester, request");
      expect(query).toContain("RETURN communityOfExpertise AS target, requester, request");
    });

    it("projects a node-shaped row so the descriptor mapper can read it, and paginates", async () => {
      await repository.findPendingForManager({ cursor: CURSOR });

      const query = readQuery();
      expect(query).toContain('labels: ["AccessRequest"]');
      expect(query).toContain("targetType: head(labels(target))");
      expect(query).toContain("requestedAt: request.createdAt");
      expect(query).toContain("{CURSOR}");
      expect(query).toContain("RETURN accessRequest");
    });

    it("orders newest request first with an id tie-break the row carries, right before {CURSOR}", async () => {
      await repository.findPendingForManager({ cursor: CURSOR });

      const query = readQuery();
      expect(query).toMatch(/ORDER BY accessRequest\.properties\.requestedAt DESC, accessRequest\.id ASC\s*\{CURSOR\}/);
      // The tie-break key is a top-level field of the projected row, equal to the request id.
      expect(query).toMatch(/\{\s*id: target\.id \+ ":" \+ requester\.id,\s*labels: \["AccessRequest"\]/);
    });
  });
});
