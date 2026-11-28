import "reflect-metadata";
import { describe, expect, it, vi } from "vitest";
import { PATH_METADATA, METHOD_METADATA } from "@nestjs/common/constants";
import { buildDocumentController, DOCUMENT_ROUTE_KINDS } from "./document.controller";
import { DOCUMENT_ROUTES } from "./document.routes.fixture";

const handlers = (cls: any): string[] =>
  Object.getOwnPropertyNames(cls.prototype).filter(
    (name) => name !== "constructor" && typeof cls.prototype[name] === "function",
  );

describe("buildDocumentController", () => {
  it("classifies every handler", () => {
    const Controller = buildDocumentController();
    const methods = handlers(Controller);
    expect([...methods].sort()).toEqual(Object.keys(DOCUMENT_ROUTE_KINDS).sort());
  });

  it("applies route decorators by kind", () => {
    const spy = vi.fn();
    buildDocumentController({ routes: { update: [spy] } });
    const updates = Object.entries(DOCUMENT_ROUTE_KINDS)
      .filter(([, kind]) => kind === "update")
      .map(([method]) => method);
    expect(spy).toHaveBeenCalledTimes(updates.length);
    expect(spy.mock.calls.map((call) => call[1]).sort()).toEqual([...updates].sort());
  });

  it("applies class decorators", () => {
    const spy = vi.fn();
    const Controller = buildDocumentController({ controller: [spy] });
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith(Controller);
  });

  it("keeps today's routes", () => {
    const proto = (buildDocumentController() as any).prototype;
    const actual = Object.fromEntries(
      handlers({ prototype: proto }).map((m) => [
        m,
        { path: Reflect.getMetadata(PATH_METADATA, proto[m]), method: Reflect.getMetadata(METHOD_METADATA, proto[m]) },
      ]),
    );
    expect(actual).toEqual(DOCUMENT_ROUTES);
  });
});
