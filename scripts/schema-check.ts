import { validateGuideSchemaFiles } from "@/lib/guide-schemas";

try {
  const count = validateGuideSchemaFiles();
  console.log(
    `Validated ${count} guide files and the import example against JSON Schema.`,
  );
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
