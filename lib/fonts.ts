import { Archivo, Atkinson_Hyperlegible_Next } from "next/font/google";

export const archivoFont = Archivo({
  display: "swap",
  subsets: ["latin"],
  variable: "--font-archivo",
  weight: "variable",
});

export const atkinsonFont = Atkinson_Hyperlegible_Next({
  adjustFontFallback: false,
  display: "swap",
  fallback: ["system-ui", "Arial", "sans-serif"],
  subsets: ["latin"],
  variable: "--font-atkinson",
  weight: ["400", "700"],
});
