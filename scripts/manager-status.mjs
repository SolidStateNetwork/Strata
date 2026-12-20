import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const VERIFY_GATES = [
  { name: "npm test", args: ["test"] },
  { name: "npm run typecheck", args: ["run", "typecheck"] },
];

function runCmd(cmd, args, timeoutMs = 60_000) {
  const res = spawnSync(cmd, args, {
    cwd: ROOT,
    encoding: "utf8",
    windowsHide: true,
    shell: false,
    timeout: timeoutMs,
  });
  return {
    ok: !res.error && res.status === 0,
    status: res.status ?? (res.error ? -1 : 1),
    stdout: res.stdout ?? "",
    stderr: res.stderr ?? "",
    error: res.error ? res.error.message : null,
  };
}

function runNpm(args) {
  if (process.platform === "win32") {
    return runCmd("cmd.exe", ["/d", "/s", "/c", "npm.cmd", ...args], 120_000);
  }
  return runCmd("npm", args, 120_000);
}

function parseJsonResult(res, label, warnings) {
  if (!res.ok) {
    warnings.push(`${label} unavailable (${res.error || res.stderr.trim() || `exit ${res.status}`})`);
    return null;
  }
  try {
    return JSON.parse(res.stdout);
  } catch (err) {
    warnings.push(`${label} invalid JSON (${err.message})`);
    return null;
  }
}

function collectGit(warnings) {
  const fetchRes = runCmd("git", ["fetch", "origin", "main", "--quiet"], 20_000);
  if (!fetchRes.ok) {
    warnings.push(`git fetch origin main failed (${fetchRes.error || fetchRes.stderr.trim() || `exit ${fetchRes.status}`})`);
  }
  const branch = runCmd("git", ["rev-parse", "--abbrev-ref", "HEAD"]).stdout.trim() || "unknown";
  const headSha = runCmd("git", ["rev-parse", "--short", "HEAD"]).stdout.trim() || "unknown";
  const omRes = runCmd("git", ["rev-parse", "--short", "origin/main"]);
  const originMainSha = omRes.ok ? omRes.stdout.trim() : "unavailable";
  const stRes = runCmd("git", ["status", "--porcelain"]);
  const dirtyFiles = stRes.ok ? stRes.stdout.split(/\r?\n/).filter((l) => l.length > 0) : [];
  const logRes = runCmd("git", ["log", "origin/main", "-n", "6", "--oneline"]);
  const recentCommits = logRes.ok ? logRes.stdout.split(/\r?\n/).map((l) => l.trim()).filter(Boolean) : [];
  return {
    branch,
    headSha,
    originMainSha,
    inSync: originMainSha !== "unavailable" && headSha === originMainSha,
    clean: dirtyFiles.length === 0,
    dirtyCount: dirtyFiles.length,
    dirtyFiles,
    recentCommits,
  };
}

function collectGitHub(warnings) {
  const prArgs = ["pr", "list", "--state", "all", "--limit", "6", "--json", "number,title,state,mergedAt,url"];
  const runArgs = ["run", "list", "--branch", "main", "--limit", "5", "--json", "databaseId,displayTitle,status,conclusion,createdAt"];
  const prRes = runCmd("gh", prArgs, 20_000);
  const runRes = runCmd("gh", runArgs, 20_000);
  return {
    available: prRes.ok || runRes.ok,
    pullRequests: parseJsonResult(prRes, "gh pr list", warnings) ?? [],
    mainRuns: parseJsonResult(runRes, "gh run list", warnings) ?? [],
  };
}

function readText(relPath) {
  const full = path.join(ROOT, relPath);
  return fs.existsSync(full) ? fs.readFileSync(full, "utf8") : null;
}

