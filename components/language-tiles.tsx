"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  getLanguageName,
  languages,
  localizedHref,
  type Language,
} from "@/lib/languages";
import { t } from "@/lib/i18n";
import {
  queueLanguageAnnouncement,
  useLanguage,
} from "@/components/language-provider";

export function LanguageTile({
  label,
  language,
  selected,
  href,
}: {
  label: string;
  language: Language;
  selected: boolean;
  href: string;
}) {
  return (
    <Link
      aria-current={selected ? "page" : undefined}
      className="language-tile"
      href={href}
      onClick={() => {
        if (!selected) {
          queueLanguageAnnouncement(language);
        }
      }}
    >
      {label}
    </Link>
  );
}

export function LanguageTiles() {
  const pathname = usePathname() ?? "/";
  const { language } = useLanguage();

  return (
    <div
      className="language-tiles"
      role="group"
      aria-label={t(language, "lang.group")}
    >
      {languages.map((item) => (
        <LanguageTile
          href={localizedHref(item, pathname)}
          key={item}
          label={getLanguageName(item)}
          language={item}
          selected={language === item}
        />
      ))}
    </div>
  );
}
