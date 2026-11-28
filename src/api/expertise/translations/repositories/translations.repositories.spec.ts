import { Neo4jService, SecurityService, SystemRoles, type Neo4jScalarRow } from "@carlonicora/nestjs-neo4jsonapi";
import { Test, TestingModule } from "@nestjs/testing";
import { ClsService } from "nestjs-cls";
import { Mocked, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AccessCypher } from "../../access/access.cypher";
import { ClusterTranslationsRepository } from "./cluster-translations.repository";
import { CommunityOfExpertiseTranslationsRepository } from "./community-of-expertise-translations.repository";

const scalarRows =
  (rows: Neo4jScalarRow[]) =>
  async <T>(params: { map: (row: Neo4jScalarRow) => T }): Promise<T[]> =>
    rows.map(params.map);

describe("Translations repositories", () => {
  let clusterRepository: ClusterTranslationsRepository;
  let communityRepository: CommunityOfExpertiseTranslationsRepository;
  let neo4jService: Mocked<Neo4jService>;
  let clsService: Mocked<ClsService>;

  const TEST_IDS = {
    clusterId: "cluster0-0001-4000-a000-0000000000001",
    communityOfExpertiseId: "coe00000-0001-4000-a000-0000000000001",
    userId: "user0000-0001-4000-a000-0000000000001",
    companyId: "company0-0001-4000-a000-0000000000001",
  };

  beforeEach(async () => {
    const mockNeo4jService = {
      initQuery: vi.fn().mockReturnValue({ query: "", queryParams: {} }),
      read: vi.fn(),
      readScalars: vi.fn().mockImplementation(scalarRows([{ allowed: true }])),
      readOne: vi.fn(),
      readMany: vi.fn(),
      writeOne: vi.fn(),
      validateExistingNodes: vi.fn(),
    };
    const mockSecurityService = {
      userHasAccess: vi.fn().mockImplementation(({ validator }: any) => validator?.() ?? ""),
    };
    const mockClsService = { get: vi.fn(), set: vi.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ClusterTranslationsRepository,
        CommunityOfExpertiseTranslationsRepository,
        { provide: Neo4jService, useValue: mockNeo4jService },
        { provide: SecurityService, useValue: mockSecurityService },
        { provide: ClsService, useValue: mockClsService },
      ],
    }).compile();

    clusterRepository = module.get<ClusterTranslationsRepository>(ClusterTranslationsRepository);
    communityRepository = module.get<CommunityOfExpertiseTranslationsRepository>(
      CommunityOfExpertiseTranslationsRepository,
    );
    neo4jService = module.get<Neo4jService>(Neo4jService) as Mocked<Neo4jService>;
    clsService = module.get<ClsService>(ClsService) as Mocked<ClsService>;

    clsService.get.mockImplementation((key: string) => {
      if (key === "userId") return TEST_IDS.userId;
      if (key === "companyId") return TEST_IDS.companyId;
      return undefined;
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe("ClusterTranslationsRepository.userCan", () => {
    const COMPANY_MATCH = "MATCH (company:Company {id: $companyId})";

    beforeEach(() => {
      neo4jService.initQuery.mockReturnValue({
        query: COMPANY_MATCH,
        queryParams: { companyId: TEST_IDS.companyId, currentUserId: TEST_IDS.userId },
      } as any);
    });

    it("runs the predicate only on a node of the caller's company", async () => {
      neo4jService.readScalars.mockImplementation(scalarRows([{ allowed: true }]) as any);

      const result = await clusterRepository.userCan({
        id: TEST_IDS.clusterId,
        predicate: AccessCypher.clusterManaged,
      });

      const { query, queryParams: params } = neo4jService.readScalars.mock.calls[0][0] as any;
      expect(query.startsWith(COMPANY_MATCH)).toBe(true);
      expect(query).toContain("MATCH (accessTarget:Cluster {id: $id})-[:BELONGS_TO]->(company)");
      expect(query).toContain(AccessCypher.clusterManaged("accessTarget"));
      expect(params).toEqual(
        expect.objectContaining({
          id: TEST_IDS.clusterId,
          companyId: TEST_IDS.companyId,
          currentUserId: TEST_IDS.userId,
        }),
      );
      expect(result).toBe(true);
    });

    it("answers false for an id of another company (no row)", async () => {
      neo4jService.readScalars.mockImplementation(scalarRows([]) as any);

      await expect(
        clusterRepository.userCan({ id: TEST_IDS.clusterId, predicate: AccessCypher.clusterManaged }),
      ).resolves.toBe(false);
    });

    it("keeps the company join for administrators, skipping only the predicate", async () => {
      clsService.get.mockImplementation((key: string) => {
        if (key === "roles") return [SystemRoles.Administrator];
        if (key === "companyId") return TEST_IDS.companyId;
        return undefined;
      });
      neo4jService.readScalars.mockImplementation(scalarRows([]) as any);

      await expect(
        clusterRepository.userCan({ id: TEST_IDS.clusterId, predicate: AccessCypher.clusterManaged }),
      ).resolves.toBe(false);

      const { query } = neo4jService.readScalars.mock.calls[0][0] as any;
      expect(query).toContain("MATCH (accessTarget:Cluster {id: $id})-[:BELONGS_TO]->(company)");
      expect(query).toContain("RETURN true AS allowed");
    });

    it("refuses without a CLS company, without querying", async () => {
      clsService.get.mockImplementation((key: string) => (key === "userId" ? TEST_IDS.userId : undefined));

      await expect(
        clusterRepository.userCan({ id: TEST_IDS.clusterId, predicate: AccessCypher.clusterManaged }),
      ).resolves.toBe(false);
      expect(neo4jService.readScalars).not.toHaveBeenCalled();
    });
  });

  describe("CommunityOfExpertiseTranslationsRepository.userCan", () => {
    const COMPANY_MATCH = "MATCH (company:Company {id: $companyId})";

    beforeEach(() => {
      neo4jService.initQuery.mockReturnValue({
        query: COMPANY_MATCH,
        queryParams: { companyId: TEST_IDS.companyId, currentUserId: TEST_IDS.userId },
      } as any);
    });

    it("runs the predicate only on a node of the caller's company", async () => {
      neo4jService.readScalars.mockImplementation(scalarRows([{ allowed: true }]) as any);

      const result = await communityRepository.userCan({
        id: TEST_IDS.communityOfExpertiseId,
        predicate: AccessCypher.communityManaged,
      });

      const { query, queryParams: params } = neo4jService.readScalars.mock.calls[0][0] as any;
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
      neo4jService.readScalars.mockImplementation(scalarRows([]) as any);

      await expect(
        communityRepository.userCan({ id: TEST_IDS.communityOfExpertiseId, predicate: AccessCypher.communityManaged }),
      ).resolves.toBe(false);
    });

    it("keeps the company join for administrators, skipping only the predicate", async () => {
      clsService.get.mockImplementation((key: string) => {
        if (key === "roles") return [SystemRoles.Administrator];
        if (key === "companyId") return TEST_IDS.companyId;
        return undefined;
      });
      neo4jService.readScalars.mockImplementation(scalarRows([]) as any);

      await expect(
        communityRepository.userCan({ id: TEST_IDS.communityOfExpertiseId, predicate: AccessCypher.communityManaged }),
      ).resolves.toBe(false);

      const { query } = neo4jService.readScalars.mock.calls[0][0] as any;
      expect(query).toContain("MATCH (accessTarget:CommunityOfExpertise {id: $id})-[:BELONGS_TO]->(company)");
      expect(query).toContain("RETURN true AS allowed");
    });

    it("refuses without a CLS company, without querying", async () => {
      clsService.get.mockImplementation((key: string) => (key === "userId" ? TEST_IDS.userId : undefined));

      await expect(
        communityRepository.userCan({ id: TEST_IDS.communityOfExpertiseId, predicate: AccessCypher.communityManaged }),
      ).resolves.toBe(false);
      expect(neo4jService.readScalars).not.toHaveBeenCalled();
    });
  });
});
