// No project env file, existing cluster, bind mount or image download.
import { execFileSync, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { mkdtemp, rm } from "node:fs/promises";
import { resolve } from "node:path";
const docker = (...args: string[]) =>
  execFileSync("docker", ["--context", "desktop-linux", ...args], {
    encoding: "utf8",
    windowsHide: true,
  }).trim();
assert.match(
  docker(
    "context",
    "inspect",
    "desktop-linux",
    "--format",
    "{{.Endpoints.docker.Host}}",
  ),
  /^npipe:.*dockerDesktopLinuxEngine$/,
);
const pass = randomBytes(32).toString("hex"),
  role = "fixture_" + randomBytes(8).toString("hex");
const id = docker(
  "run",
  "--pull=never",
  "--rm",
  "--detach",
  "--tmpfs",
  "/var/lib/postgresql/data:rw",
  "--publish",
  "127.0.0.1::5432",
  "-e",
  "POSTGRES_USER=" + role,
  "-e",
  "POSTGRES_PASSWORD=" + pass,
  "postgres:17-alpine",
  "-c",
  "wal_level=logical",
);
assert.match(id, /^[a-f0-9]{64}$/);
try {
  const address = docker("port", id, "5432/tcp");
  assert.match(address, /^127\.0\.0\.1:\d+$/);
  for (let i = 0; i < 60; i++) {
    try {
      docker(
        "exec",
        id,
        "pg_isready",
        "-h",
        "127.0.0.1",
        "-U",
        role,
        "-d",
        "postgres",
      );
      break;
    } catch {
      await delay(500);
    }
  }
  docker(
    "exec",
    id,
    "psql",
    "-v",
    "ON_ERROR_STOP=1",
    "-U",
    role,
    "-d",
    "postgres",
    "-c",
    "create role anon;create role authenticated;create role service_role;",
  );
  const dir = await mkdtemp(resolve("backend", ".test-bundle-"));
  try {
    const bundle = resolve(dir, "server.mjs");
    await build({
      entryPoints: ["backend/src/server.ts"],
      bundle: true,
      platform: "node",
      target: "node24",
      format: "esm",
      packages: "external",
      outfile: bundle,
    });
    const web = process.argv[2];
    for (const mode of web ? ["web"] : ["fresh", "upgrade"]) {
      const env: NodeJS.ProcessEnv = {
        NODE_ENV: "test",
        PATH: process.env.PATH,
        SystemRoot: process.env.SystemRoot,
        TEMP: process.env.TEMP,
        TMP: process.env.TMP,
        MATCHMAKING_TEST_DATABASE_URL:
          "postgres://" + role + ":" + pass + "@" + address + "/postgres",
        MM_TEST_BUNDLE: bundle,
        MM_TEST_MODE: mode,
        MM_TEST_WEB: web,
        PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH:
          process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
      };
      console.log("Isolated PostgreSQL 17", mode);
      const result = spawnSync(
        process.execPath,
        ["--import", "tsx", "backend/test/run-database.ts"],
        { env, stdio: "inherit", windowsHide: true },
      );
      assert.equal(result.status, 0);
    }
  } finally {
    assert.ok(dir.startsWith(resolve("backend", ".test-bundle-")));
    await rm(dir, { recursive: true, force: true });
  }
} finally {
  docker("stop", "-t", "3", id);
}
