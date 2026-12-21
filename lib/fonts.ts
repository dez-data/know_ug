import localFont from "next/font/local";

export const archivoFont = localFont({
  src: [
    {
      path: "../app/fonts/archivo-latin-variable.woff2",
      style: "normal",
      weight: "100 900",
    },
    {
      path: "../app/fonts/archivo-latin-ext-variable.woff2",
      style: "normal",
      weight: "100 900",
    },
  ],
  display: "swap",
  variable: "--font-archivo",
});

export const atkinsonFont = localFont({
  src: [
    {
      path: "../app/fonts/atkinson-hyperlegible-next-latin-variable.woff2",
      style: "normal",
      weight: "200 800",
    },
    {
      path: "../app/fonts/atkinson-hyperlegible-next-latin-ext-variable.woff2",
      style: "normal",
      weight: "200 800",
    },
  ],
  adjustFontFallback: false,
  display: "swap",
  fallback: ["system-ui", "Arial", "sans-serif"],
  variable: "--font-atkinson",
});
