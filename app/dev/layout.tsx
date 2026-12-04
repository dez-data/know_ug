import { LanguageProvider } from "@/components/language-provider";
import { archivoFont, atkinsonFont } from "@/lib/fonts";
import "../globals.css";
import "../crane.css";

export default function DevLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      className={`${archivoFont.variable} ${atkinsonFont.variable}`}
      lang="en"
    >
      <body>
        <LanguageProvider lang="en">{children}</LanguageProvider>
      </body>
    </html>
  );
}
