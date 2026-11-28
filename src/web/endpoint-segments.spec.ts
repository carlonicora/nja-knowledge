import { describe, expect, it, vi } from "vitest";

vi.mock("@carlonicora/nextjs-jsonapi/core", async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>;
  return {
    ...actual,
    Modules: {
      Article: { name: "articles" },
      Discussion: { name: "discussions" },
      Document: { name: "documents" },
      Cluster: { name: "clusters" },
      CommunityOfExpertise: { name: "communities-of-expertise" },
      ExpertiseSkill: { name: "expertise-skills" },
      Taxonomy: { name: "taxonomies" },
    },
  };
});

import { ArticleService } from "./content/article/data/ArticleService";
import { DiscussionService } from "./content/discussion/data/DiscussionService";
import { DocumentService } from "./content/document/data/DocumentService";
import { ClusterService } from "./expertise/cluster/data/ClusterService";
import { CommunityOfExpertiseService } from "./expertise/community-of-expertise/data/CommunityOfExpertiseService";
import { SkillService } from "./expertise/skill/data/SkillService";
import { TaxonomyService } from "./expertise/taxonomy/data/TaxonomyService";

/** Each probe subclass records the endpoint the service builds instead of calling the API. */
const endpoints: string[] = [];

class ArticleProbe extends ArticleService {
  protected static override async callApi<T>(params: { endpoint: string }): Promise<T> {
    endpoints.push(params.endpoint);
    return {} as T;
  }
}
class DiscussionProbe extends DiscussionService {
  protected static override async callApi<T>(params: { endpoint: string }): Promise<T> {
    endpoints.push(params.endpoint);
    return {} as T;
  }
}
class DocumentProbe extends DocumentService {
  protected static override async callApi<T>(params: { endpoint: string }): Promise<T> {
    endpoints.push(params.endpoint);
    return {} as T;
  }
}
class ClusterProbe extends ClusterService {
  protected static override async callApi<T>(params: { endpoint: string }): Promise<T> {
    endpoints.push(params.endpoint);
    return {} as T;
  }
}
class CommunityOfExpertiseProbe extends CommunityOfExpertiseService {
  protected static override async callApi<T>(params: { endpoint: string }): Promise<T> {
    endpoints.push(params.endpoint);
    return {} as T;
  }
}
class SkillProbe extends SkillService {
  protected static override async callApi<T>(params: { endpoint: string }): Promise<T> {
    endpoints.push(params.endpoint);
    return {} as T;
  }
}
class TaxonomyProbe extends TaxonomyService {
  protected static override async callApi<T>(params: { endpoint: string }): Promise<T> {
    endpoints.push(params.endpoint);
    return {} as T;
  }
}

const capture = async (call: () => Promise<unknown>): Promise<string> => {
  endpoints.length = 0;
  await call();
  return endpoints[0];
};

const translation = { id: "x1", language: "it", fields: {} };

describe("web services build the API's child routes from the shared segments", () => {
  it.each([
    ["articles", ArticleProbe],
    ["discussions", DiscussionProbe],
    ["documents", DocumentProbe],
  ] as const)("%s: propose / approve / reject / translations", async (endpoint, Probe) => {
    expect(await capture(() => Probe.propose({ id: "x1" }))).toBe(`${endpoint}/x1/propose`);
    expect(await capture(() => Probe.approve({ id: "x1" }))).toBe(`${endpoint}/x1/approve`);
    expect(await capture(() => Probe.reject({ id: "x1" }))).toBe(`${endpoint}/x1/reject`);
    expect(await capture(() => Probe.patchTranslations(translation))).toBe(`${endpoint}/x1/translations`);
  });

  it("expertise entities: translations", async () => {
    expect(await capture(() => ClusterProbe.patchTranslations(translation))).toBe("clusters/x1/translations");
    expect(await capture(() => CommunityOfExpertiseProbe.patchTranslations(translation))).toBe(
      "communities-of-expertise/x1/translations",
    );
    expect(await capture(() => SkillProbe.patchTranslations(translation))).toBe("expertise-skills/x1/translations");
    expect(await capture(() => TaxonomyProbe.patchTranslations(translation))).toBe("taxonomies/x1/translations");
  });

  it("discussions: approveReply", async () => {
    expect(await capture(() => DiscussionProbe.approveReply({ id: "x1", replyId: "r1" }))).toBe(
      "discussions/x1/replies/r1/approve",
    );
  });

  it.each([
    ["clusters", ClusterProbe],
    ["communities-of-expertise", CommunityOfExpertiseProbe],
  ] as const)("%s: directory / access-requests / members / managers", async (endpoint, Probe) => {
    const member = { id: "x1", userId: "u1" };
    expect(await capture(() => Probe.findDirectory())).toBe(`${endpoint}/directory`);
    expect(await capture(() => Probe.requestAccess({ id: "x1" }))).toBe(`${endpoint}/x1/access-requests`);
    expect(await capture(() => Probe.rejectAccess(member))).toBe(`${endpoint}/x1/access-requests/u1`);
    expect(await capture(() => Probe.approveAccess(member))).toBe(`${endpoint}/x1/members/u1`);
    expect(await capture(() => Probe.removeMember(member))).toBe(`${endpoint}/x1/members/u1`);
    expect(await capture(() => Probe.addManager(member))).toBe(`${endpoint}/x1/managers/u1`);
    expect(await capture(() => Probe.removeManager(member))).toBe(`${endpoint}/x1/managers/u1`);
  });

  it("clusters: addMember", async () => {
    expect(await capture(() => ClusterProbe.addMember({ id: "x1", userId: "u1" }))).toBe("clusters/x1/members/u1");
  });

  it("communities-of-expertise: updateMemberRole", async () => {
    expect(
      await capture(() => CommunityOfExpertiseProbe.updateMemberRole({ id: "x1", userId: "u1", role: "member" })),
    ).toBe("communities-of-expertise/x1/members/u1/role");
  });
});
