import { readFileSync } from "node:fs";
import { Buffer } from "node:buffer";
import { isIP } from "node:net";
import { networkInterfaces } from "node:os";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const repository = fileURLToPath(new URL("../", import.meta.url));
const loopback = "http://127.0.0.1";
const modes = ["web", "android", "usb", "staging"];
class SetupError extends Error {}

export function isPrivateIPv4(value) {
  return (
    isIP(value) === 4 &&
    /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(value)
  );
}

export function lanAddresses(interfaces) {
  return [
    ...new Set(
      Object.values(interfaces).flatMap((entries) =>
        (entries ?? [])
          .filter(
            (entry) =>
              !entry.internal &&
              ["IPv4", 4].includes(entry.family) &&
              isPrivateIPv4(entry.address),
          )
          .map((entry) => entry.address),
      ),
    ),
  ].sort();
}

// Read only the public fields this tool needs. Other values (including keys)
// never become part of a diagnostic or output template.
export function readEnvironment(text) {
  const values = {};
  for (const line of text.split(/\r?\n/)) {
    const match =
      /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/.exec(line);
    if (!match) continue;
    let value = match[2];
    if (/^["']/.test(value)) {
      if (value.at(-1) !== value[0]) continue;
      value = value.slice(1, -1);
    } else value = value.replace(/\s+#.*$/, "").trim();
    values[match[1]] = value;
  }
  return values;
}

// This intentionally accepts a narrow TOML subset for the known settings,
// including multiline string arrays and comments; it does not rewrite TOML.
function withoutComment(line) {
  let quote = null;
  for (let index = 0; index < line.length; index++) {
    const character = line[index];
    if (quote) {
      if (character === "\\" && quote === '"') index++;
      else if (character === quote) quote = null;
    } else if (["'", '"'].includes(character)) quote = character;
    else if (character === "#") return line.slice(0, index);
  }
  return line;
}

export function readPublicConfig(text) {
  const values = {};
  let section = "";
  const lines = text.split(/\r?\n/).map(withoutComment);
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index].trim();
    const heading = /^\[([\w.]+)\]$/.exec(line);
    if (heading) {
      section = heading[1];
      continue;
    }
    const match = /^(\w+)\s*=\s*(.+)$/.exec(line);
    if (!match || !["auth", "api", "realtime"].includes(section)) continue;
    const name = `${section}.${match[1]}`;
    if (
      ![
        "auth.site_url",
        "auth.external_url",
        "auth.jwt_issuer",
        "auth.additional_redirect_urls",
        "api.port",
        "api.enabled",
        "auth.enabled",
        "realtime.enabled",
      ].includes(name)
    )
      continue;
    let literal = match[2].trim();
    if (literal.startsWith("[")) {
      while (!literal.endsWith("]") && index + 1 < lines.length)
        literal += lines[++index].trim();
    }
    try {
      values[name] =
        literal.startsWith("'") && literal.endsWith("'")
          ? literal.slice(1, -1)
          : JSON.parse(literal.replace(/,\s*\]$/, "]"));
    } catch {
      values[name] = null;
    }
  }
  return values;
}

function origin(value, remote = false) {
  if (typeof value !== "string" || !value || value.includes("\\")) return null;
  try {
    const url = new URL(value);
    if (
      url.username ||
      url.password ||
      url.search ||
      url.hash ||
      !["", "/"].includes(url.pathname) ||
      !["http:", "https:"].includes(url.protocol)
    )
      return null;
    if (!/^[a-z0-9.-]+$/i.test(url.hostname) || url.hostname.includes(".."))
      return null;
    if (
      remote &&
      (url.protocol !== "https:" ||
        ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) ||
        isIP(url.hostname) !== 0 ||
        url.hostname.endsWith(".local"))
    )
      return null;
    return url.origin;
  } catch {
    return null;
  }
}

function allowedCorsOrigin(value, mode) {
  if (origin(value) !== value || value.includes("*")) return false;
  if (mode === "usb")
    return ["http://localhost:8081", `${loopback}:8081`].includes(value);
  const url = new URL(value);
  return (
    url.protocol === "https:" ||
    (mode !== "staging" &&
      url.protocol === "http:" &&
      ((["localhost", "127.0.0.1"].includes(url.hostname) &&
        Boolean(url.port)) ||
        (mode === "android" && isPrivateIPv4(url.hostname))))
  );
}

function publicKeyIsValid(value) {
  if (typeof value !== "string") return false;
  if (/^sb_publishable_[A-Za-z0-9_-]+$/.test(value)) return true;
  try {
    const pieces = value.split(".");
    return (
      pieces.length === 3 &&
      JSON.parse(Buffer.from(pieces[1], "base64url").toString("utf8")).role ===
        "anon"
    );
  } catch {
    return false;
  }
}

