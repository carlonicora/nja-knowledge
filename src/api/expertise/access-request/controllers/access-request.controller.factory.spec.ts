import "reflect-metadata";
import { RequestMethod } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import { buildAccessRequestController, ACCESS_REQUEST_ROUTE_KINDS } from "./access-request.controller";
import { ACCESS_REQUEST_ROUTES } from "./access-request.routes.fixture";

const handlers = (cls: any): string[] =>
  Object.getOwnPropertyNames(cls.prototype).filter(
    (name) => name !== "constructor" && typeof cls.prototype[name] === "function",
  );

describe("buildAccessRequestController", () => {
  it("classifies every handler", () => {
    const Controller = buildAccessRequestController() as any;
    expect(handlers(Controller).sort()).toEqual(Object.keys(ACCESS_REQUEST_ROUTE_KINDS).sort());
  });

  it("applies route decorators by kind", () => {
    const spy = vi.fn();
    const decorator: MethodDecorator = (_target, key) => {
      spy(key);
    };
    buildAccessRequestController({ routes: { update: [decorator] } });
    const updates = Object.entries(ACCESS_REQUEST_ROUTE_KINDS)
      .filter(([, kind]) => kind === "update")
      .map(([method]) => method);
    expect(spy).toHaveBeenCalledTimes(updates.length);
    expect(spy.mock.calls.map(([key]) => key).sort()).toEqual(updates.sort());
  });

  it("applies class decorators", () => {
    const spy = vi.fn();
    const Controller = buildAccessRequestController({ controller: [(target) => void spy(target)] });
    expect(spy).toHaveBeenCalledWith(Controller);
  });

  it("keeps today's routes", () => {
    const proto = (buildAccessRequestController() as any).prototype;
    const routes = Object.fromEntries(
      handlers({ prototype: proto }).map((name) => [
        name,
        {
          method: RequestMethod[Reflect.getMetadata("method", proto[name]) as RequestMethod],
          path: Reflect.getMetadata("path", proto[name]) as string,
        },
      ]),
    );
    expect(routes).toEqual(ACCESS_REQUEST_ROUTES);
  });
});
