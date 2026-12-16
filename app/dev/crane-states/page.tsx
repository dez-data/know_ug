import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CraneStatesGallery from "@/components/crane/states-gallery";
import { CraneStringsProvider } from "@/components/crane/strings";
import { createTranslationScope } from "@/lib/i18n";
import { getCraneStrings } from "@/lib/crane/strings";
import {
  getAllGuides,
  getDerivedSources,
  getGuideStatus,
  type Guide,
  type GuideSection,
} from "@/lib/guides";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

const previewSection = (lastVerified: string): GuideSection => ({
  status: "verified",
  items: ["Example verified detail for visual review."],
  sources: [
    {
      label: "Preview source",
      url: "https://example.com/",
      type: "official",
      accessed: lastVerified,
    },
  ],
  lastVerified,
  verifiedBy: "Design preview",
  reviewDueDate: "2025-04-15",
});

export default function CraneStatesPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  const guide = getAllGuides()[0];
  if (!guide) {
    throw new Error("The Crane state preview requires at least one guide.");
  }

  const sampleVerifiedGuide: Guide = {
    ...guide,
    sections: {
      bring: previewSection("2025-01-15"),
      fees: previewSection("2025-01-15"),
      where: previewSection("2025-01-15"),
      time: previewSection("2025-01-15"),
      rejection: previewSection("2025-01-15"),
    },
  };
  const derivedSources = getDerivedSources(sampleVerifiedGuide);
  const verifiedSource = {
    slug: sampleVerifiedGuide.slug,
    title: sampleVerifiedGuide.title,
    status: getGuideStatus(sampleVerifiedGuide),
    lastVerified: derivedSources.lastVerified,
  };
  const scope = createTranslationScope("en");
  const strings = getCraneStrings("en", scope);

  return (
    <main className="crane-states-page">
      <h1>Ask Crane.</h1>
      <CraneStringsProvider value={strings}>
        <CraneStatesGallery
          guide={guide}
          verifiedGuide={sampleVerifiedGuide}
          verifiedSource={verifiedSource}
        />
      </CraneStringsProvider>
    </main>
  );
}
