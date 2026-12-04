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
import { t } from "@/lib/i18n";
import { Icon } from "@/components/icons";
import {
  queueLanguageAnnouncement,
  useLanguage,
} from "@/components/language-provider";

export type LanguageSwitcherProps = {
  lang: Language;
  variant: "nav" | "menu" | "footer" | "crane";
  onSelect?: () => void;
};

export function SkipLink({ lang }: { lang: Language }) {
  return (
    <a className="skip-link" href="#main">
      {t(lang, "skip")}
    </a>
  );
}

export function DemoBar({ lang }: { lang: Language }) {
  return <div className="demo-bar">{t(lang, "demo.notice")}</div>;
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

export function LanguageSwitcher({ lang, variant, onSelect }: LanguageSwitcherProps) {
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
      aria-label={t(lang, "lang.group")}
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

export function Nav({ lang }: { lang: Language }) {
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
            aria-label="know_uganda"
          >
            <span className="brand-mark">k</span>
            <span className="brand-wordmark">know_uganda</span>
          </Link>

          <div className="desktop-nav">
            <Link className="nav-link" href={localizedHref(lang, "/guides")}>
              {t(lang, "nav.guides")}
            </Link>
            <Link className="nav-link" href={localizedHref(lang, "/#covers")}>
              {t(lang, "nav.covers")}
            </Link>
            <Link className="ask-button" href={localizedHref(lang, "/ask")}>
              <Icon name="bird" size={20} />
              <span>{t(lang, "nav.ask")}</span>
            </Link>
            <LanguageSwitcher lang={lang} variant="nav" />
          </div>

          <div className="mobile-nav-actions">
            <Link className="ask-button" href={localizedHref(lang, "/ask")}>
              <Icon name="bird" size={20} />
              <span>{t(lang, "nav.ask")}</span>
            </Link>
            <button
              aria-controls="mobile-menu"
              aria-expanded={menuOpen}
              aria-label={
                menuOpen ? t(lang, "nav.menu.close") : t(lang, "nav.menu.open")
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
                {t(lang, "nav.guides")}
              </Link>
              <Link
                className="mobile-menu-link"
                href={localizedHref(lang, "/#covers")}
                onClick={closeMenu}
              >
                {t(lang, "nav.covers")}
              </Link>
              <LanguageSwitcher lang={lang} variant="menu" onSelect={closeMenu} />
            </div>
          </div>
        </div>
      </nav>
    </header>
  );
}

export function Footer({ lang }: { lang: Language }) {
  return (
    <footer className="site-footer">
      <FlagStripe className="footer-stripe" />
      <div className="footer-inner">
        <div className="footer-top">
          <p className="footer-slogan">{t(lang, "footer.slogan")}</p>
          <div className="footer-notes">
            <p>{t(lang, "demo.notice")}</p>
            <p>{t(lang, "ai.translated")}</p>
          </div>
        </div>
        <div className="footer-divider" />
        <div className="footer-bottom">
          <span className="footer-wordmark">know_uganda</span>
          <LanguageSwitcher lang={lang} variant="footer" />
        </div>
      </div>
    </footer>
  );
}
