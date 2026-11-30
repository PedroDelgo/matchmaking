import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import test from "node:test";
import {
  inspectSetup,
  isPrivateIPv4,
  lanAddresses,
  readEnvironment,
  readPublicConfig,
} from "./mobile-setup.mjs";

const ip = "192.168.20.6";
const interfaces = {
  WiFi: [{ family: "IPv4", internal: false, address: ip }],
  Ethernet: [{ family: 4, internal: false, address: "10.2.0.4" }],
  Loopback: [{ family: "IPv4", internal: true, address: "127.0.0.1" }],
  Empty: undefined,
  IPv6: [{ family: "IPv6", internal: false, address: "fe80::1" }],
  LinkLocal: [{ family: "IPv4", internal: false, address: "169.254.4.1" }],
};
const config = (
  host = "127.0.0.1",
  callback = "http://127.0.0.1:8081/auth/callback",
) => `
[api]
enabled = true
port = 54321
[auth]
enabled = true
site_url = "http://localhost:8081"
external_url = "http://${host}:54321/auth/v1"
jwt_issuer = "http://127.0.0.1:54321/auth/v1"
additional_redirect_urls = [
  "${callback}", # exact callback; trailing comma is valid TOML
]
[auth.email]
enabled = false # must not override auth.enabled
[realtime]
enabled = true
`;
const env = (host = "127.0.0.1") => ({
  EXPO_PUBLIC_SUPABASE_URL: `http://${host}:54321`,
  EXPO_PUBLIC_MATCHMAKING_API_URL: `http://${host}:8090`,
  EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_public_fixture",
  MATCHMAKING_INVITE_BASE_URL: `http://${host}:8081`,
  MATCHMAKING_DEV_HOST: host,
  CORS_ORIGINS: `http://localhost:8081,http://127.0.0.1:8081${host === "127.0.0.1" ? "" : `,http://${host}:8081`}`,
});
const errorCodes = (report) =>
  report.checks
    .filter(({ level }) => level === "error")
    .map(({ code }) => code);

test("web loopback stays separate from Android and preserves explicit callback", () => {
  const report = inspectSetup({ env: env(), configText: config(), interfaces });
  assert.equal(report.ready, true);
  assert.equal(report.endpoints.auth, "http://127.0.0.1:54321");
  assert.equal(report.callback, "http://127.0.0.1:8081/auth/callback");
  assert.deepEqual(report.assignedPrivateAddresses, ["10.2.0.4", ip]);
  assert(report.commands.includes("npm.cmd run web"));
});

test("USB plans only three ADB reverse ports and preserves loopback identity with an installed callback", () => {
  const report = inspectSetup({
    mode: "usb",
    env: env(),
    configText: config("127.0.0.1", "matchmaking://auth/callback"),
  });
  assert.equal(report.ready, true);
  assert.equal(report.callback, "matchmaking://auth/callback");
  assert.equal(report.emailExternalUrl, "http://127.0.0.1:54321/auth/v1");
  assert.equal(report.jwtIssuer, report.emailExternalUrl);
  assert.deepEqual(report.endpoints, {
    auth: "http://127.0.0.1:54321",
    api: "http://127.0.0.1:8090",
    web: "http://127.0.0.1:8081",
  });
  assert.deepEqual(
    report.commands.filter((command) => command.startsWith("adb ")),
    [
      "adb -d reverse tcp:8081 tcp:8081",
      "adb -d reverse tcp:8090 tcp:8090",
      "adb -d reverse tcp:54321 tcp:54321",
    ],
  );
  assert(
    report.commands.includes(
      "npx.cmd expo start --dev-client --localhost --clear --port 8081",
    ),
  );
  assert(
    report.checks.some(
      ({ code, level }) => code === "USB_UNVERIFIED" && level === "warn",
    ),
  );
  assert(!report.commands.join("\n").includes("--lan"));
});

