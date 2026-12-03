"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import english from "@/content/ui/en.json";
import { getLanguageName, languages, type Language } from "@/lib/languages";
import { Icon } from "@/components/icons";
import { useLanguage } from "@/components/language-provider";

export type LanguageSwitcherProps = {
  variant: "nav" | "menu" | "footer";
  onSelect?: () => void;
};

export function SkipLink() {
  return (
    <a className="skip-link" href="#main">
      {english.skip}
    </a>
  );
}

export function DemoBar() {
  return <div className="demo-bar">{english["demo.notice"]}</div>;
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

export function LanguageSwitcher({ variant, onSelect }: LanguageSwitcherProps) {
  const pathname = usePathname() ?? "/";
  const router = useRouter();
  const { language: selectedLanguage, selectLanguage } = useLanguage();

  function chooseLanguage(event: MouseEvent<HTMLAnchorElement>, language: Language) {
    event.preventDefault();
    const params = new URLSearchParams(window.location.search);
    params.set("lang", language);
    const destination = `${pathname}?${params.toString()}`;

    selectLanguage(language);
    onSelect?.();
    router.replace(destination, { scroll: false });
  }

  return (
    <div className={`language-switcher language-switcher--${variant}`} role="group" aria-label={english["lang.group"]}>
      {languages.map((language) => (
        <a
          aria-current={selectedLanguage === language ? "true" : undefined}
          className="language-link"
          href={`${pathname}?lang=${language}`}
          key={language}
          onClick={(event) => chooseLanguage(event, language)}
        >
          {getLanguageName(language)}
        </a>
      ))}
    </div>
  );
}

export function Nav() {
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
          <Link className="brand" href="/" onClick={closeMenu} aria-label="know_uganda">
            <span className="brand-mark">k</span>
            <span className="brand-wordmark">know_uganda</span>
          </Link>

          <div className="desktop-nav">
            <Link className="nav-link" href="/guides">
              {english["nav.guides"]}
            </Link>
            <Link className="nav-link" href="/#covers">
              {english["nav.covers"]}
            </Link>
            <Link className="ask-button" href="/ask">
              <Icon name="bird" size={20} />
              <span>{english["nav.ask"]}</span>
            </Link>
            <LanguageSwitcher variant="nav" />
          </div>

          <div className="mobile-nav-actions">
            <Link className="ask-button" href="/ask">
              <Icon name="bird" size={20} />
              <span>{english["nav.ask"]}</span>
            </Link>
            <button
              aria-controls="mobile-menu"
              aria-expanded={menuOpen}
              aria-label={menuOpen ? english["nav.menu.close"] : english["nav.menu.open"]}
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
              <Link className="mobile-menu-link" href="/guides" onClick={closeMenu}>
                {english["nav.guides"]}
              </Link>
              <Link className="mobile-menu-link" href="/#covers" onClick={closeMenu}>
                {english["nav.covers"]}
              </Link>
              <LanguageSwitcher variant="menu" onSelect={closeMenu} />
            </div>
          </div>
        </div>
      </nav>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="site-footer">
      <FlagStripe className="footer-stripe" />
      <div className="footer-inner">
        <div className="footer-top">
          <p className="footer-slogan">{english["footer.slogan"]}</p>
          <div className="footer-notes">
            <p>{english["demo.notice"]}</p>
            <p>{english["ai.translated"]}</p>
          </div>
        </div>
        <div className="footer-divider" />
        <div className="footer-bottom">
          <span className="footer-wordmark">know_uganda</span>
          <LanguageSwitcher variant="footer" />
        </div>
      </div>
    </footer>
  );
}
