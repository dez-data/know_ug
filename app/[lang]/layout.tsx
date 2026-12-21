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
import { getSiteStatus } from "@/lib/site-status";
import { createTranslationScope } from "@/lib/i18n";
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
  return getLocalizedMetadata(lang, "/", { title: "Know Uganda" });
}

export default async function RootLayout({ children, params }: RootLayoutProps) {
  const { lang: routeLanguage } = await params;
  if (!isLanguage(routeLanguage)) {
    notFound();
  }
  const lang: Language = routeLanguage;
  const translationScope = createTranslationScope(lang);
  const copy = getSiteStrings(lang, translationScope);
  const sharedAiNotice =
    lang !== "en" &&
    translationScope.report.hasMachineOnly &&
    translationScope.report.missingKeys.length === 0 &&
    translationScope.report.staleKeys.length === 0;
  const showDemoBar =
    process.env.NEXT_PUBLIC_DEMO_BAR !== "false" &&
    !getSiteStatus().anyVerifiedContent;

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
          <DemoBar copy={copy} show={showDemoBar} />
          <Nav lang={lang} copy={copy} />
          <main id="main">{children}</main>
          <Footer
            aiNotice={sharedAiNotice}
            copy={copy}
            showDemoNotice={showDemoBar}
          />
        </LanguageProvider>
      </body>
    </html>
  );
}