test("USB refuses LAN origins, wildcard binds and callbacks from another device destination", () => {
  const callback = "matchmaking://auth/callback";
  const report = inspectSetup({
    mode: "usb",
    env: { ...env(ip), MATCHMAKING_DEV_HOST: "0.0.0.0" },
    configText: config(ip, callback),
  });
  for (const code of [
    "EXPO_PUBLIC_SUPABASE_URL",
    "EXPO_PUBLIC_MATCHMAKING_API_URL",
    "EMAIL_EXTERNAL_URL",
    "CORS_ORIGINS",
    "API_BIND",
    "INVITE_ORIGIN",
  ])
    assert(errorCodes(report).includes(code));
  for (const cors of ["*", `http://${ip}:8081`, "https://app.fixture.example"])
    assert(
      errorCodes(
        inspectSetup({
          mode: "usb",
          env: { ...env(), CORS_ORIGINS: cors },
          configText: config("127.0.0.1", callback),
        }),
      ).includes("CORS_ORIGINS"),
    );
  assert.throws(() => inspectSetup({ mode: "usb", ip }), /somente ao modo android/);
  for (const invalidCallback of [
    `exp://${ip}:8081/--/auth/callback`,
    "exp://localhost:8081/--/auth/callback",
    "exp://127.0.0.1:8082/--/auth/callback",
    `${callback}?code=private_fixture`,
  ])
    assert.throws(
      () => inspectSetup({ mode: "usb", callback: invalidCallback }),
      /Callback Android/,
    );
});

test("USB Expo Go is a separate exact PKCE callback and requires its own allowlist entry", () => {
  const callback = "exp://127.0.0.1:8081/--/auth/callback";
  const report = inspectSetup({
    mode: "usb",
    callback,
    env: env(),
    configText: config("127.0.0.1", callback),
  });
  assert.equal(report.ready, true);
  assert.equal(report.callback, callback);
  assert(
    report.commands.includes(
      "npx.cmd expo start --go --localhost --clear --port 8081",
    ),
  );
  assert.deepEqual(
    errorCodes(
      inspectSetup({
        mode: "usb",
        callback,
        env: env(),
        configText: config("127.0.0.1", "matchmaking://auth/callback"),
      }),
    ),
    ["CALLBACK_ALLOWLIST"],
  );
});

test("Android requires an assigned RFC1918 address and never chooses an interface", () => {
  for (const value of [
    undefined,
    "0.0.0.0",
    "127.0.0.1",
    "8.8.8.8",
    "169.254.2.3",
    "192.168.20.7",
    "192.168.20.999",
    "192.168.020.6",
  ])
    assert.throws(
      () => inspectSetup({ mode: "android", ip: value, interfaces }),
      /IPv4 privado atribuído/,
    );
  assert.deepEqual(lanAddresses(interfaces), ["10.2.0.4", ip]);
  assert.equal(isPrivateIPv4("172.31.255.254"), true);
  assert.equal(isPrivateIPv4("172.32.0.1"), false);
  assert.equal(isPrivateIPv4("172.15.0.1"), false);
});

test("LAN distinguishes navigable email URL, loopback issuer and Expo Go redirect", () => {
  const callback = `exp://${ip}:8081/--/auth/callback`;
  const report = inspectSetup({
    mode: "android",
    ip,
    interfaces,
    env: env(ip),
    configText: config(ip, callback),
  });
  assert.equal(report.ready, true);
  assert.equal(report.emailExternalUrl, `http://${ip}:54321/auth/v1`);
  assert.equal(report.jwtIssuer, "http://127.0.0.1:54321/auth/v1");
  assert.equal(report.callback, callback);
  assert(
    report.checks.some(
      ({ code, level }) => code === "AUTH_SITE_URL" && level === "warn",
    ),
  );
  assert(report.commands.includes("npx.cmd expo start --go --lan --clear"));
  assert(!report.commands.some((command) => command.includes("--dev-client")));
  const invalid = inspectSetup({
    mode: "android",
    ip,
    interfaces,
    env: env(ip),
    configText: config(),
  });
  assert.deepEqual(errorCodes(invalid), [
    "EMAIL_EXTERNAL_URL",
    "CALLBACK_ALLOWLIST",
  ]);
  const wrongIssuer = inspectSetup({
    mode: "android",
    ip,
    interfaces,
    env: env(ip),
    configText: config(ip, callback).replace(
      'jwt_issuer = "http://127.0.0.1',
      `jwt_issuer = "http://${ip}`,
    ),
  });
  assert(errorCodes(wrongIssuer).includes("JWT_ISSUER"));
});

