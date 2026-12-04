import Link from "next/link";
import {
  formatDate,
  getDerivedSources,
  getGuideStatus,
  type Guide,
} from "@/lib/guides";
import { localizedHref, type Language } from "@/lib/languages";
import { t } from "@/lib/i18n";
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
  lang,
}: {
  guide: Guide;
  lang: Language;
}) {
  const status = getGuideStatus(guide);
  const { lastVerified } = getDerivedSources(guide);
  let label: string;

  if (status === "verified") {
    if (!lastVerified) {
      throw new Error(`Verified guide "${guide.slug}" has no verification date.`);
    }
    label = t(lang, "status.verified", { date: formatDate(lastVerified) });
  } else if (status === "partial") {
    label = t(lang, "status.partial");
  } else {
    label = t(lang, "status.unverified");
  }

  return (
    <span className={`guide-status guide-status--${status}`}>
      <span className="guide-status-marker" aria-hidden="true" />
      {label}
    </span>
  );
}

export function GuideRow({
  guide,
  lang,
  showStatus = false,
}: {
  guide: Guide;
  lang: Language;
  showStatus?: boolean;
}) {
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
        {showStatus && (
          <span className="guide-row-status-mobile">
            <GuideStatusTag guide={guide} lang={lang} />
          </span>
        )}
      </span>
      <span
        className={`guide-row-action${showStatus ? " guide-row-action--with-status" : ""}`}
      >
        {showStatus && (
          <span className="guide-row-status-desktop">
            <GuideStatusTag guide={guide} lang={lang} />
          </span>
        )}
        <span className="guide-row-action-main">
          <span className="guide-read-time">
            {t(lang, "guide.readTime", { n: guide.readMinutes })}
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
