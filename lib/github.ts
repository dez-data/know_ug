export const GITHUB_REPOSITORY_URL = "https://github.com/dez-data/know_ug";

export function getGuideCorrectionUrl(slug: string): string {
  const url = new URL("issues/new", `${GITHUB_REPOSITORY_URL}/`);
  url.searchParams.set("template", "guide-correction.yml");
  url.searchParams.set("title", `Guide correction: ${slug}`);
  url.searchParams.set(
    "body",
    `Guide slug: ${slug}\n\nSection:\nWhat is wrong:\nOfficial source link:\nDate checked:\n`,
  );
  return url.toString();
}
