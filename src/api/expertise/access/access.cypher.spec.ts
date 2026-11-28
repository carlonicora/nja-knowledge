import { describe, it, expect } from "vitest";
import { SystemRoles } from "@carlonicora/nestjs-neo4jsonapi";
import { AccessCypher, isAdministratorRoles } from "./access.cypher";

describe("AccessCypher", () => {
  it("clusterReadable admits Global, members and ancestor managers", () => {
    const q = AccessCypher.clusterReadable("cluster");
    expect(q).toContain("coalesce(cluster.isGlobal, false) = true");
    expect(q).toContain("(cluster)<-[:PART_OF]-(:User {id: $currentUserId})");
    expect(q).toContain("(cluster)-[:INSIDE*0..]->(:Cluster)<-[:MANAGES]-(:User {id: $currentUserId})");
  });

  it("clusterManaged walks the ancestor chain", () => {
    expect(AccessCypher.clusterManaged("cluster")).toContain(
      "(cluster)-[:INSIDE*0..]->(:Cluster)<-[:MANAGES]-(:User {id: $currentUserId})",
    );
  });

  it("communityManaged admits direct managers and cluster-chain managers", () => {
    const q = AccessCypher.communityManaged("communityOfExpertise");
    expect(q).toContain("(communityOfExpertise)<-[:MANAGES]-(:User {id: $currentUserId})");
    expect(q).toContain(
      "(communityOfExpertise)-[:PART_OF]->(:Cluster)-[:INSIDE*0..]->(:Cluster)<-[:MANAGES]-(:User {id: $currentUserId})",
    );
  });

  it("communityReadable admits members and everything communityManaged admits", () => {
    const q = AccessCypher.communityReadable("coe");
    expect(q).toContain("(coe)<-[:HAS_EXPERTISE]-(:User {id: $currentUserId})");
    expect(q).toContain(AccessCypher.communityManaged("coe"));
  });

  it("contentReadable admits knowledge, readable community and expert path", () => {
    const q = AccessCypher.contentReadable("document");
    expect(q).toContain("document.status = 'knowledge'");
    expect(q).toContain("(document)-[:CONTAINED_IN]->(document_coe:CommunityOfExpertise)");
    expect(q).toContain("hs.proficiency IN ['expert','master']");
  });

  it("contentEditable admits author, editor, managed community and expert", () => {
    const q = AccessCypher.contentEditable("article");
    expect(q).toContain("(article)<-[:PUBLISHED]-(:User {id: $currentUserId})");
    expect(q).toContain("(article)<-[:EDITED]-(:User {id: $currentUserId})");
    expect(q).toContain("(article_coe)<-[:MANAGES]-(:User {id: $currentUserId})");
  });

  it("replyReadable delegates to the discussion predicate", () => {
    const q = AccessCypher.replyReadable("discussionReply");
    expect(q).toContain("(discussionReply)-[:IN_REPLY_TO]->(discussionReply_d:Discussion)");
    expect(q).toContain("discussionReply_d.status = 'knowledge'");
  });

  it("isGlobalManager requires a managed CoE inside a Global cluster", () => {
    expect(AccessCypher.isGlobalManager()).toContain("coalesce(g.isGlobal, false) = true");
  });

  it("never interpolates anything but the node alias", () => {
    const q = AccessCypher.contentReadable("document");
    expect(q).toContain("$currentUserId");
    expect(q).not.toContain("undefined");
  });

  it("isAdministratorRoles detects both administrator roles", () => {
    expect(isAdministratorRoles([SystemRoles.Administrator])).toBe(true);
    expect(isAdministratorRoles([SystemRoles.CompanyAdministrator])).toBe(true);
    expect(isAdministratorRoles(["other"])).toBe(false);
    expect(isAdministratorRoles([])).toBe(false);
    expect(isAdministratorRoles(undefined)).toBe(false);
  });
});
