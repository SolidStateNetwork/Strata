import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const SKILLS_DIR = path.join(ROOT, ".agents", "skills");
const LOCK_PATH = path.join(ROOT, "skills-lock.json");
const MAX_SKILL_MD_BYTES = 96 * 1024;
const BINARY_EXTS = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".avif",
  ".gif",
  ".ico",
  ".icns",
  ".woff2",
  ".woff",
  ".ttf",
  ".otf",
  ".pdf",
  ".zip",
]);
const IGNORED_ENTRIES = new Set([".gitkeep", ".DS_Store", "Thumbs.db"]);

function toPosix(relPath) {
  return relPath.split(path.sep).join("/");
}

function walkFiles(dir, baseDir = dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORED_ENTRIES.has(entry.name)) continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isSymbolicLink()) {
      throw new Error(`Symbolic link forbidden inside .agents/skills/: ${toPosix(path.relative(SKILLS_DIR, fullPath))}`);
    }
    if (entry.isDirectory()) {
      results.push(...walkFiles(fullPath, baseDir));
    } else if (entry.isFile()) {
      results.push({
        abs: fullPath,
        rel: toPosix(path.relative(baseDir, fullPath)),
      });
    }
  }
  return results.sort((a, b) => a.rel.localeCompare(b.rel));
}

function isBinary(filePath, buf) {
  const ext = path.extname(filePath).toLowerCase();
  if (BINARY_EXTS.has(ext)) return true;
  return buf.includes(0);
}

