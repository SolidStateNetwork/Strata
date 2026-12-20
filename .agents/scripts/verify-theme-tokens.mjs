import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const SCAN_EXTS = new Set([".ts", ".tsx", ".js", ".jsx", ".css"]);
const TOKENS_FILE = path.normalize("src/styles/tokens.css");

const DEFAULT_PALETTES = [
  "slate", "gray", "zinc", "neutral", "stone",
  "red", "orange", "amber", "yellow", "lime",
  "green", "emerald", "teal", "cyan", "sky",
  "blue", "indigo", "violet", "purple", "fuchsia",
  "pink", "rose", "white", "black",
].join("|");

const UTILITY_PREFIXES = [
  "bg", "text", "border", "ring", "outline",
  "fill", "stroke", "from", "via", "to",
  "divide", "accent", "caret", "placeholder",
  "decoration", "shadow",
].join("|");

const TAILWIND_PALETTE_RE = new RegExp(
  `\\b(?:${UTILITY_PREFIXES})-(?:${DEFAULT_PALETTES})(?:-(?:50|100|200|300|400|500|600|700|800|900|950))?(?:\\/\\d+)?\\b`,
  "g",
);

const RAW_HEX_RE = /#[0-9a-fA-F]{3,8}\b/g;
const RAW_COLOR_FN_RE = /\b(?:rgba?|hsla?|oklch|oklab|hwb)\s*\(/gi;
const SPARKLES_RE = /\bSparkles\b/g;

function stripCommentsAndSafeRefs(source) {
  let out = source;
  // Preserve newlines when removing HTML comments
  out = out.replace(/<!--[\s\S]*?-->/g, (m) => m.replace(/[^\n]/g, " "));
  // Preserve newlines when removing block comments
  out = out.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
  // Remove single-line comments without stripping URL schemes like https://
  out = out.replace(/(^|[^:\\'"`])\/\/[^\n]*/gm, (_match, prefix) => prefix);
  // Mask href/src attributes (may contain hash fragments)
  out = out.replace(/\b(?:href|src)\s*=\s*(?:"[^"]*"|'[^']*')/g, (m) =>
    m.replace(/[^\n]/g, " "),
  );
  // Mask SVG url(#id) references
  out = out.replace(/url\(\s*#[^)]+\)/g, (m) => m.replace(/[^\n]/g, " "));
  // Mask HTML numeric hex entities like &#x2014;
  out = out.replace(/&#x[0-9a-fA-F]+;/g, (m) => " ".repeat(m.length));
  return out;
}

function collectFiles(dir, results = []) {
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectFiles(full, results);
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (SCAN_EXTS.has(ext)) {
        const rel = path.relative(ROOT, full);
        if (path.normalize(rel) !== TOKENS_FILE) {
          results.push({ abs: full, rel: rel.split(path.sep).join("/") });
        }
      }
    }
  }
  return results;
}

function findMatches(cleaned, regex, label, rel, errors) {
  regex.lastIndex = 0;
  let match;
  while ((match = regex.exec(cleaned)) !== null) {
    const line = cleaned.slice(0, match.index).split("\n").length;
    errors.push(`${rel}:${line} [${label}] forbidden literal "${match[0]}"`);
  }
}

function main() {
  const targets = [];
  const indexHtml = path.join(ROOT, "index.html");
  if (fs.existsSync(indexHtml)) {
    targets.push({ abs: indexHtml, rel: "index.html" });
  }
  collectFiles(path.join(ROOT, "src"), targets);

  const errors = [];
  for (const file of targets) {
    const raw = fs.readFileSync(file.abs, "utf8");
    const cleaned = stripCommentsAndSafeRefs(raw);
    findMatches(cleaned, TAILWIND_PALETTE_RE, "tailwind-palette", file.rel, errors);
    findMatches(cleaned, RAW_HEX_RE, "raw-hex", file.rel, errors);
    findMatches(cleaned, RAW_COLOR_FN_RE, "raw-color-fn", file.rel, errors);
    findMatches(cleaned, SPARKLES_RE, "forbidden-sparkles", file.rel, errors);
  }

  if (errors.length > 0) {
    for (const err of errors) {
      process.stderr.write(`ERROR: ${err}\n`);
    }
    process.stderr.write(
      `Theme token verification failed with ${errors.length} violation(s).\n`,
    );
    process.exit(1);
  }

  process.stdout.write(
    `Theme token verification passed (${targets.length} file(s) scanned, 0 violations).\n`,
  );
}

main();
