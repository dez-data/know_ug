import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { LanguageProvider } from "@/components/language-provider";
import { DemoBar, Footer, Nav, SkipLink } from "@/components/shared-layout";
import { archivoFont, atkinsonFont } from "@/lib/fonts";
import { getLocalizedMetadata } from "@/lib/metadata";
import {
  getHtmlLanguageCode,
  isLanguage,
  languages,
  type Language,
} from "@/lib/languages";
import { getSiteStrings } from "@/lib/site-copy";
import "../globals.css";
import "../crane.css";

export const dynamicParams = false;

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  interactiveWidget: "resizes-content",
};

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
  const copy = getSiteStrings(lang);

  return (
    <html
      lang={getHtmlLanguageCode(lang)}
      className={`${archivoFont.variable} ${atkinsonFont.variable}`}
    >
      <body>
        <LanguageProvider
          lang={lang}
          languageChangedTemplate={copy.languageChanged}
          notFound={copy.notFound}
        >
          <SkipLink copy={copy} />
          <DemoBar copy={copy} />
          <Nav lang={lang} copy={copy} />
          <main id="main">{children}</main>
          <Footer copy={copy} />
        </LanguageProvider>
      </body>
    </html>
  );
}
