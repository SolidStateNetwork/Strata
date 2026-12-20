import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const SAFE_ARG_RE = /^[A-Za-z0-9@._/:=-]+$/;

function findNpxCliJs() {
  const execDir = path.dirname(process.execPath);
  const candidates = [
    path.join(execDir, "node_modules", "npm", "bin", "npx-cli.js"),
    path.resolve(execDir, "..", "lib", "node_modules", "npm", "bin", "npx-cli.js"),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return null;
}

function main() {
  const rawArgs = process.argv.slice(2);
  if (rawArgs.length === 0) {
    process.stderr.write("Usage: node .agents/mcp/npx-stdio.mjs <npx-args...>\n");
    process.exit(1);
  }

  const npxCli = findNpxCliJs();
  let child;

  if (npxCli) {
    child = spawn(process.execPath, [npxCli, ...rawArgs], {
      stdio: "inherit",
      windowsHide: true,
    });
  } else if (process.platform === "win32") {
    for (const arg of rawArgs) {
      if (!SAFE_ARG_RE.test(arg)) {
        process.stderr.write(`Refusing unsafe argument for cmd.exe fallback: ${arg}\n`);
        process.exit(1);
      }
    }
    child = spawn("cmd.exe", ["/d", "/s", "/c", "npx.cmd", ...rawArgs], {
      stdio: "inherit",
      windowsHide: true,
    });
  } else {
    child = spawn("npx", rawArgs, {
      stdio: "inherit",
      windowsHide: true,
    });
  }

  const forwardSignal = (signal) => {
    if (child && !child.killed) {
      child.kill(signal);
    }
  };

  process.on("SIGINT", () => forwardSignal("SIGINT"));
  process.on("SIGTERM", () => forwardSignal("SIGTERM"));

  child.on("error", (err) => {
    process.stderr.write(`Failed to launch npx MCP server: ${err.message}\n`);
    process.exit(1);
  });

  child.on("exit", (code, signal) => {
    if (signal) {
      process.kill(process.pid, signal);
      return;
    }
    process.exit(code ?? 0);
  });
}

main();
