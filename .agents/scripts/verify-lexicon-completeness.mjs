import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();

const REQUIRED_FILES = [
  "README.md",
  "LICENSE",
  "AGENTS.md",
  "CLAUDE.md",
  "GEMINI.md",
  ".github/copilot-instructions.md",
  ".github/PULL_REQUEST_TEMPLATE.md",
  ".github/workflows/ci.yml",
  ".cursor/rules/core-governance.mdc",
  "CONTRIBUTING.md",
  "SECURITY.md",
  ".gitattributes",
  ".editorconfig",
  ".gitignore",
  ".githooks/pre-commit",
  ".mcp.json",
  ".vscode/mcp.json",
  "skills-lock.json",
  ".agents/environment.json",
  ".agents/hooks.json",
  ".agents/mcp/npx-stdio.mjs",
  ".agents/rules/rust-tauri-multi-os.md",
  ".agents/rules/desktop-ui-craft.md",
  ".agents/scripts/pre-commit.mjs",
  ".agents/scripts/verify-lexicon-completeness.mjs",
  ".agents/scripts/verify-skills-lock.mjs",
  "scripts/init-project.mjs",
  "memory/PROJECT_STATE.md",
  "memory/MILESTONES.md",
  "memory/BLACKBOX.md",
  "architecture/00-product-vision.md",
  "architecture/01-tech-stack-and-monorepo.md",
  "architecture/02-rclone-engine-and-vfs-architecture.md",
  "architecture/03-sync-and-mirror-modes.md",
  "architecture/04-security-and-zero-knowledge.md",
  "playbooks/01-feature-development-sop.md",
  "playbooks/02-cross-platform-release-sop.md",
  "DESIGN.md",
  "UX.md",
  "assets/manifest.json",
  "src-tauri/Cargo.toml",
  "src-tauri/tauri.conf.json",
  "src-tauri/capabilities/default.json",
  "src/styles/tokens.css",
  ".agents/scripts/verify-theme-tokens.mjs",
  "scripts/ui-verify.mjs",
  "assets/HIGGSFIELD_SHOTLIST.md",
  "assets/brand/strata-icon.svg",
  "assets/brand/strata-tray-monochrome.svg",
  "assets/readme/hero.svg",
  "assets/readme/storage-modes.svg",
  "assets/readme/architecture.svg",
  "assets/readme/cockpit-dark.png",
  "assets/readme/cockpit-light.png",
  "assets/source/app-icon-tactile-master.png",
  "assets/onboarding/mode-stream-drive.webp",
  "assets/onboarding/mode-hybrid-pin.webp",
  "assets/onboarding/mode-mirror-local.webp",
  "assets/onboarding/vault-crypt-shield.webp",
  "scripts/manager-status.mjs",
  ".agents/skills/strata-devops-manager/SKILL.md",
];

const FORBIDDEN_PATHS = [
  "bridge",
  "design",
  "templates",
  "README.de.md",
  ".cursorrules",
  ".windsurfrules",
  "playbooks/scripts/init-repo.py",
  "playbooks/scripts/verify-lexicon-completeness.py",
  "tailwind.config.js",
  "postcss.config.js",
];

const SKIP_DIRS = new Set([
  ".git",
  "node_modules",
  "dist",
  "target",
  ".claude",
  "test-results",
  "playwright-report",
  "blob-report",
]);

const CRLF_ALLOWED_EXTS = new Set([".ps1", ".bat", ".cmd", ".wxs"]);
const BINARY_EXTS = new Set([
  ".png", ".jpg", ".jpeg", ".webp", ".avif", ".gif", ".ico", ".icns",
  ".woff2", ".woff", ".ttf", ".otf", ".pdf", ".zip",
]);
const SCAN_SKIP_FILES = new Set([
  ".agents/scripts/verify-lexicon-completeness.mjs",
  ".agents/scripts/pre-commit.mjs",
]);