function parseProjectState() {
  const text = readText("memory/PROJECT_STATE.md");
  if (!text) return { currentPhase: "missing", subsystems: [] };
  const phaseMatch = /\*\*Current Phase\*\*\s*\|\s*(.+?)\s*\|/.exec(text);
  const currentPhase = phaseMatch ? phaseMatch[1].replace(/[`*]/g, "").trim() : "unknown";
  const subsystems = [];
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed.startsWith("| **`")) continue;
    const cells = trimmed.slice(1, -1).split(/(?<!\\)\|/).map((c) => c.trim());
    if (cells.length >= 5) {
      subsystems.push({ id: cells[0].replace(/[*`]/g, "").trim(), component: cells[1].replace(/\*/g, "").trim(), status: cells[cells.length - 1].replace(/`/g, "").trim() });
    }
  }
  return { currentPhase, subsystems };
}

function parseMilestones() {
  const text = readText("memory/MILESTONES.md");
  if (!text) return { completed: 0, open: 0, nextOpen: [] };
  let completed = 0;
  const openItems = [];
  for (const line of text.split(/\r?\n/)) {
    const t = line.trim();
    if (/^-\s+\[[xX]\]\s+/.test(t)) completed += 1;
    else if (/^-\s+\[\s\]\s+/.test(t)) openItems.push(t.replace(/^-\s+\[\s\]\s+/, ""));
  }
  return { completed, open: openItems.length, nextOpen: openItems.slice(0, 6) };
}

function parseBlackbox() {
  const text = readText("memory/BLACKBOX.md");
  if (!text) return [];
  return text.split(/\r?\n/).filter((l) => /^### \[BB-\d+\]/.test(l)).slice(0, 3).map((l) => l.slice(4).trim());
}

function parseAssets(warnings) {
  let totalCreditsSpent = null;
  let assetCount = 0;
  const manifestText = readText("assets/manifest.json");
  if (manifestText) {
    try {
      const m = JSON.parse(manifestText);
      totalCreditsSpent = typeof m.totalCreditsSpent === "number" ? m.totalCreditsSpent : null;
      assetCount = Array.isArray(m.assets) ? m.assets.length : 0;
    } catch (err) {
      warnings.push(`assets/manifest.json parse error (${err.message})`);
    }
  }
  const shotlistText = readText("assets/HIGGSFIELD_SHOTLIST.md");
  const statusRaw = shotlistText?.split(/\r?\n/).find((l) => /^>\s*\*\*Status:\*\*/.test(l));
  const shotlistStatus = statusRaw ? statusRaw.replace(/^>\s*\*\*Status:\*\*\s*/, "").trim() : "missing";
  return { totalCreditsSpent, assetCount, shotlistStatus };
}

function runVerificationGates() {
  return VERIFY_GATES.map((gate) => {
    const start = Date.now();
    const res = runNpm(gate.args);
    const tail = `${res.stdout}\n${res.stderr}`.trim().split(/\r?\n/).slice(-6).join("\n");
    return {
      name: gate.name,
      passed: res.ok,
      exitCode: res.status,
      durationMs: Date.now() - start,
      summary: res.ok ? "PASS" : tail || res.error || `exit ${res.status}`,
    };
  });
}

const esc = (v) => String(v ?? "").replaceAll("|", "\\|");

function formatMarkdown(report) {
  const { git, github, memory, assets, verify, warnings } = report;
  const lines = [
    "# Strata Manager Status Report",
    "",
    `- **Generated:** ${report.generatedAt}`,
    `- **Branch:** \`${git.branch}\` | **HEAD:** \`${git.headSha}\` | **origin/main:** \`${git.originMainSha}\` | **In Sync:** ${git.inSync ? "yes" : "no"}`,
    `- **Working Tree:** ${git.clean ? "clean" : `${git.dirtyCount} modified/untracked file(s)`}`,
    `- **Current Phase:** ${memory.projectState.currentPhase}`,
    `- **Milestones:** ${memory.milestones.completed} completed / ${memory.milestones.open} open`,
    `- **Assets:** ${assets.assetCount} manifest entry(ies), \`totalCreditsSpent: ${assets.totalCreditsSpent ?? "unknown"}\``,
    `- **Shotlist Status:** ${assets.shotlistStatus}`,
    "",
    "## Recent Commits (`origin/main`)",
    ...(git.recentCommits.length ? git.recentCommits.map((c) => `- \`${c}\``) : ["- _unavailable_"]),
    "",
    "## Pull Requests",
    "| # | State | Merged | Title |",
    "| :--- | :--- | :--- | :--- |",
    ...(github.pullRequests.length
      ? github.pullRequests.map((p) => `| #${p.number} | ${p.state} | ${p.mergedAt ? p.mergedAt.slice(0, 10) : "-"} | ${esc(p.title)} |`)
      : ["| - | _unavailable_ | - | - |"]),
    "",
    "## Main Branch CI Runs",
    "| Run ID | Status | Conclusion | Created | Title |",
    "| :--- | :--- | :--- | :--- | :--- |",
    ...(github.mainRuns.length
      ? github.mainRuns.map((r) => `| ${r.databaseId} | ${r.status} | ${r.conclusion || "-"} | ${(r.createdAt || "").slice(0, 10)} | ${esc(r.displayTitle)} |`)
      : ["| - | _unavailable_ | - | - | - |"]),
    "",
    "## Subsystem Status",
    "| ID | Component | Status |",
    "| :--- | :--- | :--- |",
    ...memory.projectState.subsystems.map((s) => `| \`${s.id}\` | ${esc(s.component)} | ${esc(s.status)} |`),
    "",
    "## Next Open Milestones",
    ...(memory.milestones.nextOpen.length ? memory.milestones.nextOpen.map((m) => `- [ ] ${m}`) : ["- _none_"]),
    "",
    "## Latest Blackbox Entries",
    ...(memory.blackbox.length ? memory.blackbox.map((b) => `- ${b}`) : ["- _none_"]),
  ];
  if (verify) {
    lines.push("", "## Read-Only Quality Gates (`--verify`)", "| Gate | Result | Duration |", "| :--- | :--- | ---: |");
    for (const g of verify) lines.push(`| \`${g.name}\` | ${g.passed ? "PASS" : `FAIL (exit ${g.exitCode})`} | ${g.durationMs} ms |`);
  }
  if (warnings.length > 0) lines.push("", "## Warnings", ...warnings.map((w) => `- ${w}`));
  return `${lines.join("\n")}\n`;
}

function main() {
  const args = process.argv.slice(2);
  const warnings = [];
  const report = {
    generatedAt: new Date().toISOString(),
    git: collectGit(warnings),
    github: collectGitHub(warnings),
    memory: { projectState: parseProjectState(), milestones: parseMilestones(), blackbox: parseBlackbox() },
    assets: parseAssets(warnings),
    verify: args.includes("--verify") ? runVerificationGates() : null,
    warnings,
  };
  process.stdout.write(args.includes("--json") ? `${JSON.stringify(report, null, 2)}\n` : formatMarkdown(report));
  if (report.verify?.some((g) => !g.passed)) process.exit(1);
}

main();
