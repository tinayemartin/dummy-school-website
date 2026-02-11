import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import readline from "node:readline/promises";

function escapeString(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

function normalizeHex(value: string): string {
  const trimmed = value.trim();
  if (trimmed.startsWith("#")) return trimmed;
  return `#${trimmed}`;
}

function replaceOrThrow(source: string, pattern: RegExp, replacement: string): string {
  if (!pattern.test(source)) {
    throw new Error(`Pattern not found: ${pattern.toString()}`);
  }
  return source.replace(pattern, replacement);
}

async function main() {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

  const schoolName = (await rl.question("School name (full): ")).trim();
  const shortName = (await rl.question("Short name: ")).trim();
  const brandGreen = normalizeHex(await rl.question("Brand green hex: "));
  const brandYellow = normalizeHex(await rl.question("Brand yellow hex: "));
  const email = (await rl.question("Contact email: ")).trim();
  const phone = (await rl.question("Contact phone: ")).trim();

  rl.close();

  if (!schoolName || !shortName || !email || !phone) {
    throw new Error("All fields are required.");
  }

  const filePath = path.join(process.cwd(), "config", "school.ts");
  const original = await readFile(filePath, "utf8");

  let updated = original;
  updated = replaceOrThrow(
    updated,
    /schoolName:\s*"[^"]*"/,
    `schoolName: "${escapeString(schoolName)}"`
  );
  updated = replaceOrThrow(
    updated,
    /shortName:\s*"[^"]*"/,
    `shortName: "${escapeString(shortName)}"`
  );
  updated = replaceOrThrow(
    updated,
    /green:\s*"[^"]*"/,
    `green: "${escapeString(brandGreen)}"`
  );
  updated = replaceOrThrow(
    updated,
    /yellow:\s*"[^"]*"/,
    `yellow: "${escapeString(brandYellow)}"`
  );
  updated = replaceOrThrow(
    updated,
    /email:\s*"[^"]*"/,
    `email: "${escapeString(email)}"`
  );
  updated = replaceOrThrow(
    updated,
    /phone:\s*"[^"]*"/,
    `phone: "${escapeString(phone)}"`
  );

  if (updated === original) {
    throw new Error("No changes detected. Check config/school.ts formatting.");
  }

  await writeFile(filePath, updated, "utf8");
  console.log("Updated config/school.ts");
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