const CLEAN_ROOM_PATTERNS = [
  { label: "private key header", re: /PRIVATE KEY/ },
  { label: "OAuth refresh token", re: /"refresh_token"\s*:\s*"[^"<]{15,}"/ },
  { label: "GitHub token", re: /gh[pousr]_[A-Za-z0-9]{30,}/ },
  { label: "GitHub fine-grained PAT", re: /github_pat_[A-Za-z0-9_]{30,}/ },
  { label: "API secret key", re: /sk-(?:proj-|live_|ant-)[A-Za-z0-9_-]{20,}/ },
  { label: "AWS access key", re: /AKIA[0-9A-Z]{16}/ },
  { label: "cloud API token", re: /MTI-[A-Za-z0-9_-]{20,}/ },
  { label: "Higgsfield API key", re: /HIGGSFIELD_API_KEY=\S+/ },
  {
    label: "personal email address",
    re: /\b[A-Za-z0-9._%+-]+@(?:gmail|googlemail|yahoo|hotmail|outlook|protonmail|proton|icloud|gmx|web)\.[A-Za-z]{2,}\b/i,
  },
  {
    label: "local workstation path",
    re: /(?:[A-Za-z]:\\Users\\[A-Za-z0-9._-]+\\|\/Users\/[A-Za-z0-9._-]+\/|\/home\/[A-Za-z0-9._-]+\/)/,
  },
  { label: "private wireguard IP", re: /\b10\.20\.20\.\d+\b/ },
  { label: "private subnet IP", re: /\b10\.10\.\d+\.\d+\b/ },
  { label: "private host IP (217)", re: /\b217\.1[56][04]\.\d+\.\d+\b/ },
  { label: "private host IP (212)", re: /\b212\.227\.\d+\.\d+\b/ },
  { label: "private host IP (82)", re: /\b82\.165\.\d+\.\d+\b/ },
  { label: "internal domain suffix", re: /\.[s]sn\b/ },
  {
    label: "private workspace reference",
    re: /\b(?:Werkblick|Template_Signal|07-workstation-recovery)\b/i,
  },
];

const FONT_CDN_RE = /fonts\.(?:googleapis|gstatic)\.com/i;

function toPosix(relPath) {
  return relPath.split(path.sep).join("/");
}

function walkRepo(dir, results = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkRepo(full, results);
    } else if (entry.isFile()) {
      results.push({ abs: full, rel: toPosix(path.relative(ROOT, full)) });
    }
  }
  return results;
}

function countLines(text) {
  if (text.length === 0) return 0;
  const trimmed = text.endsWith("\n") ? text.slice(0, -1) : text;
  return trimmed.split("\n").length;
}

function validateDesignAndManifest(errors) {
  const designPath = path.join(ROOT, "DESIGN.md");
  if (fs.existsSync(designPath)) {
    const dText = fs.readFileSync(designPath, "utf8");
    if (!dText.includes("Format: v2")) errors.push("DESIGN.md must declare 'Format: v2' in header");
    for (const h of ["## 0.", "## 2.5.", "## 6.5.", "## 13.", "## 17."]) {
      if (!dText.includes(h)) errors.push(`DESIGN.md missing required section heading: ${h}`);
    }
  }
  const manifestPath = path.join(ROOT, "assets/manifest.json");
  if (fs.existsSync(manifestPath)) {
    try {
      const m = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
      if (typeof m?.project !== "string" || !m.project.trim()) errors.push("assets/manifest.json project must be non-empty");
      if (typeof m?.provider !== "string" || !m.provider.trim()) errors.push("assets/manifest.json provider must be non-empty");
      if (!Array.isArray(m?.assets)) errors.push("assets/manifest.json assets must be an array");
      if (typeof m?.totalCreditsSpent !== "number" || m.totalCreditsSpent < 0) {
        errors.push("assets/manifest.json totalCreditsSpent must be a number >= 0");
      } else if (Array.isArray(m?.assets)) {
        const sum = m.assets.reduce((acc, a) => acc + (typeof a?.credits === "number" ? a.credits : 0), 0);
        if (Math.abs(sum - m.totalCreditsSpent) > 1e-6) {
          errors.push(`assets/manifest.json totalCreditsSpent (${m.totalCreditsSpent}) != sum (${sum})`);
        }
      }
    } catch (err) {
      errors.push(`Invalid JSON in assets/manifest.json: ${err.message}`);
    }
  }
}

