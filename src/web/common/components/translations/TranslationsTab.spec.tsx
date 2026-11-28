import TranslationsTab from "./TranslationsTab";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { describe, expect, it, vi } from "vitest";

// BlockNote is a dynamic, browser-only editor: stub it to a plain marker.
vi.mock("@carlonicora/nextjs-jsonapi/components", async () => {
  const actual = await vi.importActual<any>("@carlonicora/nextjs-jsonapi/components");
  return {
    ...actual,
    FormBlockNote: ({ id, form }: { id: string; form: any }) => (
      <div data-testid={`blocknote-${id}`}>{JSON.stringify(form.getValues(id))}</div>
    ),
  };
});

const entity = { id: "e1", translation: { fr: { name: "Nom" } } };

describe("TranslationsTab", () => {
  it("renders one trigger per content language when the entity language is unknown", () => {
    render(<TranslationsTab entity={entity} fields={["name"]} onSave={vi.fn()} />);

    ["ar", "en", "es", "fr", "pt", "ru"].forEach((language) => {
      expect(screen.getByTestId(`translations-tab-${language}`)).toBeInTheDocument();
    });
  });

  it("hides the entity's own language", () => {
    render(<TranslationsTab entity={{ ...entity, language: "en" }} fields={["name"]} onSave={vi.fn()} />);

    expect(screen.queryByTestId("translations-tab-en")).not.toBeInTheDocument();
    expect(screen.getByTestId("translations-tab-fr")).toBeInTheDocument();
  });

  it("saves the edited language with its fields", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(
      <TranslationsTab
        entity={{ id: "e1", language: "en", translation: { fr: { name: "Nom" } } }}
        fields={["name"]}
        onSave={onSave}
      />,
    );

    // Base UI keeps the inactive panel out of the DOM, so switch tabs as a user would.
    fireEvent.click(screen.getByTestId("translations-tab-fr"));
    const save = await screen.findByTestId("translations-save-fr");
    fireEvent.click(save);

    await waitFor(() => expect(onSave).toHaveBeenCalledWith("fr", { name: "Nom" }));
  });

  it("passes BlockNote blocks through untouched — the model converts, not the tab", async () => {
    const blocks = [{ type: "paragraph", content: [{ type: "text", text: "Bonjour", styles: {} }] }];
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(
      <TranslationsTab
        entity={{ id: "e1", language: "en", translation: { fr: { description: blocks } } }}
        fields={["description"]}
        onSave={onSave}
      />,
    );

    fireEvent.click(screen.getByTestId("translations-tab-fr"));
    expect((await screen.findByTestId("blocknote-description")).textContent).toBe(JSON.stringify(blocks));
    fireEvent.click(await screen.findByTestId("translations-save-fr"));

    await waitFor(() => expect(onSave).toHaveBeenCalledWith("fr", { description: blocks }));
  });
});