test("installed callback is an explicit separate choice and ambiguous/injected callbacks fail", () => {
  const callback = "matchmaking://auth/callback";
  const report = inspectSetup({
    mode: "android",
    ip,
    interfaces,
    callback,
    env: env(ip),
    configText: config(ip, callback),
  });
  assert.equal(report.ready, true);
  assert(
    report.commands.includes("npx.cmd expo start --dev-client --lan --clear"),
  );
  assert(!report.commands.some((command) => command.includes("--go")));
  for (const value of [
    "exp://192.168.20.7:8081/--/auth/callback",
    "exp://192.168.20.6:8082/--/auth/callback",
    `${callback}?token=secret`,
    `${callback}' ; Invoke-Expression bad`,
  ])
    assert.throws(
      () => inspectSetup({ mode: "android", ip, interfaces, callback: value }),
      /Callback Android/,
    );
});

test("divergent public/server origins and broad CORS cannot pass a LAN inspection", () => {
  const callback = `exp://${ip}:8081/--/auth/callback`;
  const report = inspectSetup({
    mode: "android",
    ip,
    interfaces,
    env: { ...env(), CORS_ORIGINS: "*" },
    configText: config(ip, callback),
  });
  assert.deepEqual(errorCodes(report), [
    "EXPO_PUBLIC_SUPABASE_URL",
    "EXPO_PUBLIC_MATCHMAKING_API_URL",
    "CORS_ORIGINS",
    "API_BIND",
    "INVITE_ORIGIN",
  ]);
  for (const cors of [
    `http://${ip}:8081,http://public.example:80`,
    `http://${ip}:8081,http://0.0.0.0:8081`,
    `http://${ip}:8081/`,
  ])
    assert(
      errorCodes(
        inspectSetup({
          mode: "android",
          ip,
          interfaces,
          env: { ...env(ip), CORS_ORIGINS: cors },
          configText: config(ip, callback),
        }),
      ).includes("CORS_ORIGINS"),
    );
});

test("staging accepts only three explicit HTTPS DNS origins and makes no local server plan", () => {
  const endpoints = {
    authUrl: "https://auth.fixture.example",
    apiUrl: "https://api.fixture.example",
    webUrl: "https://app.fixture.example",
  };
  const remoteEnv = {
    ...env(),
    EXPO_PUBLIC_SUPABASE_URL: endpoints.authUrl,
    EXPO_PUBLIC_MATCHMAKING_API_URL: endpoints.apiUrl,
    MATCHMAKING_INVITE_BASE_URL: endpoints.webUrl,
    CORS_ORIGINS: endpoints.webUrl,
  };
  const report = inspectSetup({
    mode: "staging",
    ...endpoints,
    env: remoteEnv,
  });
  assert.equal(report.ready, true);
  assert.equal(report.callback, "https://app.fixture.example/auth/callback");
  assert.deepEqual(report.commands, []);
  assert(report.checks.some(({ code }) => code === "STAGING_MANUAL"));
  assert.throws(() => inspectSetup({ mode: "staging" }), /Staging exige/);
  for (const authUrl of [
    "http://auth.fixture.example",
    "https://127.0.0.1",
    "https://192.168.1.2",
    "https://user:password@auth.fixture.example",
    "https://auth.fixture.example?token=secret",
    "https://auth.fixture.example/#token",
    "https://foo'bar.example",
    "https://auth.fixture.example\\other",
  ])
    assert.throws(
      () => inspectSetup({ mode: "staging", ...endpoints, authUrl }),
      /Staging exige/,
    );
});

