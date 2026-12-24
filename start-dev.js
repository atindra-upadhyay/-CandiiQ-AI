#!/usr/bin/env node
/**
 * CandiiQ AI - Unified Local Development Runner
 * Starts backend, waits for readiness, starts frontend,
 * avoids duplicate port collisions, and provides clean Ctrl+C shutdown.
 */

import { spawn, execSync } from "child_process";
import http from "http";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const colors = {
  reset: "\x1b[0m",
  bold: "\x1b[1m",
  underline: "\x1b[4m",
  cyan: "\x1b[36m",
  magenta: "\x1b[35m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  brightBlue: "\x1b[94m",
  red: "\x1b[31m",
  dim: "\x1b[2m",
};

const clientDir = path.join(__dirname, "client");
const serverDir = path.join(__dirname, "server");

const spawnedProcesses = [];

function checkBackendHealth(timeoutMs = 1500) {
  return new Promise((resolve) => {
    const req = http.get("http://localhost:8000/api/health", { timeout: timeoutMs }, (res) => {
      let data = "";
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () => {
        try {
          const json = JSON.parse(data);
          if (res.statusCode === 200 && json.status === "OK") {
            resolve({ isRunning: true, healthy: true, data: json });
          } else {
            resolve({ isRunning: true, healthy: false, statusCode: res.statusCode, data: json });
          }
        } catch {
          resolve({ isRunning: true, healthy: res.statusCode === 200 });
        }
      });
    });

    req.on("error", () => resolve({ isRunning: false }));
    req.on("timeout", () => {
      req.destroy();
      resolve({ isRunning: false });
    });
  });
}

