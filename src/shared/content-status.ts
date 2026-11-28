export const ContentStatus = { cluster: "cluster", proposed: "proposed", knowledge: "knowledge" } as const;
export type ContentStatus = (typeof ContentStatus)[keyof typeof ContentStatus];
