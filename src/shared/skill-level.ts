export const SkillLevel = {
  aware: "aware",
  skilled: "skilled",
  expert: "expert",
  master: "master",
} as const;

export type SkillLevel = (typeof SkillLevel)[keyof typeof SkillLevel];
