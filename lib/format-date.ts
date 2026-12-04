export function formatDate(date: string, locale = "en-GB"): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: "long" }).format(
    new Date(`${date}T00:00:00.000Z`),
  );
}
