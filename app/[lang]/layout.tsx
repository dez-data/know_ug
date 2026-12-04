import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Archivo, Atkinson_Hyperlegible_Next } from "next/font/google";
import { LanguageProvider } from "@/components/language-provider";
import { DemoBar, Footer, Nav, SkipLink } from "@/components/shared-layout";
import { getLocalizedMetadata } from "@/lib/metadata";
import {
  htmlLanguageCodes,
  isLanguage,
  languageReady,
  languages,
  type Language,
} from "@/lib/languages";
import { t } from "@/lib/i18n";
import "../globals.css";

const archivo = Archivo({
  display: "swap",
  subsets: ["latin"],
  variable: "--font-archivo",
  weight: "variable",
});

const atkinson = Atkinson_Hyperlegible_Next({
  adjustFontFallback: false,
  display: "swap",
  fallback: ["system-ui", "Arial", "sans-serif"],
  subsets: ["latin"],
  variable: "--font-atkinson",
  weight: ["400", "700"],
});

export const dynamicParams = false;

type RootLayoutProps = Readonly<{
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}>;

export function generateStaticParams() {
  return languages.map((lang) => ({ lang }));
}

export async function generateMetadata({
  params,
}: RootLayoutProps): Promise<Metadata> {
  const { lang } = await params;
  if (!isLanguage(lang)) {
    return {};
  }
  return getLocalizedMetadata(lang, "/", { title: "know_uganda" });
}

export default async function RootLayout({ children, params }: RootLayoutProps) {
  const { lang: routeLanguage } = await params;
  if (!isLanguage(routeLanguage)) {
    notFound();
  }
  const lang: Language = routeLanguage;

  return (
    <html
      lang={htmlLanguageCodes[lang]}
      className={`${archivo.variable} ${atkinson.variable}`}
    >
      <body>
        <LanguageProvider lang={lang}>
          <SkipLink lang={lang} />
          <DemoBar lang={lang} />
          <Nav lang={lang} />
          {lang !== "en" && !languageReady[lang] && (
            <div className="translation-missing">
              <aside className="guide-notice">
                <p>{t(lang, "translation.missing")}</p>
              </aside>
            </div>
          )}
          <main id="main">{children}</main>
          <Footer lang={lang} />
        </LanguageProvider>
      </body>
    </html>
  );
}
