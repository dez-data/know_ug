export function formatTemplate(
  template: string,
  vars: Record<string, string | number> = {},
): string {
  return template.replace(/\{([^}]+)\}/g, (placeholder, name: string) => {
    return Object.hasOwn(vars, name) ? String(vars[name]) : placeholder;
  });
}
