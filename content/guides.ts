export type GuideSectionKey =
  | "bring"
  | "fees"
  | "where"
  | "time"
  | "rejection"
  | "source";

export type GuideSection = {
  status: "unverified" | "verified";
  content: string | string[];
  sourceUrl: string;
  lastVerified: string;
};

export type GuideStatus = "unverified" | "verified";

export type Guide = {
  slug: string;
  title: string;
  agency: string;
  category: string;
  summary: string;
  readMinutes: number;
  sections: Record<GuideSectionKey, GuideSection>;
};

const unverifiedSections = (): Record<GuideSectionKey, GuideSection> => ({
  bring: { status: "unverified", content: "", sourceUrl: "", lastVerified: "" },
  fees: { status: "unverified", content: "", sourceUrl: "", lastVerified: "" },
  where: { status: "unverified", content: "", sourceUrl: "", lastVerified: "" },
  time: { status: "unverified", content: "", sourceUrl: "", lastVerified: "" },
  rejection: { status: "unverified", content: "", sourceUrl: "", lastVerified: "" },
  source: { status: "unverified", content: "", sourceUrl: "", lastVerified: "" },
});

export const guides: Guide[] = [
  {
    slug: "apply-national-id",
    title: "Apply for a National ID",
    agency: "NIRA",
    category: "Identity",
    summary:
      "What to bring, what it costs and where to go to apply for a National ID with NIRA.",
    readMinutes: 4,
    sections: unverifiedSections(),
  },
  {
    slug: "apply-passport",
    title: "Apply for a passport",
    // TODO_VERIFY_AGENCY
    agency: "Immigration",
    category: "Travel documents",
    summary:
      "What to bring, what it costs and where to go to apply for a passport.",
    readMinutes: 4,
    sections: unverifiedSections(),
  },
  {
    slug: "register-business-name",
    title: "Register a business name",
    agency: "URSB",
    category: "Business",
    summary:
      "What to bring, what it costs and where to go to register a business name with URSB.",
    readMinutes: 4,
    sections: unverifiedSections(),
  },
  {
    slug: "prepare-office-visit",
    title: "Prepare for any office visit",
    agency: "Every office",
    category: "Basics",
    summary:
      "Check first, write it down and ask the right questions, so one visit is enough.",
    readMinutes: 3,
    sections: unverifiedSections(),
  },
  {
    slug: "read-in-your-language",
    title: "Read guides in your language",
    agency: "Translation",
    category: "Language",
    summary:
      "How AI translation works for Luganda, Runyankole and Acholi, and what to double-check.",
    readMinutes: 2,
    sections: unverifiedSections(),
  },
];

export function getGuideStatus(guide: Guide): GuideStatus {
  return Object.values(guide.sections).every(
    (section) => section.status === "verified",
  )
    ? "verified"
    : "unverified";
}
