import { LanguageProvider } from "@/components/language-provider";
import { archivoFont, atkinsonFont } from "@/lib/fonts";
import { getSiteStrings } from "@/lib/site-copy";
import "../globals.css";
import "../crane.css";

export default function DevLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const copy = getSiteStrings("en");
  return (
    <html
      className={`${archivoFont.variable} ${atkinsonFont.variable}`}
      lang="en"
    >
      <body>
        <LanguageProvider
          lang="en"
          languageChangedTemplate={copy.languageChanged}
          notFound={copy.notFound}
        >
          {children}
        </LanguageProvider>
      </body>
    </html>
  );
}
