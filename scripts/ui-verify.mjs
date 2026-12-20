import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { findChrome } from "../.agents/skills/oil-visual-audit/scripts/chrome-cdp.mjs";

const ROOT = process.cwd();
const DIST_DIR = path.join(ROOT, "dist");
const AUDIT_SCRIPT = path.join(
  ROOT,
  ".agents/skills/oil-visual-audit/scripts/visual-audit.mjs",
);
const OUT_ROOT = path.join(ROOT, "test-results/ui-verify");
const ALLOW_NO_BROWSER = process.argv.includes("--allow-no-browser");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ttf": "font/ttf",
};

const TARGETS = [
  { route: "/remotes/gdrive-work/files?theme=dark", slug: "explorer-dark" },
  { route: "/remotes/gdrive-work/files?theme=light", slug: "explorer-light" },
  { route: "/activity?theme=dark", slug: "activity-dark" },
  { route: "/onboarding?theme=light", slug: "onboarding-light" },
  { route: "/settings?theme=dark", slug: "settings-dark" },
  { route: "/settings?theme=light", slug: "settings-light" },
];

function startStaticServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      try {
        const reqUrl = new URL(req.url || "/", "http://127.0.0.1");
        let safePath = path.normalize(decodeURIComponent(reqUrl.pathname)).replace(/^(\.\.(\/|\\|$))+/, "");
        if (safePath === "/" || safePath === "") safePath = "index.html";
        else if (safePath.startsWith(path.sep)) safePath = safePath.slice(1);

        let filePath = path.join(DIST_DIR, safePath);
        if (!filePath.startsWith(DIST_DIR)) {
          res.writeHead(403);
          res.end("Forbidden");
          return;
        }
        if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
          filePath = path.join(DIST_DIR, "index.html");
        }
        const ext = path.extname(filePath).toLowerCase();
        const mime = MIME_TYPES[ext] || "application/octet-stream";
        res.writeHead(200, { "Content-Type": mime });
        fs.createReadStream(filePath).pipe(res);
      } catch (err) {
        res.writeHead(500);
        res.end(String(err));
      }
    });
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      if (!addr || typeof addr === "string") {
        reject(new Error("Failed to bind local static server."));
        return;
      }
      resolve({ server, port: addr.port });
    });
  });
}

function summarizeReport(stdout) {
  try {
    const parsed = JSON.parse(stdout);
    const results = Array.isArray(parsed.results)
      ? parsed.results
      : Array.isArray(parsed)
        ? parsed
        : [parsed];
    const issues = [];
    for (const r of results) {
      const vp = r.viewport || r.size || "unknown";
      const f = r.findings || {};
      const overflow = f.overflow?.length ?? r.overflow ?? 0;
      const smallText = f.smallText?.length ?? r.smallText ?? 0;
      const brokenImgs = f.brokenImages?.length ?? r.brokenImages ?? 0;
      const consoleErrors = (r.consoleErrors?.length ?? 0) + (r.pageErrors?.length ?? 0);
      const contrast = f.contrast?.length ?? r.contrastFailures ?? 0;
      const total = Array.isArray(r.issues) ? r.issues.length : overflow + smallText + brokenImgs + consoleErrors + contrast;
      if (total > 0 || r.ok === false || r.passed === false) {
        issues.push({ vp, detail: r.issues ?? r.summary ?? f });
      }
    }
    return { parsed, issues };
  } catch {
    return { parsed: null, issues: [] };
  }
}

function runAuditAsync(url, outDir) {
  return new Promise((resolve) => {
    const child = spawn(
      process.execPath,
      [
        AUDIT_SCRIPT,
        url,
        "--size",
        "1320x840,1024x680",
        "--strict",
        "--out",
        outDir,
        "--json",
      ],
      { cwd: ROOT, stdio: ["ignore", "pipe", "pipe"] },
    );
    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => {
      try {
        child.kill("SIGKILL");
      } catch {
        // Process already exited
      }
      resolve({ status: 1, stdout, stderr: `${stderr}\nAudit timed out after 120s` });
    }, 120000);
    child.stdout.on("data", (chunk) => {
      stdout += String(chunk);
    });
    child.stderr.on("data", (chunk) => {
      stderr += String(chunk);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({ status: code ?? 1, stdout, stderr });
    });
    child.on("error", (err) => {
      clearTimeout(timer);
      resolve({ status: 1, stdout, stderr: String(err) });
    });
  });
}

async function main() {
  const indexHtml = path.join(DIST_DIR, "index.html");
  if (!fs.existsSync(indexHtml)) {
    process.stderr.write("ERROR: dist/index.html not found. Run npm run build first.\n");
    process.exit(1);
  }

  let chromePath = null;
  try {
    chromePath = findChrome();
  } catch (err) {
    if (ALLOW_NO_BROWSER) {
      process.stdout.write(`SKIP: ${err.message} (--allow-no-browser set)\n`);
      process.exit(0);
    }
    process.stderr.write(`ERROR: ${err.message}\n`);
    process.exit(1);
  }

  process.stdout.write(`Using browser: ${chromePath}\n`);
  fs.mkdirSync(OUT_ROOT, { recursive: true });

  const { server, port } = await startStaticServer();
  let failures = 0;
  try {
    for (const target of TARGETS) {
      const url = `http://127.0.0.1:${port}${target.route}`;
      const outDir = path.join(OUT_ROOT, target.slug);
      fs.mkdirSync(outDir, { recursive: true });
      const res = await runAuditAsync(url, outDir);

      if (res.stdout && res.stdout.trim()) {
        fs.writeFileSync(path.join(outDir, "report.json"), res.stdout, "utf8");
      }

      if (res.status !== 0) {
        failures++;
        process.stderr.write(`FAIL: ${target.slug} (${target.route}) exit=${res.status}\n`);
        const { issues } = summarizeReport(res.stdout || "");
        if (issues.length > 0) {
          process.stderr.write(`${JSON.stringify(issues, null, 2)}\n`);
        } else {
          if (res.stdout) process.stderr.write(`${res.stdout.slice(0, 1200)}\n`);
          if (res.stderr) process.stderr.write(`${res.stderr.slice(0, 1200)}\n`);
        }
      } else {
        process.stdout.write(`PASS: ${target.slug} (1320x840, 1024x680)\n`);
      }
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }

  if (failures > 0) {
    process.stderr.write(`UI visual audit failed on ${failures}/${TARGETS.length} target(s).\n`);
    process.exit(1);
  }
  process.stdout.write(
    `UI visual audit passed (${TARGETS.length} targets x 2 viewports = ${TARGETS.length * 2} renders).\n`,
  );
}

main().catch((err) => {
  process.stderr.write(`ERROR: ${err.message}\n`);
  process.exit(1);
});
