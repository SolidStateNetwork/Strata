import { execFileSync } from "node:child_process";
import path from "node:path";

const SKIP_CONTENT_FILES = new Set([
  ".agents/scripts/pre-commit.mjs",
  ".agents/scripts/verify-lexicon-completeness.mjs",
]);

const BLOCKED_PATH_PATTERNS = [
  { label: ".env file", re: /(?:^|\/)\.env(?:\.(?!example$).+)?$/ },
  { label: "rclone config", re: /(?:^|\/)[^/]*rclone[^/]*\.conf$/i },
  { label: "private key or certificate", re: /\.(?:key|pem|p12|pfx)$/i },
  { label: "local Higgsfield cache", re: /^\.higgsfield\// },
  { label: "local test results", re: /^test-results\// },
];

const BLOCKED_LINE_PATTERNS = [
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
];

function git(args) {
  return execFileSync("git", args, {
    encoding: "utf8",
    windowsHide: true,
    maxBuffer: 16 * 1024 * 1024,
  });
}

function toPosix(filePath) {
  return filePath.split(path.sep).join("/");
}

function main() {
  const errors = [];
  const stagedRaw = git(["diff", "--cached", "--name-only", "--diff-filter=ACM"]);
  const stagedFiles = stagedRaw
    .split(/\r?\n/)
    .map((line) => toPosix(line.trim()))
    .filter(Boolean);

  if (stagedFiles.length === 0) {
    process.exit(0);
  }

  for (const file of stagedFiles) {
    for (const rule of BLOCKED_PATH_PATTERNS) {
      if (rule.re.test(file)) {
        errors.push(`Blocked staged file (${rule.label}): ${file}`);
      }
    }
  }

  const scanTargets = stagedFiles.filter((file) => !SKIP_CONTENT_FILES.has(file));
  if (scanTargets.length > 0) {
    const diff = git(["diff", "--cached", "--unified=0", "--", ...scanTargets]);
    let currentFile = "";
    for (const line of diff.split(/\r?\n/)) {
      if (line.startsWith("+++ b/")) {
        currentFile = line.slice(6);
        continue;
      }
      if (!line.startsWith("+") || line.startsWith("+++")) continue;
      const added = line.slice(1);
      for (const rule of BLOCKED_LINE_PATTERNS) {
        if (rule.re.test(added)) {
          errors.push(`Blocked content (${rule.label}) in ${currentFile}`);
        }
      }
    }
  }

  if (errors.length > 0) {
    for (const err of errors) {
      process.stderr.write(`PRE-COMMIT ERROR: ${err}\n`);
    }
    process.stderr.write("Commit rejected by Strata clean-room pre-commit guardrails.\n");
    process.exit(1);
  }
}

main();
