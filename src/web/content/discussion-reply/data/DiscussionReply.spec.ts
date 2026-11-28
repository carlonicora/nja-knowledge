import { beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("@carlonicora/nextjs-jsonapi/core", async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>;
  return {
    ...actual,
    Modules: {
      DiscussionReply: { name: "discussion-replies" },
      Discussion: { name: "discussions" },
      Article: { name: "articles" },
      User: { name: "users" },
      Taxonomy: { name: "taxonomies" },
      CommunityOfExpertise: { name: "communities-of-expertise" },
    },
  };
});

import { DataClassRegistry } from "@carlonicora/nextjs-jsonapi/core";
import { Discussion } from "../../discussion/data/Discussion";
import { DiscussionReply } from "./DiscussionReply";

beforeAll(() => {
  // The IN_REPLY_TO edge is rehydrated through the registry — mirrors the wyrdli Clue.spec.ts precedent.
  DataClassRegistry.registerObjectClass({ name: "discussions" } as any, Discussion);
});

const hydrate = (attributes: Record<string, any>, relationships: Record<string, any> = {}, included: any[] = []) =>
  new DiscussionReply().rehydrate({
    jsonApi: { id: "rep-1", type: "discussion-replies", attributes, relationships },
    included,
  } as any);

describe("DiscussionReply model", () => {
  describe("rehydrate", () => {
    it("parses content as BlockNote and the translation map as JSON", () => {
      const content = [{ type: "paragraph", content: "I disagree, and here is why." }];
      const reply = hydrate({
        content: JSON.stringify(content),
        translation: JSON.stringify({ es: { content: "[]" } }),
      });

      expect(reply.content).toEqual(content);
      expect(reply.translation).toEqual({ es: { content: [] } }); // nested BlockNote parsed by the model
    });

    it("defaults content to [] and translation to {} on a bare payload", () => {
      const reply = hydrate({});

      expect(reply.content).toEqual([]);
      expect(reply.translation).toEqual({});
    });

    it("returns undefined for discussion and author instead of throwing when nothing is included", () => {
      const reply = hydrate({ content: "[]" });

      expect(reply.discussion).toBeUndefined();
      expect(reply.author).toBeUndefined();
    });

    it("merges the approvedReply edge property onto the discussion", () => {
      const reply = hydrate(
        { content: "[]" },
        { discussion: { data: { type: "discussions", id: "dis-1" }, meta: { approvedReply: true } } },
        [{ type: "discussions", id: "dis-1", attributes: { name: "Standardisation" }, relationships: {} }],
      );

      expect(reply.discussion?.id).toBe("dis-1");
      expect(reply.discussion?.name).toBe("Standardisation");
      expect(reply.discussion?.approvedReply).toBe(true);
    });
  });

  describe("createJsonApi", () => {
    it("stringifies content and wires the discussion identifier without meta", () => {
      const content = [{ type: "paragraph", content: "Body" }];
      const payload = new DiscussionReply().createJsonApi({ id: "rep-2", content, discussionId: "dis-1" });

      expect(payload.data.type).toBe("discussion-replies");
      expect(payload.data.attributes.content).toBe(JSON.stringify(content));
      expect(payload.data.relationships.discussion.data).toEqual({ type: "discussions", id: "dis-1" });
      // approvedReply is written only by PATCH discussions/:id/replies/:replyId/approve.
      expect(payload.data.relationships.discussion.meta).toBeUndefined();
    });

    it("emits the approvedReply edge property when it is explicitly supplied", () => {
      const payload = new DiscussionReply().createJsonApi({
        id: "rep-3",
        content: [],
        discussionId: "dis-1",
        approvedReply: true,
      });

      expect(payload.data.relationships.discussion.meta).toEqual({ approvedReply: true });
    });

    it("stringifies the translation map", () => {
      const payload = new DiscussionReply().createJsonApi({
        id: "rep-4",
        content: [],
        discussionId: "dis-1",
        translation: { es: { content: "[]" } },
      });

      expect(payload.data.attributes.translation).toBe(JSON.stringify({ es: { content: "[]" } }));
    });

    // The API stamps the author from the session; the editor never sends it.
    it("never emits an author relationship", () => {
      const payload = new DiscussionReply().createJsonApi({ id: "rep-5", content: [], discussionId: "dis-1" });

      expect(payload.data.relationships.author).toBeUndefined();
    });
  });
});