export function inspectSetup({
  mode = "web",
  ip,
  callback,
  authUrl,
  apiUrl,
  webUrl,
  interfaces = {},
  env = {},
  configText = "",
} = {}) {
  const checks = [],
    addresses = lanAddresses(interfaces);
  const add = (level, code, message) => checks.push({ level, code, message });
  if (!modes.includes(mode))
    throw new SetupError("Modo inválido. Use web, android, usb ou staging.");
  const native = mode === "android" || mode === "usb";
  if (mode === "android" && (!isPrivateIPv4(ip) || !addresses.includes(ip)))
    throw new SetupError(
      "Android exige --ip com IPv4 privado atribuído a uma interface local ativa; nenhuma interface é escolhida automaticamente.",
    );
  if (mode !== "android" && ip)
    throw new SetupError("--ip pertence somente ao modo android.");
  if (mode !== "staging" && [authUrl, apiUrl, webUrl].some(Boolean))
    throw new SetupError(
      "URLs de destino explícitas pertencem ao modo staging.",
    );
  const host = mode === "android" ? `http://${ip}` : loopback;
  const endpoints =
    mode === "staging"
      ? {
          auth: origin(authUrl, true),
          api: origin(apiUrl, true),
          web: origin(webUrl, true),
        }
      : { auth: `${host}:54321`, api: `${host}:8090`, web: `${host}:8081` };
  if (Object.values(endpoints).some((value) => !value))
    throw new SetupError(
      "Staging exige --auth-url, --api-url e --web-url: origens HTTPS explícitas, sem credenciais, IP, query ou fragmento.",
    );
  const expectedCallback =
    native
      ? (callback ??
        (mode === "usb"
          ? "matchmaking://auth/callback"
          : `exp://${ip}:8081/--/auth/callback`))
      : `${endpoints.web}/auth/callback`;
  if (
    callback &&
    (!native ||
      ![
        `exp://${mode === "usb" ? "127.0.0.1" : ip}:8081/--/auth/callback`,
        "matchmaking://auth/callback",
      ].includes(callback))
  )
    throw new SetupError(
      "Callback Android deve ser a URL Expo Go exata deste destino/8081 ou matchmaking://auth/callback para build instalado.",
    );
  const config = readPublicConfig(configText);
  const expectedIssuer =
    mode === "staging"
      ? `${endpoints.auth}/auth/v1`
      : `${loopback}:54321/auth/v1`;
  const expectedExternal = `${endpoints.auth}/auth/v1`;
  const fields = [
    ["EXPO_PUBLIC_SUPABASE_URL", endpoints.auth],
    ["EXPO_PUBLIC_MATCHMAKING_API_URL", endpoints.api],
  ];
  for (const [name, expected] of fields)
    add(
      origin(env[name]) === expected ? "ok" : "error",
      name,
      origin(env[name]) === expected
        ? `${name} corresponde ao destino.`
        : `${name} ausente, inválida ou divergente; use a origem indicada no plano.`,
    );
  add(
    publicKeyIsValid(env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY) ? "ok" : "error",
    "PUBLIC_KEY",
    publicKeyIsValid(env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY)
      ? "Chave do cliente tem formato público; valor omitido. Correspondência com o projeto ainda exige Auth real."
      : "Chave pública ausente/inválida; copie somente a publishable key do destino. Valor omitido.",
  );
  if (
    Object.keys(env).some((name) =>
      /^EXPO_PUBLIC_.*(?:SECRET|SERVICE_ROLE|DATABASE|PASSWORD|PEPPER|TOKEN)/i.test(
        name,
      ),
    )
  )
    add(
      "error",
      "PRIVATE_PUBLIC_ENV",
      "Há variável EXPO_PUBLIC com nome de segredo; remova-a do ambiente do cliente. Valores omitidos.",
    );
  if (mode === "staging") {
    add(
      "warn",
      "STAGING_MANUAL",
      "Este plano não provisiona staging. Configure Auth, allowlist e issuer no destino HTTPS; o TOML local não comprova o serviço remoto.",
    );
  } else {
    for (const name of ["api.enabled", "auth.enabled", "realtime.enabled"])
      add(
        config[name] === true ? "ok" : "error",
        name,
        config[name] === true
          ? `${name} habilitado no TOML; estado em execução não foi consultado.`
          : `${name} precisa estar habilitado no TOML.`,
      );
    add(
      config["api.port"] === 54321 ? "ok" : "error",
      "API_PORT",
      "Porta esperada do proxy Auth/Data API/WebSocket: 54321.",
    );
    const site = origin(config["auth.site_url"]);
    const validSite = [
      `${loopback}:8081`,
      "http://localhost:8081",
      endpoints.web,
    ].includes(site);
    add(
      !validSite
        ? "error"
        : native && site !== endpoints.web
          ? "warn"
          : "ok",
      "AUTH_SITE_URL",
      !validSite
        ? "auth.site_url inválida/divergente para a prova local."
        : native && site !== endpoints.web
          ? "site_url permanece no PC: no telefone use sempre o callback explícito indicado; o fallback web loopback não abre o app."
          : "site_url corresponde à origem web local.",
    );
    add(
      config["auth.external_url"] === expectedExternal ? "ok" : "error",
      "EMAIL_EXTERNAL_URL",
      config["auth.external_url"] === expectedExternal
        ? "external_url corresponde ao endereço navegável dos e-mails."
        : "auth.external_url diverge: confirmação/recuperação precisa do endereço navegável indicado, especialmente no telefone.",
    );
    add(
      config["auth.jwt_issuer"] === expectedIssuer ? "ok" : "error",
      "JWT_ISSUER",
      config["auth.jwt_issuer"] === expectedIssuer
        ? "jwt_issuer loopback preservado para o verificador da API local."
        : "auth.jwt_issuer diverge do issuer loopback esperado pela API local; external_url LAN e issuer têm funções distintas.",
    );
    add(
      Array.isArray(config["auth.additional_redirect_urls"]) &&
        config["auth.additional_redirect_urls"].includes(expectedCallback)
        ? "ok"
        : "error",
      "CALLBACK_ALLOWLIST",
      Array.isArray(config["auth.additional_redirect_urls"]) &&
        config["auth.additional_redirect_urls"].includes(expectedCallback)
        ? "Callback exato presente na allowlist."
        : "Acrescente o callback exato do plano à auth.additional_redirect_urls; não use wildcard. Confirme Linking.createURL no runtime.",
    );
  }
  const cors =
    env.CORS_ORIGINS ?? "http://localhost:8081,http://127.0.0.1:8081";
  const corsEntries = cors.split(",");
  add(
    corsEntries.every((value) => allowedCorsOrigin(value, mode)) &&
      corsEntries.includes(endpoints.web)
      ? "ok"
      : "error",
    "CORS_ORIGINS",
    "CORS deve conter somente origens exatas permitidas e a origem web do plano. App nativo não envia Origin de navegador.",
  );
  if (mode !== "staging")
    add(
      (env.MATCHMAKING_DEV_HOST ?? "127.0.0.1") ===
        (mode === "android" ? ip : "127.0.0.1")
        ? "ok"
        : "error",
      "API_BIND",
      "MATCHMAKING_DEV_HOST deve corresponder ao IP do plano; nunca use 0.0.0.0.",
    );
  add(
    origin(env.MATCHMAKING_INVITE_BASE_URL ?? `${loopback}:8081`) ===
      endpoints.web
      ? "ok"
      : "error",
    "INVITE_ORIGIN",
    "MATCHMAKING_INVITE_BASE_URL deve corresponder à origem web indicada para links/QR navegáveis.",
  );
  if (mode === "android")
    add(
      "warn",
      "LAN_LIMITS",
      "IPv4 privado não comprova perfil Privado do Windows nem rede confiável. Verifique perfil/gateway/rota Wi-Fi antes de permitir LAN; nada foi alterado. Endereço atribuído não comprova firewall, acesso do telefone ou WebSocket. Auth web em HTTP LAN exige contexto seguro; use o app nativo ou prepare HTTPS confiável.",
    );
  if (mode === "usb")
    add(
      "warn",
      "USB_UNVERIFIED",
      "Plano USB exige exatamente um telefone autorizado no ADB e bindings do PC restritos a loopback, inclusive Docker/IPv6. Este diagnóstico não consulta ADB, listeners ou aparelho. Encaminhe somente 8081/8090/54321; nunca PostgreSQL/54322 ou Mailpit/54324. HTTP, WebSocket, Expo Go/build e retorno PKCE precisam de prova no S25; localhost sem reverse aponta ao próprio telefone.",
    );
  return {
    mode,
    endpoints,
    callback: expectedCallback,
    emailExternalUrl: expectedExternal,
    jwtIssuer: expectedIssuer,
    assignedPrivateAddresses: addresses,
    checks,
    ready: !checks.some(({ level }) => level === "error"),
    commands:
      mode === "staging"
        ? []
        : [
            ...(mode === "usb"
              ? [
                  "# Depois da auditoria de bindings e de autorizar exatamente um telefone USB:",
                  "adb -d reverse tcp:8081 tcp:8081",
                  "adb -d reverse tcp:8090 tcp:8090",
                  "adb -d reverse tcp:54321 tcp:54321",
                ]
              : []),
            `$env:MATCHMAKING_DEV_HOST = '${mode === "android" ? ip : "127.0.0.1"}'`,
            `$env:MATCHMAKING_INVITE_BASE_URL = '${endpoints.web}'`,
            `$env:CORS_ORIGINS = 'http://127.0.0.1:8081,http://localhost:8081${mode === "android" ? `,${endpoints.web}` : ""}'`,
            "npm.cmd run api:local",
            "# Em outro terminal, com a chave pública existente preservada:",
            `$env:EXPO_PUBLIC_SUPABASE_URL = '${endpoints.auth}'`,
            `$env:EXPO_PUBLIC_MATCHMAKING_API_URL = '${endpoints.api}'`,
            native
              ? expectedCallback === "matchmaking://auth/callback"
                ? `npx.cmd expo start --dev-client --${mode === "usb" ? "localhost" : "lan"} --clear${mode === "usb" ? " --port 8081" : ""}`
                : `npx.cmd expo start --go --${mode === "usb" ? "localhost" : "lan"} --clear${mode === "usb" ? " --port 8081" : ""}`
              : "npm.cmd run web",
          ],
  };
}

