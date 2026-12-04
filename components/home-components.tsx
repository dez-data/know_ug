import Link from "next/link";
import {
  formatDate,
  getDerivedSources,
  getGuideStatus,
  type Guide,
} from "@/lib/guides";
import { localizedHref, type Language } from "@/lib/languages";
import type { TranslationKey } from "@/lib/i18n";
import { Checkbox } from "@/components/checkbox";
import { Icon, type IconName } from "@/components/icons";

export function Button({
  lang,
  href,
  icon,
  variant,
  children,
}: {
  lang: Language;
  href: string;
  icon?: IconName;
  variant: "primary" | "secondary";
  children: React.ReactNode;
}) {
  return (
    <Link
      className={`home-button home-button--${variant}`}
      href={localizedHref(lang, href)}
    >
      <span>{children}</span>
      {icon && <Icon name={icon} />}
    </Link>
  );
}

export function GuideStatusTag({
  guide,
  label,
}: {
  guide: Guide;
  label: string;
}) {
  const status = getGuideStatus(guide);

  return (
    <span className={`guide-status guide-status--${status}`}>
      <span className="guide-status-marker" aria-hidden="true" />
      {label}
    </span>
  );
}

export function getGuideStatusLabel(
  guide: Guide,
  translate: (
    key: TranslationKey,
    vars?: Record<string, string | number>,
  ) => string,
): string {
  const status = getGuideStatus(guide);
  if (status === "verified") {
    const { lastVerified } = getDerivedSources(guide);
    if (!lastVerified) {
      throw new Error(`Verified guide "${guide.slug}" has no verification date.`);
    }
    return translate("status.verified", { date: formatDate(lastVerified) });
  }
  return translate(
    status === "partial" ? "status.partial" : "status.unverified",
  );
}

export function GuideRow({
  guide,
  lang,
  showStatus = false,
  readTime,
  statusLabel,
}: {
  guide: Guide;
  lang: Language;
  showStatus?: boolean;
  readTime: string;
  statusLabel?: string;
}) {
  if (showStatus && !statusLabel) {
    throw new Error("Guide rows with status need a localized status label.");
  }

  return (
    <Link
      className="guide-row"
      href={localizedHref(lang, `/guides/${guide.slug}`)}
    >
      <span className="guide-row-source">
        <span className="guide-agency">{guide.agency}</span>
        <span className="guide-category">{guide.category}</span>
      </span>
      <span className="guide-row-copy">
        <span className="guide-title">{guide.title}</span>
        <span className="guide-summary">{guide.summary}</span>
        {showStatus && statusLabel && (
          <span className="guide-row-status-mobile">
            <GuideStatusTag guide={guide} label={statusLabel} />
          </span>
        )}
      </span>
      <span
        className={`guide-row-action${showStatus ? " guide-row-action--with-status" : ""}`}
      >
        {showStatus && statusLabel && (
          <span className="guide-row-status-desktop">
            <GuideStatusTag guide={guide} label={statusLabel} />
          </span>
        )}
        <span className="guide-row-action-main">
          <span className="guide-read-time">
            {readTime}
          </span>
          <ArrowBox />
        </span>
      </span>
    </Link>
  );
}

export function ArrowBox() {
  return (
    <span className="arrow-box" aria-hidden="true">
      <Icon name="right" />
    </span>
  );
}

export function CoverRow({
  term,
  description,
}: {
  term: string;
  description: string;
}) {
  return (
    <div className="cover-row">
      <Checkbox variant="cover" />
      <div>
        <h3 className="cover-term">{term}</h3>
        <p className="cover-description">{description}</p>
      </div>
    </div>
  );
}
