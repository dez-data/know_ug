import { cpSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { execFileSync, spawn } from "node:child_process";
import { createServer } from "node:net";
import { request as httpRequest } from "node:http";

const root = process.cwd();
const temp = mkdtempSync(join(tmpdir(), "know-uganda-production-"));
const excluded = [".git", ".next", "node_modules", ".studio", "app/studio", "app/api/studio"];

cpSync(root, temp, {
  recursive: true,
  filter: (source) => {
    const rel = relative(root, source).replace(/\\/g, "/");
    return !excluded.some((entry) => rel === entry || rel.startsWith(`${entry}/`));
  },
});
for (const studioPath of [join(temp, "app", "studio"), join(temp, "app", "api", "studio")]) {
  rmSync(studioPath, { recursive: true, force: true });
}
cpSync(join(root, "node_modules"), join(temp, "node_modules"), { recursive: true });

const npmCli = process.env.npm_execpath;
if (!npmCli) throw new Error("npm CLI was not found.");
const resolvedNpmCli = npmCli;

function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      if (!address || typeof address === "string") return reject(new Error("Could not allocate a port."));
      server.close(() => resolve(address.port));
    });
  });
}

async function waitForServer(url: string) {
  const deadline = Date.now() + 60_000;
  while (Date.now() < deadline) {
    try {
      await fetch(url);
      return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
  }
  throw new Error(`Server did not start: ${url}`);
}

function requestStatus(port: number, path: string, host?: string): Promise<number> {
  return new Promise((resolve, reject) => {
    const request = httpRequest({ hostname: "127.0.0.1", port, path, method: "GET", headers: host ? { Host: host } : undefined }, (response) => {
      response.resume();
      response.on("end", () => resolve(response.statusCode ?? 0));
    });
    request.on("error", reject);
    request.end();
  });
}

async function main() {
  try {
    for (const script of ["validate:guides", "validate:translations", "build:kb"]) {
      execFileSync(process.execPath, [resolvedNpmCli, "run", script], { cwd: temp, stdio: "inherit", env: { ...process.env, STUDIO_ENABLED: "false" } });
    }
    execFileSync(process.execPath, [join(temp, "node_modules", "next", "dist", "bin", "next"), "build"], {
      cwd: temp,
      stdio: "inherit",
      env: { ...process.env, NODE_ENV: "production", STUDIO_ENABLED: "false" },
    });

    const port = await freePort();
    const server = spawn(process.execPath, [join(temp, "node_modules", "next", "dist", "bin", "next"), "start", "-H", "127.0.0.1", "-p", String(port)], {
      cwd: temp,
      stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env, NODE_ENV: "production", STUDIO_ENABLED: "false" },
    });
    server.stdout.resume();
    server.stderr.resume();
    await waitForServer(`http://127.0.0.1:${port}/`);

    const studioPaths = [
      "/studio",
      "/studio/guides",
      "/studio/guides/apply-national-id",
      "/studio/import",
      "/studio/translate",
      "/studio/review",
      "/studio/test",
      "/studio/publish",
      "/studio/history",
      "/en/studio",
      "/lug/studio",
      "/nyn/studio",
      "/ach/studio",
      "/api/studio/session",
      "/api/studio/action",
      "/api/studio/workflow",
    ];
    for (const path of studioPaths) {
      for (const host of ["127.0.0.1", "example.invalid"]) {
        const status = await requestStatus(port, path, host);
        if (status !== 404) throw new Error(`${host} ${path} returned ${status}, expected 404`);
      }
    }

    for (const path of ["/", "/guides", "/guides/apply-national-id"]) {
      const status = await requestStatus(port, path);
      if (status !== 200) throw new Error(`${path} returned ${status}, expected 200`);
    }
    console.log("Production Studio isolation verification passed.");
    server.kill("SIGTERM");
    await new Promise((resolve) => {
      if (server.exitCode !== null) return resolve(undefined);
      server.once("exit", () => resolve(undefined));
      setTimeout(() => resolve(undefined), 5_000);
    });
  } catch (error) {
    throw error;
  } finally {
    rmSync(join(temp, "node_modules"), { recursive: true, force: true });
    rmSync(temp, { recursive: true, force: true });
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