function main() {
  const errors = [];

  for (const rel of REQUIRED_FILES) {
    if (!fs.existsSync(path.join(ROOT, rel))) {
      errors.push(`Missing required file: ${rel}`);
    }
  }

  for (const rel of FORBIDDEN_PATHS) {
    if (fs.existsSync(path.join(ROOT, rel))) {
      errors.push(`Forbidden legacy path exists: ${rel}`);
    }
  }

  const blackboxPath = path.join(ROOT, "memory/BLACKBOX.md");
  if (fs.existsSync(blackboxPath)) {
    const bbText = fs.readFileSync(blackboxPath, "utf8");
    const bbLines = countLines(bbText);
    if (!bbText.includes("[BB-")) {
      errors.push("memory/BLACKBOX.md must contain at least one [BB- entry");
    }
    if (bbLines > 650) {
      errors.push(`memory/BLACKBOX.md exceeds 650 lines (${bbLines} lines)`);
    }
  }

  validateDesignAndManifest(errors);

  const tauriConfPath = path.join(ROOT, "src-tauri/tauri.conf.json");
  if (fs.existsSync(tauriConfPath)) {
    try {
      const conf = JSON.parse(fs.readFileSync(tauriConfPath, "utf8"));
      const csp = conf?.app?.security?.csp;
      if (typeof csp !== "string" || csp.trim().length === 0) {
        errors.push("src-tauri/tauri.conf.json app.security.csp must be a non-empty string");
      }
    } catch (err) {
      errors.push(`Invalid JSON in src-tauri/tauri.conf.json: ${err.message}`);
    }
  }

  const files = walkRepo(ROOT);
  for (const file of files) {
    const ext = path.extname(file.rel).toLowerCase();
    const buf = fs.readFileSync(file.abs);
    if (BINARY_EXTS.has(ext) || buf.includes(0)) continue;

    const text = buf.toString("utf8");

    if (ext === ".json") {
      try {
        JSON.parse(text);
      } catch (err) {
        errors.push(`Invalid JSON in ${file.rel}: ${err.message}`);
      }
    }

    if (!CRLF_ALLOWED_EXTS.has(ext) && buf.includes(0x0d)) {
      errors.push(`CRLF line ending detected in ${file.rel} (expected LF)`);
    }

    const lines = countLines(text);
    if (/^src\/.+\.(?:ts|tsx)$/.test(file.rel) && lines > 500) {
      errors.push(`Frontend module exceeds 500 lines (${lines}): ${file.rel}`);
    }
    if (/^(?:scripts|\.agents\/scripts)\/.+\.mjs$/.test(file.rel) && lines > 300) {
      errors.push(`Node script exceeds 300 lines (${lines}): ${file.rel}`);
    }

    if ((file.rel === "index.html" || file.rel.startsWith("src/")) && FONT_CDN_RE.test(text)) {
      errors.push(`External font CDN reference forbidden in ${file.rel}`);
    }

    if (SCAN_SKIP_FILES.has(file.rel)) continue;

    for (const rule of CLEAN_ROOM_PATTERNS) {
      if (rule.re.test(text)) {
        errors.push(`Clean-room violation (${rule.label}) in ${file.rel}`);
      }
    }
  }

  if (errors.length > 0) {
    for (const err of errors) {
      process.stderr.write(`ERROR: ${err}\n`);
    }
    process.stderr.write(`Lexicon verification failed with ${errors.length} error(s).\n`);
    process.exit(1);
  }

  process.stdout.write(
    `Lexicon & clean-room verification passed (${REQUIRED_FILES.length} required files, ${files.length} files scanned).\n`,
  );
}

main();
