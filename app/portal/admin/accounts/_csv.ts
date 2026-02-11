export type CsvError = { row: number; message: string };

export function normalizeHeader(h: string): string {
  return h.trim().toLowerCase().replace(/\s+/g, "");
}

export function parseCsv(text: string): { header: string[]; rows: string[][] } {
  const cleaned = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n").trim();
  if (!cleaned) return { header: [], rows: [] };

  const lines = cleaned.split("\n").filter((l) => l.trim().length > 0);
  if (lines.length === 0) return { header: [], rows: [] };

  const header = parseCsvLine(lines[0]).map((x) => x.trim());
  const rows = lines.slice(1).map((line) => parseCsvLine(line).map((x) => x.trim()));
  return { header, rows };
}

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];

    if (ch === '"') {
      const next = line[i + 1];
      if (inQuotes && next === '"') {
        // escaped quote
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (ch === "," && !inQuotes) {
      out.push(cur);
      cur = "";
      continue;
    }

    cur += ch;
  }

  out.push(cur);
  return out;
}

export function getRequiredIndexMap(header: string[], required: string[]): Record<string, number> {
  const map: Record<string, number> = {};
  const norm = header.map(normalizeHeader);

  for (const key of required) {
    const idx = norm.indexOf(normalizeHeader(key));
    map[key] = idx;
  }
  return map;
}

export function mustGet(row: string[], idx: number, name: string): string {
  const v = idx >= 0 ? (row[idx] ?? "").trim() : "";
  if (!v) throw new Error(`Missing required field: ${name}`);
  return v;
}

export function optGet(row: string[], idx: number): string {
  if (idx < 0) return "";
  return (row[idx] ?? "").trim();
}

export function assertRowHasEnoughColumns(row: string[], headerLen: number, rowNum: number): void {
  if (row.length < headerLen) {
    throw new Error(
      `Row ${rowNum} has ${row.length} columns, but header has ${headerLen}. Check for missing commas or broken quotes.`
    );
  }
}
