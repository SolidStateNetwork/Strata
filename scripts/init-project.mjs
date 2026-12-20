import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const MIN_NODE_MAJOR = 22;
const SKILLS_DIR = path.join(ROOT, ".agents", "skills");
const CLAUDE_SKILLS_DIR = path.join(ROOT, ".claude", "skills");

function parseArgs(argv) {
  return {
    doctor: argv.includes("--doctor"),
    requireRust: argv.includes("--require-rust"),
  };
}

function commandVersion(cmd, args) {
  const result = spawnSync(cmd, args, {
    encoding: "utf8",
    windowsHide: true,
  });
  if (result.error || result.status !== 0) {
    return null;
  }
  const output = (result.stdout || result.stderr || "").trim();
  return output.split(/\r?\n/)[0] || "detected";
}

function configureGitHooks() {
  execFileSync("git", ["config", "core.hooksPath", ".githooks"], {
    windowsHide: true,
    stdio: "inherit",
  });
  const hookPath = path.join(ROOT, ".githooks", "pre-commit");
  if (process.platform !== "win32" && fs.existsSync(hookPath)) {
    fs.chmodSync(hookPath, 0o755);
  }
}

function mirrorSkillsToClaude() {
  if (!fs.existsSync(SKILLS_DIR)) return 0;
  const dirs = fs
    .readdirSync(SKILLS_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory());

  if (dirs.length === 0) return 0;

  fs.mkdirSync(CLAUDE_SKILLS_DIR, { recursive: true });
  for (const entry of dirs) {
    const src = path.join(SKILLS_DIR, entry.name);
    const dest = path.join(CLAUDE_SKILLS_DIR, entry.name);
    fs.rmSync(dest, { recursive: true, force: true });
    fs.cpSync(src, dest, { recursive: true });
  }
  return dirs.length;
}

function runNodeScript(relPath) {
  const fullPath = path.join(ROOT, relPath);
  const result = spawnSync(process.execPath, [fullPath], {
    stdio: "inherit",
    windowsHide: true,
  });
  return result.status === 0;
}

function printBriefing() {
  process.stdout.write("\n--- Strata Readiness Briefing ---\n");

  const statePath = path.join(ROOT, "memory/PROJECT_STATE.md");
  if (fs.existsSync(statePath)) {
    const stateText = fs.readFileSync(statePath, "utf8");
    const phaseMatch = /\*\*Current Phase\*\*\s*\|\s*(.+?)\s*\|/.exec(stateText);
    if (phaseMatch) {
      process.stdout.write(`Current Phase : ${phaseMatch[1].replace(/[`*]/g, "").trim()}\n`);
    }
  }

  const milestonesPath = path.join(ROOT, "memory/MILESTONES.md");
  if (fs.existsSync(milestonesPath)) {
    const msText = fs.readFileSync(milestonesPath, "utf8");
    const open = msText
      .split(/\r?\n/)
      .filter((line) => line.startsWith("- [ ] "));
    process.stdout.write(`Open Milestones: ${open.length}\n`);
    for (const item of open.slice(0, 3)) {
      process.stdout.write(`  ${item}\n`);
    }
  }

  const blackboxPath = path.join(ROOT, "memory/BLACKBOX.md");
  if (fs.existsSync(blackboxPath)) {
    const bbText = fs.readFileSync(blackboxPath, "utf8");
    const latestMatch = /^### (\[BB-\d+\].+)$/m.exec(bbText);
    if (latestMatch) {
      process.stdout.write(`Latest Log    : ${latestMatch[1]}\n`);
    }
  }
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  let ok = true;

  const modeLabel = opts.doctor ? "doctor" : "init";
  process.stdout.write(`Strata workspace ${modeLabel} (${process.platform} / ${process.arch})\n`);

  const nodeMajor = Number.parseInt(process.versions.node.split(".")[0], 10);
  if (Number.isNaN(nodeMajor) || nodeMajor < MIN_NODE_MAJOR) {
    process.stderr.write(`ERROR: Node.js >= ${MIN_NODE_MAJOR} required (found ${process.versions.node}).\n`);
    ok = false;
  } else {
    process.stdout.write(`OK   Node.js  : v${process.versions.node}\n`);
  }

  const gitVer = commandVersion("git", ["--version"]);
  if (!gitVer) {
    process.stderr.write("ERROR: git not found in PATH.\n");
    ok = false;
  } else {
    process.stdout.write(`OK   Git      : ${gitVer}\n`);
  }

  const rustcVer = commandVersion("rustc", ["--version"]);
  const cargoVer = commandVersion("cargo", ["--version"]);
  if (rustcVer && cargoVer) {
    process.stdout.write(`OK   Rust     : ${rustcVer} / ${cargoVer}\n`);
  } else if (opts.requireRust) {
    process.stderr.write("ERROR: rustc and cargo are required (--require-rust).\n");
    ok = false;
  } else {
    process.stdout.write("WARN Rust     : rustc/cargo not found in PATH (optional for frontend-only checks)\n");
  }

  const rcloneVer = commandVersion("rclone", ["--version"]);
  if (rcloneVer) {
    process.stdout.write(`OK   rclone   : ${rcloneVer}\n`);
  } else {
    process.stdout.write("INFO rclone   : not found in PATH (optional until Phase 2 engine runtime)\n");
  }

  if (!opts.doctor && gitVer) {
    configureGitHooks();
    process.stdout.write("OK   Hooks    : git config core.hooksPath .githooks\n");
    const mirrored = mirrorSkillsToClaude();
    process.stdout.write(`OK   Skills   : mirrored ${mirrored} skill(s) to .claude/skills/\n`);
  } else if (opts.doctor && gitVer) {
    const hooksPath = commandVersion("git", ["config", "--get", "core.hooksPath"]);
    if (hooksPath === ".githooks") {
      process.stdout.write("OK   Hooks    : core.hooksPath=.githooks\n");
    } else {
      process.stdout.write(`WARN Hooks    : core.hooksPath is "${hooksPath ?? "unset"}" (run node scripts/init-project.mjs)\n`);
    }
  }

  if (!runNodeScript(".agents/scripts/verify-lexicon-completeness.mjs")) {
    ok = false;
  }
  if (!runNodeScript(".agents/scripts/verify-skills-lock.mjs")) {
    ok = false;
  }

  printBriefing();

  if (!ok) {
    process.exit(1);
  }
}

main();