function parseFrontmatter(content) {
  if (!content.startsWith("---\n")) {
    return null;
  }
  const endIdx = content.indexOf("\n---\n", 4);
  if (endIdx === -1) {
    return null;
  }
  const lines = content.slice(4, endIdx).split("\n");
  const fields = {};
  for (let i = 0; i < lines.length; i += 1) {
    const match = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(lines[i]);
    if (!match) continue;
    const key = match[1];
    const rawVal = match[2].trim();
    const isBlockScalar = rawVal === ">" || rawVal === "|" || rawVal === ">-" || rawVal === "|-";
    if (isBlockScalar || rawVal === "") {
      const parts = [];
      let j = i + 1;
      while (j < lines.length) {
        if (/^\s+\S/.test(lines[j])) {
          parts.push(lines[j].trim());
          j += 1;
        } else if (lines[j].trim() === "" && isBlockScalar) {
          j += 1;
        } else {
          break;
        }
      }
      if (parts.length > 0) {
        const joiner = rawVal.startsWith("|") ? "\n" : " ";
        fields[key] = parts.join(joiner).trim();
        i = j - 1;
      } else {
        fields[key] = isBlockScalar ? "" : rawVal;
      }
    } else {
      fields[key] = rawVal.replace(/^["']|["']$/g, "");
    }
  }
  return fields;
}

function inspectSkill(skillName) {
  const errors = [];
  const skillDir = path.join(SKILLS_DIR, skillName);
  const skillMdPath = path.join(skillDir, "SKILL.md");

  if (!fs.existsSync(skillMdPath)) {
    return { errors: [`Skill "${skillName}" is missing SKILL.md`], digest: null };
  }

  const stat = fs.statSync(skillMdPath);
  if (stat.size > MAX_SKILL_MD_BYTES) {
    errors.push(`Skill "${skillName}" SKILL.md exceeds 96 KB (${stat.size} bytes)`);
  }

  const mdBuf = fs.readFileSync(skillMdPath);
  if (mdBuf.includes(0x0d)) {
    errors.push(`Skill "${skillName}" SKILL.md contains CRLF line endings`);
  }
  const mdText = mdBuf.toString("utf8");
  const fm = parseFrontmatter(mdText);
  if (!fm) {
    errors.push(`Skill "${skillName}" SKILL.md is missing valid LF YAML frontmatter`);
  } else {
    if (fm.name !== skillName) {
      errors.push(`Skill "${skillName}" frontmatter name "${fm.name ?? ""}" does not match folder name`);
    }
    if (!fm.description || fm.description.length === 0) {
      errors.push(`Skill "${skillName}" frontmatter description must be non-empty`);
    }
  }

  let files;
  try {
    files = walkFiles(skillDir);
  } catch (err) {
    errors.push(err.message);
    return { errors, digest: null };
  }
  const merkle = crypto.createHash("sha256");
  for (const file of files) {
    const buf = fs.readFileSync(file.abs);
    if (!isBinary(file.abs, buf) && buf.includes(0x0d)) {
      errors.push(`Skill "${skillName}" file "${file.rel}" contains CRLF line endings`);
    }
    const fileHash = crypto.createHash("sha256").update(buf).digest("hex");
    merkle.update(`${file.rel}:${fileHash}\n`);
  }

  return { errors, digest: merkle.digest("hex") };
}

function main() {
  const updateMode = process.argv.includes("--update");
  const errors = [];
  const discovered = {};

  if (!fs.existsSync(SKILLS_DIR)) {
    process.stderr.write("ERROR: .agents/skills directory does not exist.\n");
    process.exit(1);
  }

  const entries = fs
    .readdirSync(SKILLS_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !IGNORED_ENTRIES.has(entry.name))
    .sort((a, b) => a.name.localeCompare(b.name));

  for (const entry of entries) {
    const { errors: skillErrors, digest } = inspectSkill(entry.name);
    errors.push(...skillErrors);
    if (digest) {
      discovered[entry.name] = { sha256: digest };
    }
  }

  if (errors.length > 0) {
    for (const err of errors) {
      process.stderr.write(`ERROR: ${err}\n`);
    }
    process.exit(1);
  }

  if (updateMode) {
    const nextLock = { version: 1, skills: discovered };
    fs.writeFileSync(LOCK_PATH, `${JSON.stringify(nextLock, null, 2)}\n`, "utf8");
    process.stdout.write(`Updated skills-lock.json with ${Object.keys(discovered).length} skill(s).\n`);
    return;
  }

  if (!fs.existsSync(LOCK_PATH)) {
    process.stderr.write("ERROR: skills-lock.json is missing.\n");
    process.exit(1);
  }

  let lockData;
  try {
    lockData = JSON.parse(fs.readFileSync(LOCK_PATH, "utf8"));
  } catch (err) {
    process.stderr.write(`ERROR: Failed to parse skills-lock.json: ${err.message}\n`);
    process.exit(1);
  }

  const lockedSkills = lockData && typeof lockData.skills === "object" && lockData.skills !== null
    ? lockData.skills
    : null;
  if (!lockedSkills) {
    process.stderr.write("ERROR: skills-lock.json must contain a \"skills\" object.\n");
    process.exit(1);
  }

  const discoveredNames = Object.keys(discovered).sort();
  const lockedNames = Object.keys(lockedSkills).sort();

  for (const name of discoveredNames) {
    if (!Object.prototype.hasOwnProperty.call(lockedSkills, name)) {
      errors.push(`Skill "${name}" exists in .agents/skills/ but is missing from skills-lock.json`);
    } else {
      const expected = typeof lockedSkills[name] === "string"
        ? lockedSkills[name]
        : lockedSkills[name]?.sha256;
      if (expected !== discovered[name].sha256) {
        errors.push(`Skill "${name}" digest mismatch (expected ${expected}, got ${discovered[name].sha256})`);
      }
    }
  }

  for (const name of lockedNames) {
    if (!Object.prototype.hasOwnProperty.call(discovered, name)) {
      errors.push(`Skill "${name}" is pinned in skills-lock.json but missing from .agents/skills/`);
    }
  }

  if (errors.length > 0) {
    for (const err of errors) {
      process.stderr.write(`ERROR: ${err}\n`);
    }
    process.stderr.write("Run `node .agents/scripts/verify-skills-lock.mjs --update` after reviewing skill changes.\n");
    process.exit(1);
  }

  process.stdout.write(`Skills lock verification passed (${discoveredNames.length} skill(s) verified).\n`);
}

main();
