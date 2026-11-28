import { act, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type SheetProps = {
  form: { getValues: (name?: string) => any };
  onSubmit: (values: Record<string, any>) => Promise<unknown>;
  children?: ReactNode;
};

const mocks = vi.hoisted(() => ({
  sheet: undefined as SheetProps | undefined,
  file: new File(["png"], "logo.png", { type: "image/png" }),
  upload: vi.fn(async (_params: { key: string; contentType: string; file: Blob; isPublic?: boolean }) => undefined),
  getPreSignedUrl: vi.fn(async () => ({ url: "https://s3.example/put", headers: { "x-amz-acl": "public-read" } })),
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
      return <div>{props.children}</div>;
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
  useCurrentUserContext: () => ({ company: { id: "c1" }, hasPermissionToModule: () => true }),
}));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key, useLocale: () => "en" }));
vi.mock("next/image", () => ({ default: () => null }));
vi.mock("../../../../knowledge.registry", () => ({
  KnowledgeModules: { CommunityOfExpertise: { name: "communities-of-expertise" } },
}));
vi.mock("../../data/CommunityOfExpertiseService", () => ({
  CommunityOfExpertiseService: { create: mocks.create, update: mocks.update },
}));
vi.mock("../../../cluster/components/forms/ClusterSelector", () => ({ default: () => null }));
vi.mock("./CommunityParentSelector", () => ({ default: () => null }));

import { configureKnowledgeUi } from "../../../../config/knowledge.ui.config";
import CommunityOfExpertiseEditor from "./CommunityOfExpertiseEditor";

describe("CommunityOfExpertiseEditor", () => {
  beforeEach(() => {
    vi.stubGlobal(Symbol.for("nja-knowledge.ui") as unknown as string, undefined);
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({ ok: true, status: 200 })),
    );
    configureKnowledgeUi({ revalidatePaths: async () => undefined, useUserLanguage: () => undefined });
    mocks.sheet = undefined;
    mocks.upload.mockReset().mockResolvedValue(undefined);
    mocks.getPreSignedUrl.mockClear();
    mocks.create.mockClear();
    mocks.update.mockClear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("uploads the picked image publicly through S3Service.upload and stores its key on the community", async () => {
    render(<CommunityOfExpertiseEditor forceShow />);
    fireEvent.click(screen.getByTestId("pick-file"));

    const values = { ...mocks.sheet!.form.getValues(), name: "CoE", cluster: { id: "cl1", name: "Cluster" } };
    expect(values.image).toMatch(
      new RegExp(`^companies/c1/communities-of-expertise/${values.id}/${values.id}\\.\\d+\\.png$`),
    );

    await act(async () => {
      await mocks.sheet!.onSubmit(values);
    });

    expect(mocks.upload).toHaveBeenCalledTimes(1);
    expect(mocks.upload).toHaveBeenCalledWith({
      key: values.image,
      contentType: "image/png",
      file: mocks.file,
      isPublic: true,
    });
    expect(fetch).not.toHaveBeenCalled();
    expect(mocks.getPreSignedUrl).not.toHaveBeenCalled();
    expect(mocks.create).toHaveBeenCalledWith(expect.objectContaining({ id: values.id, image: values.image }));
  });

  it("fails with the upload error and saves nothing when the upload is rejected", async () => {
    mocks.upload.mockRejectedValue(new Error("S3 upload failed: 403"));
    render(<CommunityOfExpertiseEditor forceShow />);
    fireEvent.click(screen.getByTestId("pick-file"));

    const values = { ...mocks.sheet!.form.getValues(), name: "CoE", cluster: { id: "cl1", name: "Cluster" } };

    await expect(mocks.sheet!.onSubmit(values)).rejects.toThrow("S3 upload failed: 403");
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("does not upload when no file was picked", async () => {
    render(<CommunityOfExpertiseEditor forceShow />);

    const values = { ...mocks.sheet!.form.getValues(), name: "CoE", cluster: { id: "cl1", name: "Cluster" } };
    await act(async () => {
      await mocks.sheet!.onSubmit(values);
    });

    expect(mocks.upload).not.toHaveBeenCalled();
    expect(mocks.create).toHaveBeenCalledWith(expect.objectContaining({ image: undefined }));
  });
});