async function waitForBackendReady(maxWaitMs = 15000) {
  const startTime = Date.now();
  while (Date.now() - startTime < maxWaitMs) {
    const status = await checkBackendHealth(800);
    if (status.isRunning) {
      return status;
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  return { isRunning: false };
}

function getListeningProcessOnPort(port) {
  try {
    if (process.platform === "win32") {
      const output = execSync("netstat -ano -p tcp", {
        encoding: "utf8",
        stdio: ["pipe", "pipe", "ignore"],
      });
      const lines = output.split(/\r?\n/);
      for (const line of lines) {
        const parts = line.trim().split(/\s+/);
        if (parts.length >= 5 && parts[1].endsWith(`:${port}`) && parts[3] === "LISTENING") {
          const pid = parseInt(parts[4], 10);
          if (!isNaN(pid) && pid > 0) {
            try {
              const taskInfo = execSync(`tasklist /fi "PID eq ${pid}" /fo csv /nh`, {
                encoding: "utf8",
                stdio: ["pipe", "pipe", "ignore"],
              });
              const procName = taskInfo.split(",")[0].replace(/"/g, "").trim().toLowerCase();
              return { pid, name: procName };
            } catch {
              return { pid, name: "unknown" };
            }
          }
        }
      }
    }
  } catch {
    // ignore
  }
  return null;
}

function printBanner(frontendUrl = "http://localhost:5173", dbConnected = true) {
  console.log(`\n${colors.bold}${colors.cyan}==============================================================${colors.reset}`);
  console.log(`${colors.bold}${colors.brightBlue}  🚀 CandiiQ AI — Development Environment Ready!${colors.reset}`);
  console.log(`${colors.bold}${colors.cyan}==============================================================${colors.reset}`);
  console.log(`  🌐 Frontend Application:  ${colors.bold}${colors.brightBlue}${colors.underline}${frontendUrl}${colors.reset}`);
  console.log(`  ⚙️  Backend API Server:    ${colors.bold}${colors.green}http://localhost:8000${colors.reset}`);
  console.log(`  🩺 API Health Check:      ${colors.bold}${colors.green}http://localhost:8000/api/health${colors.reset}`);
  console.log(`  💳 Payment Mode:          ${colors.bold}${colors.yellow}DEMO & Live Razorpay Active${colors.reset}`);
  if (!dbConnected) {
    console.log(`  ⚠️  Database Status:       ${colors.bold}${colors.yellow}Connecting / IP Allowlist Check Required${colors.reset}`);
  } else {
    console.log(`  🗄️  Database Status:       ${colors.bold}${colors.green}MongoDB Atlas Connected${colors.reset}`);
  }
  console.log(`${colors.bold}${colors.cyan}==============================================================${colors.reset}\n`);
}

async function main() {
  console.log(`${colors.dim}Checking existing services...${colors.reset}`);
  let backendStatus = await checkBackendHealth();

  let backendProc = null;

  if (backendStatus.isRunning && backendStatus.healthy) {
    console.log(
      `${colors.magenta}[backend]${colors.reset} ${colors.green}✔ Existing CandiiQ AI backend is active on http://localhost:8000.${colors.reset}`
    );
  } else {
    // Check if an unresponsive process is occupying port 8000
    const portProc = getListeningProcessOnPort(8000);
    if (portProc) {
      if (portProc.name === "node.exe") {
        console.log(
          `${colors.magenta}[backend]${colors.reset} ${colors.yellow}Releasing port 8000 from orphaned Node process (PID ${portProc.pid})...${colors.reset}`
        );
        try {
          execSync(`taskkill /pid ${portProc.pid} /F`, { stdio: "ignore" });
        } catch {
          // ignore
        }
      } else {
        console.warn(
          `${colors.magenta}[backend]${colors.reset} ${colors.yellow}⚠️ Port 8000 is occupied by ${portProc.name} (PID ${portProc.pid}). Preserving unrelated process.${colors.reset}`
        );
      }
    }

    console.log(`${colors.magenta}[backend]${colors.reset} Starting backend server on port 8000...`);
    const nodemonCli = path.join(serverDir, "node_modules", "nodemon", "bin", "nodemon.js");
    backendProc = spawn(process.execPath, [nodemonCli, "index.js"], {
      cwd: serverDir,
      stdio: ["inherit", "pipe", "pipe"],
    });

    spawnedProcesses.push(backendProc);

    backendProc.stdout.on("data", (data) => {
      const lines = data.toString().split(/\r?\n/);
      for (const line of lines) {
        if (line.trim()) {
          console.log(`${colors.magenta}[backend]${colors.reset} ${line}`);
        }
      }
    });

    backendProc.stderr.on("data", (data) => {
      const lines = data.toString().split(/\r?\n/);
      for (const line of lines) {
        if (line.trim()) {
          console.error(`${colors.magenta}[backend]${colors.reset} ${line}`);
        }
      }
    });

    console.log(`${colors.dim}Waiting for backend API to become ready...${colors.reset}`);
    backendStatus = await waitForBackendReady(15000);
    if (backendStatus.isRunning) {
      console.log(`${colors.magenta}[backend]${colors.reset} ${colors.green}✔ Backend API server is ready on http://localhost:8000!${colors.reset}`);
    } else {
      console.warn(`${colors.magenta}[backend]${colors.reset} ${colors.yellow}⚠️ Backend took longer than expected to report ready, proceeding with frontend startup.${colors.reset}`);
    }
  }

  console.log(`${colors.cyan}[frontend]${colors.reset} Starting Vite development server...`);
  const clientPortProc = getListeningProcessOnPort(5173);
  if (clientPortProc && clientPortProc.name === "node.exe") {
    console.log(
      `${colors.cyan}[frontend]${colors.reset} ${colors.yellow}Releasing port 5173 from previous orphaned Vite instance (PID ${clientPortProc.pid})...${colors.reset}`
    );
    try {
      execSync(`taskkill /pid ${clientPortProc.pid} /F`, { stdio: "ignore" });
    } catch {
      // ignore
    }
  }

  const viteCli = path.join(clientDir, "node_modules", "vite", "bin", "vite.js");
  const frontendProc = spawn(process.execPath, [viteCli], {
    cwd: clientDir,
    stdio: ["inherit", "pipe", "pipe"],
  });

  spawnedProcesses.push(frontendProc);

  let bannerShown = false;
  const isDbConnected = Boolean(backendStatus?.data?.database?.connected);

  frontendProc.stdout.on("data", (data) => {
    const raw = data.toString();
    const lines = raw.split(/\r?\n/);

    for (const line of lines) {
      if (line.trim()) {
        console.log(`${colors.cyan}[frontend]${colors.reset} ${line}`);
      }

      // Detect Vite's local URL announcement
      const match = line.match(/(https?:\/\/(localhost|127\.0\.0\.1):\d+)/i);
      if (match && !bannerShown) {
        bannerShown = true;
        const detectedUrl = match[1];
        setTimeout(() => printBanner(detectedUrl, isDbConnected), 300);
      }
    }
  });

  frontendProc.stderr.on("data", (data) => {
    const lines = data.toString().split(/\r?\n/);
    for (const line of lines) {
      if (line.trim()) {
        console.error(`${colors.cyan}[frontend]${colors.reset} ${line}`);
      }
    }
  });

  // Fallback banner if Vite output wasn't matched within 3 seconds
  setTimeout(() => {
    if (!bannerShown) {
      bannerShown = true;
      printBanner("http://localhost:5173", isDbConnected);
    }
  }, 3000);
}

function cleanup() {
  console.log(`\n${colors.yellow}Shutting down development processes...${colors.reset}`);
  for (const proc of spawnedProcesses) {
    try {
      if (process.platform === "win32") {
        execSync(`taskkill /pid ${proc.pid} /T /F`, { stdio: "ignore" });
      } else {
        proc.kill("SIGTERM");
      }
    } catch {
      // ignore cleanup errors
    }
  }
  process.exit(0);
}

process.on("SIGINT", cleanup);
process.on("SIGTERM", cleanup);

main().catch((err) => {
  console.error("Startup error:", err);
  cleanup();
});
