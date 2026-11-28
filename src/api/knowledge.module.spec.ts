import "reflect-metadata";
import { AuditService, CacheService, JwtAuthGuard } from "@carlonicora/nestjs-neo4jsonapi";
import { Module, RequestMethod, Type } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { describe, expect, it } from "vitest";
import * as articleRoutes from "./content/article/controllers/article.routes.fixture";
import * as contentExtensionRoutes from "./content/content-extension/controllers/content-extension.routes.fixture";
import * as discussionReplyRoutes from "./content/discussion-reply/controllers/discussion-reply.routes.fixture";
import * as discussionRoutes from "./content/discussion/controllers/discussion.routes.fixture";
import * as documentRoutes from "./content/document/controllers/document.routes.fixture";
import * as accessRequestRoutes from "./expertise/access-request/controllers/access-request.routes.fixture";
import * as clusterRoutes from "./expertise/cluster/controllers/cluster.routes.fixture";
import * as communityOfExpertiseRoutes from "./expertise/community-of-expertise/controllers/community-of-expertise.routes.fixture";
import * as skillRoutes from "./expertise/skill/controllers/skill.routes.fixture";
import * as taxonomyRoutes from "./expertise/taxonomy/controllers/taxonomy.routes.fixture";
import * as translationsRoutes from "./expertise/translations/controllers/expertise-translations.routes.fixture";
import { KnowledgeModule } from "./knowledge.module";

const FIXTURES: object[] = [
  articleRoutes,
  discussionRoutes,
  discussionReplyRoutes,
  documentRoutes,
  contentExtensionRoutes,
  clusterRoutes,
  communityOfExpertiseRoutes,
  taxonomyRoutes,
  skillRoutes,
  accessRequestRoutes,
  translationsRoutes,
];

const methodName = (method: unknown): string => (typeof method === "number" ? RequestMethod[method] : String(method));

/** One `METHOD path` string per route entry of a fixture table (a record by handler, or a list). */
const routeEntries = (table: unknown): string[] => {
  const entries = Array.isArray(table) ? table : Object.values(table as Record<string, unknown>);
  return entries.map((entry) => {
    if (Array.isArray(entry)) return `${methodName(entry[0])} ${entry[1]}`;
    const { method, path } = entry as { method: unknown; path: string };
    return `${methodName(method)} ${path}`;
  });
};

const fixtureRoutes = (): string[] =>
  FIXTURES.flatMap((fixture) =>
    Object.values(fixture)
      .filter((value) => typeof value === "object" && value !== null)
      .flatMap(routeEntries),
  );

const controllerRoutes = (controllers: Type<unknown>[]): string[] =>
  controllers.flatMap((controller) =>
    Object.getOwnPropertyNames(controller.prototype)
      .filter((name) => name !== "constructor")
      .map((name) => (controller.prototype as Record<string, object>)[name])
      .filter((handler) => typeof handler === "function" && Reflect.hasMetadata("path", handler))
      .map(
        (handler) =>
          `${RequestMethod[Reflect.getMetadata("method", handler) as RequestMethod]} ${Reflect.getMetadata("path", handler)}`,
      ),
  );

describe("KnowledgeModule.forRoot", () => {
  it("declares the eleven controllers", () => {
    expect(KnowledgeModule.forRoot().controllers).toHaveLength(11);
  });

  it("keeps every route", () => {
    const built = controllerRoutes(KnowledgeModule.forRoot().controllers as Type<unknown>[]);
    const expected = fixtureRoutes();
    expect(built.length).toBe(expected.length);
    expect(new Set(built)).toEqual(new Set(expected));
  });

  it("refuses an unknown controller key", () => {
    expect(() => KnowledgeModule.forRoot({ decorators: { nope: {} } as any })).toThrow(
      'nja-knowledge: unknown controller key "nope"',
    );
  });

  it("refuses a route kind the controller lacks", () => {
    expect(() => KnowledgeModule.forRoot({ decorators: { accessRequest: { routes: { create: [] } } } })).toThrow(
      'nja-knowledge: controller "accessRequest" has no "create" route',
    );
  });

  it("accepts imports alone", () => {
    @Module({})
    class X {}
    expect(KnowledgeModule.forRoot({ imports: [X] }).imports).toContain(X);
  });

  it("boots", async () => {
    const controllers = KnowledgeModule.forRoot().controllers as Type<unknown>[];
    const services = new Set<unknown>([CacheService, AuditService]);
    for (const controller of controllers)
      for (const dependency of (Reflect.getMetadata("design:paramtypes", controller) ?? []) as unknown[])
        services.add(dependency);

    const moduleRef = await Test.createTestingModule({
      controllers,
      providers: [...services].map((service) => ({ provide: service as Type<unknown>, useValue: {} })),
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .compile();

    for (const controller of controllers) expect(moduleRef.get(controller)).toBeDefined();
  });
});