test("private keys and suspicious Expo variables are refused without echoing their values", () => {
  const privateValue = "sb_secret_never_include_this_fixture_in_output";
  const report = inspectSetup({
    env: {
      ...env(),
      EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: privateValue,
      EXPO_PUBLIC_DATABASE_URL:
        "postgres://user:private_fixture_password@host/db",
    },
    configText: config(),
  });
  assert(errorCodes(report).includes("PUBLIC_KEY"));
  assert(errorCodes(report).includes("PRIVATE_PUBLIC_ENV"));
  const output = JSON.stringify(report);
  assert(!output.includes(privateValue));
  assert(!output.includes("private_fixture_password"));
  const jwt = (role) =>
    `header.${Buffer.from(JSON.stringify({ role })).toString("base64url")}.signature`;
  assert(
    !errorCodes(
      inspectSetup({
        env: { ...env(), EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: jwt("anon") },
        configText: config(),
      }),
    ).includes("PUBLIC_KEY"),
  );
  assert(
    errorCodes(
      inspectSetup({
        env: {
          ...env(),
          EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: jwt("service_role"),
        },
        configText: config(),
      }),
    ).includes("PUBLIC_KEY"),
  );
});

test("public config parser handles comments/multiline arrays and isolates sections", () => {
  const parsed = readPublicConfig(config());
  assert.equal(parsed["auth.enabled"], true);
  assert.deepEqual(parsed["auth.additional_redirect_urls"], [
    "http://127.0.0.1:8081/auth/callback",
  ]);
  assert.equal(
    readPublicConfig(
      '[auth]\nexternal_url = "https://auth.fixture.example/#fragment" # comment',
    )["auth.external_url"],
    "https://auth.fixture.example/#fragment",
  );
  assert.equal(
    readPublicConfig("[auth]\nexternal_url = invalid")["auth.external_url"],
    null,
  );
  assert.deepEqual(
    readEnvironment(
      'export EXPO_PUBLIC_SUPABASE_URL="http://127.0.0.1:54321"\n# comment\nPORT=8090 # comment',
    ),
    { EXPO_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321", PORT: "8090" },
  );
});

test("CLI inspection preserves files and never echoes administrative/sensitive inputs", () => {
  const repository = fileURLToPath(new URL("../", import.meta.url));
  const files = [
    ".env.local",
    "supabase/config.toml",
    "supabase/signing_keys.json",
    "backend/.invite-pepper",
  ].map((name) => resolve(repository, name));
  const hashes = () =>
    files.map((path) =>
      existsSync(path)
        ? createHash("sha256").update(readFileSync(path)).digest("hex")
        : null,
    );
  const before = hashes();
  const secrets = [
    "private_fake_dsn_fixture",
    "private_pepper_fixture",
    "private_url_password_fixture",
  ];
  const child = spawnSync(
    process.execPath,
    [resolve(repository, "scripts/mobile-setup.mjs"), "--json"],
    {
      encoding: "utf8",
      windowsHide: true,
      env: {
        ...process.env,
        ...env(),
        DATABASE_URL: secrets[0],
        MATCHMAKING_INVITE_PEPPER: secrets[1],
        EXPO_PUBLIC_MATCHMAKING_API_URL: `http://user:${secrets[2]}@127.0.0.1:8090`,
      },
    },
  );
  assert.equal(child.error, undefined);
  assert.equal(child.status, 1);
  assert(
    errorCodes(JSON.parse(child.stdout)).includes(
      "EXPO_PUBLIC_MATCHMAKING_API_URL",
    ),
  );
  for (const secret of secrets)
    assert(!`${child.stdout}${child.stderr}`.includes(secret));
  assert.deepEqual(hashes(), before);
  const usb = spawnSync(
    process.execPath,
    [resolve(repository, "scripts/mobile-setup.mjs"), "--mode", "usb", "--json"],
    { encoding: "utf8", windowsHide: true, env: { ...process.env, ...env() } },
  );
  assert.equal(usb.error, undefined);
  const usbReport = JSON.parse(usb.stdout);
  assert.equal(usbReport.mode, "usb");
  assert.equal(usbReport.callback, "matchmaking://auth/callback");
  assert(usbReport.checks.some(({ code }) => code === "USB_UNVERIFIED"));
  assert.deepEqual(hashes(), before);
  const invalid = spawnSync(
    process.execPath,
    [
      resolve(repository, "scripts/mobile-setup.mjs"),
      "--mode",
      "android",
      "--ip",
      "private_bad_input_fixture",
    ],
    { encoding: "utf8", windowsHide: true },
  );
  assert.equal(invalid.status, 1);
  assert.match(invalid.stderr, /IPv4 privado atribuído/);
  assert(!invalid.stderr.includes("private_bad_input_fixture"));
});
