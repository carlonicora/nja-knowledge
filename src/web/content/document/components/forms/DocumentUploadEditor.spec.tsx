import { act, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type SheetProps = {
  form: { getValues: (name?: string) => any };
  onSubmit: (values: Record<string, any>) => Promise<unknown>;
  children?: ReactNode;
};

const mocks = vi.hoisted(() => ({
  locale: "it",
  sheet: undefined as SheetProps | undefined,
  file: new File(["pdf"], "report.pdf", { type: "application/pdf" }),
  upload: vi.fn(async (_params: { key: string; contentType: string; file: Blob; isPublic?: boolean }) => undefined),
  getPreSignedUrl: vi.fn(async () => ({ url: "https://s3.example/put", headers: { "x-amz-acl": "private" } })),
  create: vi.fn(async (payload: Record<string, unknown>) => payload),
  update: vi.fn(async (payload: Record<string, unknown>) => payload),
}));

vi.mock("@carlonicora/nextjs-jsonapi/core", async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>;
  return { ...actual, S3Service: { upload: mocks.upload, getPreSignedUrl: mocks.getPreSignedUrl } };
});
vi.mock("@carlonicora/nextjs-jsonapi/components", () => {
  const stubs: Record<string, unknown> = {
    EditorSheet: (props: SheetProps) => {
      mocks.sheet = props;
      return (
        <div>
          <span data-testid="language">{props.form.getValues("language")}</span>
          {props.children}
        </div>
      );
    },
    FileUploader: ({ onValueChange }: { onValueChange: (files: File[]) => void }) => (
      <button data-testid="pick-file" onClick={() => onValueChange([mocks.file])} />
    ),
  };
  return new Proxy(stubs, {
    has: () => true,
    get: (target, key) => (key in target ? target[key as string] : key === "then" ? undefined : () => null),
  });
});
vi.mock("@carlonicora/nextjs-jsonapi/client", () => ({ useI18nRouter: () => ({ push: vi.fn() }) }));
vi.mock("@carlonicora/nextjs-jsonapi/contexts", () => ({
  useCurrentUserContext: () => ({ currentUser: { id: "u1" }, company: { id: "c1" } }),
}));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key, useLocale: () => mocks.locale }));
vi.mock("../../../../knowledge.registry", () => ({ KnowledgeModules: { Document: { name: "documents" } } }));
vi.mock("../../data/DocumentService", () => ({ DocumentService: { create: mocks.create, update: mocks.update } }));
vi.mock("../../../../expertise/community-of-expertise/components/forms/CommunityOfExpertiseSelector", () => ({
  default: () => null,
}));
vi.mock("../../../../expertise/taxonomy/components/forms/TaxonomyMultiSelector", () => ({ default: () => null }));

import { configureKnowledgeUi } from "../../../../config/knowledge.ui.config";
import DocumentUploadEditor from "./DocumentUploadEditor";

const configure = (language?: string) =>
  configureKnowledgeUi({ revalidatePaths: async () => undefined, useUserLanguage: () => language });

describe("DocumentUploadEditor", () => {
  beforeEach(() => {
    vi.stubGlobal(Symbol.for("nja-knowledge.ui") as unknown as string, undefined);
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({ ok: true, status: 200 })),
    );
    mocks.sheet = undefined;
    mocks.upload.mockReset().mockResolvedValue(undefined);
    mocks.getPreSignedUrl.mockClear();
    mocks.create.mockClear();
    mocks.update.mockClear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("defaults the language to the user's saved language", () => {
    configure("fr");
    render(<DocumentUploadEditor forceShow />);

    expect(screen.getByTestId("language").textContent).toBe("fr");
  });

  it("falls back to the UI locale when the user has no saved language", () => {
    configure(undefined);
    render(<DocumentUploadEditor forceShow />);

    expect(screen.getByTestId("language").textContent).toBe("it");
  });

  it("uploads the picked file through S3Service.upload and stores its key as the document url", async () => {
    configure("en");
    render(<DocumentUploadEditor forceShow />);
    fireEvent.click(screen.getByTestId("pick-file"));

    const values = { ...mocks.sheet!.form.getValues(), communityOfExpertise: { id: "coe1", name: "CoE" } };
    await act(async () => {
      await mocks.sheet!.onSubmit(values);
    });

    expect(mocks.upload).toHaveBeenCalledTimes(1);
    const params = mocks.upload.mock.calls[0][0];
    expect(params).toEqual({ key: expect.any(String), contentType: "application/pdf", file: mocks.file });
    expect(params.key).toMatch(new RegExp(`^companies/c1/documents/${values.id}/${values.id}\\.\\d+\\.pdf$`));
    expect(fetch).not.toHaveBeenCalled();
    expect(mocks.getPreSignedUrl).not.toHaveBeenCalled();
    expect(mocks.create).toHaveBeenCalledWith(expect.objectContaining({ id: values.id, url: params.key }));
  });

  it("fails with the upload error and saves nothing when the upload is rejected", async () => {
    mocks.upload.mockRejectedValue(new Error("S3 upload failed: 403"));
    configure("en");
    render(<DocumentUploadEditor forceShow />);
    fireEvent.click(screen.getByTestId("pick-file"));

    const values = { ...mocks.sheet!.form.getValues(), communityOfExpertise: { id: "coe1", name: "CoE" } };

    await expect(mocks.sheet!.onSubmit(values)).rejects.toThrow("S3 upload failed: 403");
    expect(mocks.create).not.toHaveBeenCalled();
  });
});
