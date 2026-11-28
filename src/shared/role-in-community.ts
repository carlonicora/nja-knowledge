export const RoleInCommunity = {
  sponsor: "sponsor",
  leader: "leader",
  coreMember: "core_member",
  expert: "expert",
  member: "member",
} as const;

export type RoleInCommunity = (typeof RoleInCommunity)[keyof typeof RoleInCommunity];

export function isAdminRole(role: string | undefined): boolean {
  return role === RoleInCommunity.leader || role === RoleInCommunity.sponsor;
}
