import "reflect-metadata";
import { RequestMethod } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import {
  buildExpertiseTranslationsController,
  EXPERTISE_TRANSLATIONS_ROUTE_KINDS,
} from "./expertise-translations.controller";
import { EXPERTISE_TRANSLATIONS_ROUTES } from "./expertise-translations.routes.fixture";

const handlers = (cls: any): string[] =>
  Object.getOwnPropertyNames(cls.prototype).filter(
    (name) => name !== "constructor" && typeof cls.prototype[name] === "function",
  );

describe("buildExpertiseTranslationsController", () => {
  it("classifies every handler", () => {
    const Controller = buildExpertiseTranslationsController() as any;
    expect(handlers(Controller).sort()).toEqual(Object.keys(EXPERTISE_TRANSLATIONS_ROUTE_KINDS).sort());
  });

  it("applies route decorators by kind", () => {
    const spy = vi.fn();
    const decorator: MethodDecorator = (_target, key) => {
      spy(key);
    };
    buildExpertiseTranslationsController({ routes: { update: [decorator] } });
    const updates = Object.entries(EXPERTISE_TRANSLATIONS_ROUTE_KINDS)
      .filter(([, kind]) => kind === "update")
      .map(([method]) => method);
    expect(spy).toHaveBeenCalledTimes(updates.length);
    expect(spy.mock.calls.map(([key]) => key).sort()).toEqual(updates.sort());
  });

  it("applies class decorators", () => {
    const spy = vi.fn();
    const Controller = buildExpertiseTranslationsController({ controller: [(target) => void spy(target)] });
    expect(spy).toHaveBeenCalledWith(Controller);
  });

  it("keeps today's routes", () => {
    const proto = (buildExpertiseTranslationsController() as any).prototype;
    const routes = Object.fromEntries(
      handlers({ prototype: proto }).map((name) => [
        name,
        {
          method: RequestMethod[Reflect.getMetadata("method", proto[name]) as RequestMethod],
          path: Reflect.getMetadata("path", proto[name]) as string,
        },
      ]),
    );
    expect(routes).toEqual(EXPERTISE_TRANSLATIONS_ROUTES);
  });
});
