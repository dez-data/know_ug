export const guideSectionKeys = [
  "bring",
  "fees",
  "where",
  "time",
  "rejection",
] as const;

export type GuideSectionKey = (typeof guideSectionKeys)[number];
