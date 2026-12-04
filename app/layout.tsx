import type { Metadata } from "next";
import { Archivo, Atkinson_Hyperlegible_Next } from "next/font/google";
import { LanguageProvider } from "@/components/language-provider";
import { DemoBar, Footer, Nav, SkipLink } from "@/components/shared-layout";
import { getSelectedLanguage } from "@/lib/i18n";
import "./globals.css";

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

export const metadata: Metadata = {
  title: "know_uganda",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const lang = await getSelectedLanguage();

  return (
    <html lang={lang} className={`${archivo.variable} ${atkinson.variable}`}>
      <body>
        <LanguageProvider key={lang} lang={lang}>
          <SkipLink />
          <DemoBar />
          <Nav />
          <main id="main">{children}</main>
          <Footer />
        </LanguageProvider>
      </body>
    </html>
  );
}
