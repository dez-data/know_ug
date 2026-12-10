export const craneConfig = {
  useMock: process.env.NEXT_PUBLIC_CRANE_MOCK === "true",
  voiceEnabled: false,
  maxQuestionLength: 500,
} as const;