function optionalFile(path) {
  try {
    return readFileSync(path, "utf8");
  } catch (error) {
    if (error.code === "ENOENT") return "";
    throw error;
  }
}

export function main(args = process.argv.slice(2)) {
  if (args.includes("--help")) {
    process.stdout.write(
      "Inspeção sem alterações/serviços/rede.\nnode scripts/mobile-setup.mjs [--mode web|android|usb|staging] [--ip IPv4] [--callback URL] [--json]\nStaging: --auth-url HTTPS --api-url HTTPS --web-url HTTPS\nAndroid LAN padrão: Expo Go em 8081; build instalado: --callback matchmaking://auth/callback\nUSB: loopback e build instalado por padrão; Expo Go: --callback exp://127.0.0.1:8081/--/auth/callback. ADB e aparelho não são inspecionados.\n",
    );
    return 0;
  }
  const options = {};
  let json = false;
  const names = {
    "--mode": "mode",
    "--ip": "ip",
    "--callback": "callback",
    "--auth-url": "authUrl",
    "--api-url": "apiUrl",
    "--web-url": "webUrl",
  };
  for (let index = 0; index < args.length; index++) {
    const flag = args[index];
    if (flag === "--json" && !json) {
      json = true;
      continue;
    }
    if (
      !names[flag] ||
      options[names[flag]] !== undefined ||
      !args[index + 1] ||
      args[index + 1].startsWith("--")
    )
      throw new SetupError(
        "Argumento inválido ou repetido. Consulte --help; valores fornecidos não são registrados.",
      );
    options[names[flag]] = args[++index];
  }
  const report = inspectSetup({
    ...options,
    interfaces: networkInterfaces(),
    env: {
      ...readEnvironment(optionalFile(resolve(repository, ".env.local"))),
      ...process.env,
    },
    configText: readFileSync(
      resolve(repository, "supabase/config.toml"),
      "utf8",
    ),
  });
  if (json) process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  else {
    process.stdout.write(
      `Inspeção ${report.mode}; nenhum arquivo, serviço ou firewall alterado.\n`,
    );
    for (const [name, value] of Object.entries(report.endpoints))
      process.stdout.write(`${name}: ${value}\n`);
    process.stdout.write(
      `Callback exato: ${report.callback}\nE-mail external_url: ${report.emailExternalUrl}\nJWT issuer: ${report.jwtIssuer}\n`,
    );
    for (const check of report.checks)
      process.stdout.write(`[${check.level}] ${check.message}\n`);
    if (report.commands.length)
      process.stdout.write(
        `\nPlano PowerShell, somente após revisar/corrigir os diagnósticos e iniciar Auth:\n${report.commands.join("\n")}\n`,
      );
    process.stdout.write(
      "\nConfiguração no disco não comprova configuração carregada ou homologação. Após editar TOML manualmente, reinicie somente a stack deste projeto com stop padrão e auth:local, preservando volumes/chaves; encerre provas antes. Firewall não foi inspecionado nem alterado. Não exponha PostgreSQL/54322 ou Mailpit/54324 à LAN.\n",
    );
  }
  return report.ready ? 0 : 1;
}

if (
  process.argv[1] &&
  pathToFileURL(resolve(process.argv[1])).href === import.meta.url
) {
  try {
    process.exitCode = main();
  } catch (error) {
    process.stderr.write(
      `Preparação recusada: ${error instanceof SetupError ? error.message : "arquivo inacessível ou configuração inválida; consulte --help"} Nenhum valor sensível foi registrado.\n`,
    );
    process.exitCode = 1;
  }
}
