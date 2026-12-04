import Link from "next/link";
import english from "@/content/ui/en.json";
import { getGuideStatus, type Guide } from "@/content/guides";
import { Checkbox } from "@/components/checkbox";
import { Icon, type IconName } from "@/components/icons";

export function Button({
  href,
  icon,
  variant,
  children,
}: {
  href: string;
  icon: IconName;
  variant: "primary" | "secondary";
  children: React.ReactNode;
}) {
  return (
    <Link className={`home-button home-button--${variant}`} href={href}>
      <span>{children}</span>
      <Icon name={icon} />
    </Link>
  );
}

export function GuideRow({
  guide,
  showStatus = false,
}: {
  guide: Guide;
  showStatus?: boolean;
}) {
  return (
    <Link className="guide-row" href={`/guides/${guide.slug}`}>
      <span className="guide-row-source">
        <span className="guide-agency">{guide.agency}</span>
        <span className="guide-category">{guide.category}</span>
      </span>
      <span className="guide-row-copy">
        <span className="guide-title">{guide.title}</span>
        <span className="guide-summary">{guide.summary}</span>
        {showStatus && (
          <span className="guide-status">
            {getGuideStatus(guide) === "verified"
              ? english["status.verified"].replace(
                  "{date}",
                  guide.sections.source.lastVerified,
                )
              : english["status.unverified"]}
          </span>
        )}
      </span>
      <span className="guide-row-action">
        <span className="guide-read-time">
          {english["guide.readTime"].replace("{n}", String(guide.readMinutes))}
        </span>
        <ArrowBox />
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
