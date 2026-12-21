"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  getLanguageName,
  languages,
  localizedHref,
  type Language,
} from "@/lib/languages";
import { Icon } from "@/components/icons";
import type { SiteStrings } from "@/lib/site-strings";
import {
  queueLanguageAnnouncement,
  useLanguage,
} from "@/components/language-provider";

export type LanguageSwitcherProps = {
  variant: "nav" | "menu" | "footer" | "crane";
  languageLabel: string;
  onSelect?: () => void;
};

export function SkipLink({ copy }: { copy: Pick<SiteStrings, "skip"> }) {
  return (
    <a className="skip-link" href="#main">
      {copy.skip}
    </a>
  );
}

export function DemoBar({
  copy,
  show,
}: {
  copy: Pick<SiteStrings, "demoNotice">;
  show: boolean;
}) {
  if (!show) return null;
  return <div className="demo-bar">{copy.demoNotice}</div>;
}

export function FlagStripe({ className = "" }: { className?: string }) {
  return (
    <div className={`flag-stripe ${className}`} aria-hidden="true">
      <span />
      <span />
      <span />
      <span />
      <span />
      <span />
    </div>
  );
}

export function LanguageSwitcher({
  variant,
  languageLabel,
  onSelect,
}: LanguageSwitcherProps) {
  const pathname = usePathname() ?? "/";
  const { language: selectedLanguage } = useLanguage();
  const selectedLink = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    if (variant === "crane") {
      const link = selectedLink.current;
      const scroller = link?.parentElement;
      if (link && scroller) {
        const linkRect = link.getBoundingClientRect();
        const scrollerRect = scroller.getBoundingClientRect();
        if (linkRect.left < scrollerRect.left) {
          scroller.scrollLeft -= scrollerRect.left - linkRect.left + 4;
        } else if (linkRect.right > scrollerRect.right) {
          scroller.scrollLeft += linkRect.right - scrollerRect.right + 4;
        }
      }
    }
  }, [selectedLanguage, variant]);

  return (
    <div
      className={`language-switcher language-switcher--${variant}`}
      role="group"
      aria-label={languageLabel}
    >
      {languages.map((language) => (
        <Link
          aria-current={selectedLanguage === language ? "true" : undefined}
          className="language-link"
          href={localizedHref(language, pathname)}
          key={language}
          ref={
            selectedLanguage === language && variant === "crane"
              ? selectedLink
              : undefined
          }
          onClick={() => {
            if (selectedLanguage !== language) {
              queueLanguageAnnouncement(language);
            }
            onSelect?.();
          }}
        >
          {getLanguageName(language)}
        </Link>
      ))}
    </div>
  );
}

export function Nav({ lang, copy }: { lang: Language; copy: SiteStrings }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!menuOpen) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuButton.current?.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [menuOpen]);

  function closeMenu() {
    setMenuOpen(false);
  }

  return (
    <header className="site-header">
      <nav className="site-nav" aria-label="Main">
        <div className="nav-inner">
          <Link
            className="brand"
            href={localizedHref(lang, "/")}
            onClick={closeMenu}
            aria-label="Know Uganda"
          >
            <span className="brand-mark">k</span>
            <span className="brand-wordmark">Know Uganda</span>
          </Link>

          <div className="desktop-nav">
            <Link className="nav-link" href={localizedHref(lang, "/guides")}>
              {copy.navGuides}
            </Link>
            <Link className="nav-link" href={localizedHref(lang, "/#covers")}>
              {copy.navCovers}
            </Link>
            <Link className="ask-button" href={localizedHref(lang, "/ask")}>
              <Icon name="bird" size={20} />
              <span>{copy.navAsk}</span>
            </Link>
            <LanguageSwitcher
              languageLabel={copy.languageGroup}
              variant="nav"
            />
          </div>

          <div className="mobile-nav-actions">
            <Link className="ask-button" href={localizedHref(lang, "/ask")}>
              <Icon name="bird" size={20} />
              <span>{copy.navAsk}</span>
            </Link>
            <button
              aria-controls="mobile-menu"
              aria-expanded={menuOpen}
              aria-label={
                menuOpen ? copy.menuClose : copy.menuOpen
              }
              className="menu-button"
              onClick={() => setMenuOpen((open) => !open)}
              ref={menuButton}
              type="button"
            >
              <Icon name={menuOpen ? "close" : "menu"} />
            </button>
          </div>

          <div
            aria-hidden={!menuOpen}
            className={`mobile-menu${menuOpen ? " is-open" : ""}`}
            id="mobile-menu"
            inert={!menuOpen}
          >
            <div className="mobile-menu-content">
              <Link
                className="mobile-menu-link"
                href={localizedHref(lang, "/guides")}
                onClick={closeMenu}
              >
                {copy.navGuides}
              </Link>
              <Link
                className="mobile-menu-link"
                href={localizedHref(lang, "/#covers")}
                onClick={closeMenu}
              >
                {copy.navCovers}
              </Link>
              <LanguageSwitcher
                languageLabel={copy.languageGroup}
                onSelect={closeMenu}
                variant="menu"
              />
            </div>
          </div>
        </div>
      </nav>
    </header>
  );
}

export function Footer({
  copy,
  showDemoNotice,
  aiNotice,
}: {
  copy: SiteStrings;
  showDemoNotice: boolean;
  aiNotice: boolean;
}) {
  const { language } = useLanguage();

  return (
    <footer className="site-footer">
      <FlagStripe className="footer-stripe" />
      <div className="footer-inner">
        <div className="footer-top">
          <p className="footer-slogan">{copy.footerSlogan}</p>
          <div className="footer-notes">
            <p>{showDemoNotice ? copy.demoNotice : copy.footerDisclaimer}</p>
            {aiNotice && <p>{copy.aiTranslated}</p>}
          </div>
        </div>
        <div className="footer-divider" />
        <div className="footer-bottom">
          <span className="footer-wordmark">Know Uganda</span>
          <div className="footer-bottom-links">
            <Link
              className="footer-privacy-link"
              href={localizedHref(language, "/privacy")}
            >
              {copy.footerPrivacy}
            </Link>
            <LanguageSwitcher
              languageLabel={copy.languageGroup}
              variant="footer"
            />
          </div>
        </div>
      </div>
    </footer>
  );
}
