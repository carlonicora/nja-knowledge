import "reflect-metadata";
import { RequestMethod } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import { buildTaxonomyController, TAXONOMY_ROUTE_KINDS } from "./taxonomy.controller";
import { TAXONOMY_ROUTES } from "./taxonomy.routes.fixture";

const handlers = (cls: any): string[] =>
  Object.getOwnPropertyNames(cls.prototype).filter(
    (name) => name !== "constructor" && typeof cls.prototype[name] === "function",
  );

describe("buildTaxonomyController", () => {
  it("classifies every handler", () => {
    const Controller = buildTaxonomyController() as any;
    expect(handlers(Controller).sort()).toEqual(Object.keys(TAXONOMY_ROUTE_KINDS).sort());
  });

  it("applies route decorators by kind", () => {
    const spy = vi.fn();
    const decorator: MethodDecorator = (_target, key) => {
      spy(key);
    };
    buildTaxonomyController({ routes: { update: [decorator] } });
    const updates = Object.entries(TAXONOMY_ROUTE_KINDS)
      .filter(([, kind]) => kind === "update")
      .map(([method]) => method);
    expect(spy).toHaveBeenCalledTimes(updates.length);
    expect(spy.mock.calls.map(([key]) => key).sort()).toEqual(updates.sort());
  });

  it("applies class decorators", () => {
    const spy = vi.fn();
    const Controller = buildTaxonomyController({ controller: [(target) => void spy(target)] });
    expect(spy).toHaveBeenCalledWith(Controller);
  });

  it("keeps today's routes", () => {
    const proto = (buildTaxonomyController() as any).prototype;
    const routes = Object.fromEntries(
      handlers({ prototype: proto }).map((name) => [
        name,
        {
          method: RequestMethod[Reflect.getMetadata("method", proto[name]) as RequestMethod],
          path: Reflect.getMetadata("path", proto[name]) as string,
        },
      ]),
    );
    expect(routes).toEqual(TAXONOMY_ROUTES);
  });
});
