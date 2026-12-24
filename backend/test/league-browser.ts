import { chromium, expect, type Page } from "@playwright/test";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { randomUUID, randomBytes } from "node:crypto";
import { SignJWT, generateKeyPair, exportJWK } from "jose";
import { mkdir, stat } from "node:fs/promises";
import { resolve, sep, extname } from "node:path";
import { Pool } from "pg";
import assert from "node:assert/strict";
import { controlledAccount } from "../../e2e/helpers/product-fixtures";
import {
  addParticipant,
  createTournament,
  startTournament,
  recordResult,
} from "../../src/features/tournaments/engine/tournament";
import type { Tournament } from "../../src/features/tournaments/domain/types";

export async function verifyLeagueWeb(db: Pool, commandURL: URL, site: string) {
  assert.equal(commandURL.hostname, "127.0.0.1");
  assert.match(commandURL.pathname, /^\/mm_5a_test_[a-f0-9]{16}$/);
  assert.match(site, /^[a-z0-9-]+$/);
  const root = resolve(".artifacts/mm012", site);
  await stat(resolve(root, "index.html"));
  const output = resolve(".artifacts/mm012", "sessions-" + Date.now());
  await mkdir(output);
  console.log("Browser evidence", output);
  const keys = await generateKeyPair("ES256");
  const jwk = { ...(await exportJWK(keys.publicKey)), kid: "mm012-test" };
  const jwks = createServer((_, r) => {
    r.setHeader("content-type", "application/json");
    r.end(JSON.stringify({ keys: [jwk] }));
  });
  await new Promise<void>((ok) => jwks.listen(0, "127.0.0.1", ok));
  const addr = jwks.address();
  assert.ok(addr && typeof addr !== "string");
  const issuer = "http://127.0.0.1:" + addr.port + "/auth/v1";
  const web = "http://127.0.0.1:8082";
  const child = spawn(process.execPath, [process.env.MM_TEST_BUNDLE!], {
    windowsHide: true,
    env: {
      ...process.env,
      DATABASE_URL: commandURL.href,
      SUPABASE_AUTH_URL: issuer,
      MATCHMAKING_INVITE_PEPPER: randomBytes(32).toString("base64url"),
      MATCHMAKING_INVITE_BASE_URL: web,
      CORS_ORIGINS: web,
      NODE_ENV: "development",
      PORT: "0",
    },
    stdio: ["ignore", "pipe", "inherit"],
  });
  try {
    const api = await new Promise<string>((ok, fail) => {
      const timer = setTimeout(() => fail(Error("API timeout")), 10000);
      child.stdout.on("data", (buf) => {
        const origin = String(buf).match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];
        if (origin) {
          clearTimeout(timer);
          ok(origin);
        }
      });
    });
    const browser = await chromium.launch({
      executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    });
    try {
      for (const width of [320, 390, 375, 768, 1440]) {
        const viewport = {
          width,
          height:
            width === 320
              ? 740
              : width === 390
                ? 844
                : width === 375
                  ? 812
                  : 1000,
        };
        let latest: Tournament | undefined,
          invite = "",
          imports = 0,
          drop = false;
        const participant = async () => {
          const uid = randomUUID();
          await db.query("insert into auth.users(id) values ($1)", [uid]);
          const token = await new SignJWT({ role: "authenticated" })
            .setProtectedHeader({ alg: "ES256", kid: "mm012-test" })
            .setSubject(uid)
            .setIssuer(issuer)
            .setAudience("authenticated")
            .setIssuedAt()
            .setExpirationTime("15m")
            .sign(keys.privateKey);
          const page = await browser.newPage({
            viewport,
            reducedMotion: "reduce",
            serviceWorkers: "block",
          });
          page.setDefaultTimeout(12000);
          await controlledAccount(page, { signedIn: true, userId: uid });
          // Serve the export in memory and forward tournament requests only to the ephemeral HTTP service.
          await page.route("**/*", async (route) => {
            const req = route.request(),
              u = new URL(req.url());
            if (u.origin === web) {
              const file = resolve(root, "." + decodeURIComponent(u.pathname));
              if (!file.startsWith(root + sep) && file !== root)
                return route.abort();
              const path = (await stat(file).catch(() => null))?.isFile()
                ? file
                : resolve(root, "index.html");
              const type: Record<string, string> = {
                ".js": "application/javascript",
                ".css": "text/css",
                ".html": "text/html",
                ".ttf": "font/ttf",
                ".png": "image/png",
                ".mp4": "video/mp4",
              };
              return route.fulfill({ path, contentType: type[extname(path)] });
            }
            if (u.origin === "http://127.0.0.1:54321") return route.fallback();
            if (u.origin !== "http://127.0.0.1:54322") return route.abort();
            if (req.method() === "OPTIONS") return route.fallback();
            if (u.pathname === "/tournament-imports") imports++;
            const response = await route.fetch({
              url: api + u.pathname + u.search,
              headers: {
                ...req.headers(),
                authorization: "Bearer " + token,
                origin: web,
              },
              maxRedirects: 0,
            });
            const body = await response.json();
            if (body.shareUrl) invite = body.shareUrl;
            if (body.tournament) latest = body.tournament;
            if (drop && u.pathname === "/commands" && response.ok()) {
              drop = false;
              return route.abort();
            }
            if (!response.ok())
              console.log("HTTP", response.status(), body.error);
            return route.fulfill({ response });
          });
          return page;
        };
        const owner = await participant(),
          viewer = await participant();
        const btn = (p: Page, name: string) =>
          p.getByRole("button", { name, exact: true }).last();
        const click = async (p: Page, n: string) => btn(p, n).click();
        const shot = async (p: Page, n: string) => {
          await p.evaluate(() => document.fonts.ready);
          await p.screenshot({
            path: resolve(output, width + "-" + n + ".png"),
          });
        };
        const refresh = async () => {
          const read = viewer.waitForResponse(
            (r) =>
              r.url().includes("54322/tournaments/") &&
              r.request().method() === "GET",
          );
          await click(viewer, "Atualizar sincronização");
          await read;
        };
        try {
          console.log("web", width, "create");
          await owner.goto(web + "/tournament/create");
          await owner
            .getByLabel("Nome do campeonato", { exact: true })
            .fill("Liga Aurora");
          await click(owner, "Continuar");
          await click(owner, "Pontos corridos");
          await click(owner, "4");
          await click(owner, "Continuar");
          await owner.getByRole("radio", { name: "Na minha conta" }).click();
          await shot(owner, "conta");
          await click(owner, "Criar campeonato");
          await owner.getByRole("radio", { name: "Para assistir" }).click();
          await click(owner, "Criar convite");
          await expect(
            owner.getByText("Convite pronto para compartilhar"),
          ).toBeVisible();
          assert.ok(invite.startsWith(web + "/invite#"));
          await viewer.goto(invite);
          await expect(
            viewer.getByText(/Futebol · Pontos corridos/).first(),
          ).toBeVisible();
          await click(viewer, "Acompanhar campeonato");
          await click(viewer, "Abrir campeonato");
          await expect(
            viewer.getByText(/Você acompanha/).first(),
          ).toBeVisible();
          console.log("web", width, "admitted");
          for (const n of "ABCD") {
            await owner.getByLabel("Nome ou apelido", { exact: true }).fill(n);
            await click(owner, "Adicionar");
          }
          await click(owner, "Sortear confrontos");
          await expect(btn(owner, "Rodada 1")).toBeVisible();
          const bracket = owner.url();
          assert.ok(bracket.includes("source=cloud"));
          await viewer.goto(bracket);
          await expect(
            viewer.getByText(/Espectador · Somente leitura/),
          ).toBeVisible();
          await expect(
            viewer.getByRole("button", { name: /^Registrar / }),
          ).toHaveCount(0);
          await shot(viewer, "assistir");
          if (width === 320 || width === 390) {
            const save = async (a: string, b: string, edit = false) => {
              await owner.getByLabel("Placar A", { exact: true }).fill(a);
              await owner.getByLabel("Placar B", { exact: true }).fill(b);
              await click(owner, edit ? "Salvar correção" : "Salvar resultado");
              if (
                drop === false &&
                (await btn(owner, "Repetir tentativa pendente").isVisible())
              )
                await click(owner, "Repetir tentativa pendente");
              await expect(
                owner.getByLabel("Placar A", { exact: true }),
              ).toHaveCount(0);
            };
            for (let i = 0; i < 6; i++) {
              await owner
                .getByRole("button", { name: /^Registrar .* × / })
                .first()
                .click();
              if (i === 0) {
                drop = true;
                await owner.getByLabel("Placar A", { exact: true }).fill("0");
                await owner.getByLabel("Placar B", { exact: true }).fill("0");
                await click(owner, "Salvar resultado");
                await click(owner, "Repetir tentativa pendente");
                await expect(
                  owner.getByLabel("Placar A", { exact: true }),
                ).toHaveCount(0);
              } else await save("0", "0");
            }
            await click(owner, "A");
            await click(owner, "Confirmar campeão");
            await expect(owner.getByText("Campeão da liga")).toBeVisible();
            await refresh();
            await expect(viewer.getByText("Campeão da liga")).toBeVisible();
            await shot(viewer, "titulo");
            const before = structuredClone(latest!);
            const pid = (n: string) =>
              before.participants.find((p) => p.displayName === n)!.id;
            assert.equal(before.championId, pid("A"));
            const fix = async (x: string, y: string, a: string, b: string) => {
              const m = before.matches.find(
                (m) =>
                  [m.participant1Id, m.participant2Id].includes(pid(x)) &&
                  [m.participant1Id, m.participant2Id].includes(pid(y)),
              )!;
              await click(owner, "Rodadas");
              await click(owner, "Rodada " + (m.roundIndex + 1));
              const normal = m.participant1Id === pid(x);
              await owner
                .getByRole("button", {
                  name: new RegExp(
                    "^Corrigir " + (normal ? x + " × " + y : y + " × " + x),
                  ),
                })
                .click();
              await save(normal ? a : b, normal ? b : a, true);
              return m.id;
            };
            const corrected = await fix("B", "C", "1", "1");
            await expect(owner.getByText("Empate na liderança")).toBeVisible();
            for (const p of ["B", "C"])
              await expect(btn(owner, p)).toBeVisible();
            for (const p of ["A", "D"])
              await expect(btn(owner, p)).toHaveCount(0);
            await refresh();
            await expect(
              viewer.getByText(/Aguarde a decisão do organizador/),
            ).toBeVisible();
            await expect(viewer.getByText("Campeão da liga")).toHaveCount(0);
            assert.equal(latest!.championId, undefined);
            assert.deepEqual(
              latest!.matches.filter((m) => m.id !== corrected),
              before.matches.filter((m) => m.id !== corrected),
            );
            await shot(owner, "desempate");
            await shot(viewer, "lideres");
            await fix("C", "D", "1", "0");
            await expect(owner.getByText(/Classificação final/)).toBeVisible();
            await refresh();
            await expect(
              viewer.getByRole("button", { name: /1º C, 5 pontos/ }),
            ).toBeVisible();
            assert.equal(latest!.championId, pid("C"));
            await shot(viewer, "final");
            await viewer.reload();
            await expect(viewer.getByText(/Classificação final/)).toBeVisible();
            console.log("web", width, "title corrected");
            await click(owner, "Ver sala");
            await click(owner, "Remover acesso");
            await click(owner, "Remover acesso");
            await expect(btn(owner, "Remover acesso")).toHaveCount(0);
            await refresh();
            await expect(viewer.getByText("Campeão da liga")).toHaveCount(0);
            let local: Tournament = {
              ...createTournament(
                { name: "Liga do Bairro", capacity: 4, modality: "Futebol" },
                "liga-local",
              ),
              format: "league",
            };
            for (const n of ["Lia", "Bia", "Leo", "Kai"])
              local = addParticipant(local, n);
            local = startTournament(local);
            local = recordResult(local, local.matches[0].id, 1, 1);
            await owner.evaluate((cup) => {
              const key = "matchmaking-local-v1";
              const v = JSON.parse(localStorage.getItem(key)!);
              v.state.tournaments = [cup];
              localStorage.setItem(key, JSON.stringify(v));
            }, local);
            await owner.goto(web + "/tournament/liga-local/lobby");
            await click(owner, "Salvar na minha conta");
            assert.equal(imports, 0);
            await shot(owner, "copia");
            await click(owner, "Confirmar cópia");
            await expect(btn(owner, "Abrir cópia na nuvem")).toBeVisible();
            assert.equal(imports, 1);
            assert.deepEqual(
              await owner.evaluate(
                () =>
                  JSON.parse(localStorage.getItem("matchmaking-local-v1")!)
                    .state.tournaments[0],
              ),
              JSON.parse(JSON.stringify(local)),
            );
          }
          console.log("verified", width);
        } catch (e) {
          await shot(owner, "owner-failed");
          await shot(viewer, "viewer-failed");
          throw e;
        } finally {
          await owner.context().close();
          await viewer.context().close();
        }
      }
    } finally {
      await browser.close();
    }
  } finally {
    child.kill();
    jwks.close();
  }
}
