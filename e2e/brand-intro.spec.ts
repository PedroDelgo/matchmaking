import { expect, test, type Page } from "@playwright/test";
import { observePresentation } from "./helpers/motion-audit";
import { tournamentFixture } from "../tests/fixtures/tournaments";
import { addParticipant } from "../src/features/tournaments/engine/tournament";

test.use({ reducedMotion: "no-preference" });

async function capture(page: Page, name: string) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBe(true);
  await page.screenshot({
    path: `.artifacts/cinematic-intro/screenshots/${page.viewportSize()!.width}/${name}.png`,
  });
}

test("cinematic: preto inicial, vídeo integral, quadro final e crossfade real", async ({
  page,
}, info) => {
  await observePresentation(page, "brand-intro");
  await page.addInitScript(() => {
    const audit = {
      ended: [] as { time: number; duration: number; frames: number }[],
      playing: [] as number[],
    };
    Object.assign(window, { cinematicMediaAudit: audit });
    document.addEventListener(
      "playing",
      (event) =>
        audit.playing.push((event.target as HTMLVideoElement).currentTime),
      true,
    );
    document.addEventListener(
      "ended",
      (event) => {
        const video = event.target as HTMLVideoElement;
        if (video.tagName === "VIDEO")
          audit.ended.push({
            time: video.currentTime,
            duration: video.duration,
            frames: video.getVideoPlaybackQuality().totalVideoFrames,
          });
      },
      true,
    );
  });
  const errors: string[] = [],
    commands: string[] = [],
    mediaRequests: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("request", (req) => {
    if (req.url().includes(".mp4")) mediaRequests.push(req.url());
    if (req.method() === "POST" && req.url().includes("/commands"))
      commands.push(req.url());
  });
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(/\/entry-[^/]+\.js$/, async (route) => {
    await gate;
    await route.continue();
  });
  try {
    await page.goto("/", { waitUntil: "commit" });
    await expect(page.locator("body")).toHaveCSS(
      "background-color",
      "rgb(0, 0, 0)",
    );
    await capture(page, "01-before-javascript-black");
  } finally {
    release();
  }
  const intro = page.getByTestId("brand-intro"),
    video = page.getByTestId("cinematic-video");
  await expect(intro).toHaveAttribute("aria-valuetext", "playing");
  await expect(intro).toHaveCSS("background-color", "rgb(0, 0, 0)");
  await expect(page.locator("[inert]")).toHaveCount(1);
  expect(
    await video.evaluate((element: HTMLVideoElement) => ({
      muted: element.muted,
      inline: element.playsInline,
      controls: element.controls,
      loop: element.loop,
      pip: element.disablePictureInPicture,
      remote: element.disableRemotePlayback,
      fit: getComputedStyle(element).objectFit,
    })),
  ).toEqual({
    muted: true,
    inline: true,
    controls: false,
    loop: false,
    pip: true,
    remote: true,
    fit: "contain",
  });
  await expect(page.getByTestId("intro-match")).toHaveCount(0);
  await page.waitForFunction(
    () => (document.querySelector("video")?.currentTime ?? 0) >= 1.65,
  );
  await capture(page, "02-video-words");
  await page.waitForFunction(
    () => (document.querySelector("video")?.currentTime ?? 0) >= 3.7,
  );
  await capture(page, "03-terminal-frame");
  await page.waitForFunction(() => {
    const layer = document.querySelector('[data-testid="brand-intro"]');
    const opacity = layer ? Number(getComputedStyle(layer).opacity) : 0;
    return (
      layer?.getAttribute("aria-valuetext") === "transitioning" &&
      opacity < 0.85 &&
      opacity > 0.1
    );
  });
  await capture(page, "04-crossfade");
  await expect(intro).toHaveCount(0);
  await expect(video).toHaveCount(0);
  await expect(page.locator("[inert]")).toHaveCount(0);
  await expect(page.getByText("Bora competir?", { exact: true })).toBeVisible();
  await capture(page, "05-application");
  const requestsBeforeNavigation = [...mediaRequests];
  await page.getByRole("tab", { name: "Perfil", exact: true }).click();
  await expect(page).toHaveURL(/\/profile$/);
  await expect(
    page.getByRole("heading", { name: "Perfil de competidor", exact: true }),
  ).toBeVisible();
  await capture(page, "06-first-interaction");
  expect(mediaRequests).toEqual(requestsBeforeNavigation);
  const audit = await page.evaluate(() => ({
    presentation: (
      window as unknown as {
        presentationAudit: { phases: { phase: string; at: number }[] };
      }
    ).presentationAudit,
    media: (
      window as unknown as {
        cinematicMediaAudit: {
          ended: { time: number; duration: number; frames: number }[];
          playing: number[];
        };
      }
    ).cinematicMediaAudit,
  }));
  expect(audit.media.ended).toHaveLength(1);
  expect(audit.media.ended[0].time).toBeCloseTo(4, 2);
  expect(audit.media.ended[0].duration).toBeCloseTo(4, 2);
  expect(audit.media.ended[0].frames).toBeGreaterThan(0);
  // Buffering may emit playing again; only a clock reset would be a replay.
  expect(audit.media.playing.length).toBeGreaterThan(0);
  expect(audit.media.playing).toEqual(
    [...audit.media.playing].sort((a, b) => a - b),
  );
  const phases = audit.presentation.phases;
  const transitionMs =
    phases.find((p) => p.phase === "removed")!.at -
    phases.find((p) => p.phase === "transitioning")!.at;
  expect(transitionMs).toBeGreaterThanOrEqual(450);
  expect(transitionMs).toBeLessThan(750);
  expect(errors).toEqual([]);
  expect(commands).toEqual([]);
  await info.attach("cinematic-playback-and-transition", {
    body: JSON.stringify({ ...audit, transitionMs, mediaRequests }, null, 2),
    contentType: "application/json",
  });
});

test("cinematic: recarga durante reprodução não repete e abas preservam sessão", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByTestId("brand-intro")).toHaveAttribute(
    "aria-valuetext",
    "playing",
  );
  expect(
    await page.evaluate(() =>
      sessionStorage.getItem("matchmaking-brand-intro-v1"),
    ),
  ).toBe("presented");
  await observePresentation(page, "brand-intro");
  await page.reload();
  await expect(page.getByTestId("brand-intro")).toHaveCount(0);
  await page.getByRole("tab", { name: "Perfil", exact: true }).click();
  await expect(page).toHaveURL(/\/profile$/);
  await page.getByRole("tab", { name: "Torneios", exact: true }).click();
  await expect(page).toHaveURL(/\/tournaments$/);
  await expect(page.locator("video")).toHaveCount(0);
  expect(
    await page.evaluate(
      () =>
        (window as unknown as { presentationAudit: { phases: unknown[] } })
          .presentationAudit.phases,
    ),
  ).toEqual([]);
});

test("cinematic: preserva deep link de convite e consulta única", async ({
  page,
}) => {
  const token = "A".repeat(43),
    received: string[] = [];
  await page.route("**/invite-preview", async (route) => {
    if (route.request().method() === "OPTIONS")
      return route.fulfill({
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Headers": "X-Invite-Token",
        },
      });
    received.push(route.request().headers()["x-invite-token"]);
    await route.fulfill({
      json: {
        name: "Convite preservado",
        modality: "Futebol",
        format: "single_elimination",
        role: "viewer",
        status: "draft",
        availableSlots: 4,
        expiresAt: "2027-01-01T00:00:00Z",
        availability: "available",
      },
      headers: { "Access-Control-Allow-Origin": "*" },
    });
  });
  await page.goto(`/invite#token=${token}`, { waitUntil: "domcontentloaded" });
  await expect(page.getByTestId("brand-intro")).toBeVisible();
  await expect(page.getByTestId("brand-intro")).toHaveCount(0);
  await expect(page).toHaveURL(/\/invite$/);
  await expect(
    page.getByText("Convite preservado", { exact: true }),
  ).toBeVisible();
  expect(received).toEqual([token]);
  await expect(
    page.getByRole("tab", { name: "Torneios", exact: true }),
  ).toHaveAttribute("aria-selected", "true");
});

test("cinematic: reduced motion não carrega vídeo e preserva rota", async ({
  page,
}) => {
  const mediaRequests: string[] = [];
  page.on("request", (req) => {
    if (req.url().includes(".mp4")) mediaRequests.push(req.url());
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/auth/sign-in?next=invite");
  await expect(page.getByTestId("brand-intro")).toHaveCount(0, {
    timeout: 1500,
  });
  await expect(page).toHaveURL(/\/auth\/sign-in\?next=invite$/);
  await expect(
    page.getByRole("tab", { name: "Perfil", exact: true }),
  ).toHaveAttribute("aria-selected", "true");
  expect(mediaRequests).toEqual([]);
});

test("cinematic: storage indisponível mantém fallback de sessão em memória", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, "sessionStorage", {
      configurable: true,
      get() {
        throw new Error("Storage unavailable");
      },
    }),
  );
  await page.goto("/");
  await expect(page.getByTestId("brand-intro")).toBeVisible();
  await expect(page.getByTestId("brand-intro")).toHaveCount(0);
  await page.getByRole("tab", { name: "Torneios", exact: true }).click();
  await expect(page).toHaveURL(/\/tournaments$/);
  await expect(page.getByTestId("brand-intro")).toHaveCount(0);
});

for (const failure of [
  "autoplay-rejected",
  "media-error",
  "interrupted",
  "blur",
] as const) {
  test(`cinematic: fallback ${failure} libera interface sem erro de mídia`, async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const failures: string[] = [];
      Object.assign(window, { cinematicFailures: failures });
      new MutationObserver(() => {
        const reason = document
          .querySelector('[data-testid="brand-intro"]')
          ?.getAttribute("data-fallback");
        if (reason && !failures.includes(reason)) failures.push(reason);
      }).observe(document, {
        subtree: true,
        attributes: true,
        childList: true,
      });
    });
    if (failure === "autoplay-rejected")
      await page.addInitScript(() => {
        HTMLMediaElement.prototype.play = () =>
          Promise.reject(new DOMException("Blocked", "NotAllowedError"));
      });
    if (failure === "media-error")
      await page.route(/\.mp4$/, (route) => route.abort());
    await page.goto("/");
    if (failure === "interrupted" || failure === "blur") {
      await page.waitForFunction(
        () => (document.querySelector("video")?.currentTime ?? 0) > 0.25,
      );
      await page.evaluate((mode) => {
        if (mode === "blur") window.dispatchEvent(new Event("blur"));
        else document.querySelector("video")!.pause();
      }, failure);
    }
    await expect(page.getByTestId("brand-intro")).toHaveCount(0);
    await expect(
      page.getByText("Bora competir?", { exact: true }),
    ).toBeVisible();
    await expect(page.locator("video")).toHaveCount(0);
    expect(
      await page.evaluate(
        () =>
          (window as unknown as { cinematicFailures: string[] })
            .cinematicFailures,
      ),
    ).toContain(failure === "blur" ? "interrupted" : failure);
    await page.getByRole("tab", { name: "Perfil", exact: true }).click();
    await expect(page).toHaveURL(/\/profile$/);
  });
}

test("cinematic: último quadro espera fontes, sem repetir vídeo", async ({
  page,
}) => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(/\.ttf$/, async (route) => {
    await gate;
    await route.continue();
  });
  try {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const intro = page.getByTestId("brand-intro"),
      video = page.getByTestId("cinematic-video");
    await expect(intro).toHaveAttribute("aria-valuetext", "awaiting-app", {
      timeout: 7000,
    });
    expect(
      await video.evaluate((element: HTMLVideoElement) => ({
        ended: element.ended,
        time: element.currentTime,
      })),
    ).toEqual({ ended: true, time: 4 });
    await page.waitForTimeout(200);
    await expect(intro).toHaveAttribute("aria-valuetext", "awaiting-app");
    // Playwright screenshots wait for fonts; capture the terminal frame in the
    // normal playback case instead of deadlocking this intentionally held font.
  } finally {
    release();
  }
  await expect(page.getByTestId("brand-intro")).toHaveCount(0);
  await expect(page.getByText("Bora competir?", { exact: true })).toBeVisible();
});

test("cinematic: campeonato mantém sorteio oficial após abertura", async ({
  page,
}) => {
  let cup = tournamentFixture("draft", "cinematic-opening");
  for (const name of ["Ana", "Bia", "Caio", "Davi"])
    cup = addParticipant(cup, name);
  await page.addInitScript((tournament) => {
    localStorage.setItem(
      "matchmaking-local-v1",
      JSON.stringify({
        version: 1,
        state: {
          tournaments: [tournament],
          profile: { id: "me", nickname: "Pedro" },
          draft: {
            name: "",
            modality: "Futebol",
            customModality: "",
            capacity: 4,
            step: 0,
          },
        },
      }),
    );
  }, cup);
  await page.goto(`/tournament/${cup.id}/lobby`);
  await expect(page.getByTestId("brand-intro")).toBeVisible();
  await expect(page.getByTestId("brand-intro")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Sortear confrontos", exact: true })
    .click();
  await expect(page.getByTestId("match-reveal-pairs")).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`/tournament/${cup.id}/bracket$`));
  const saved = await page.evaluate(
    () =>
      JSON.parse(localStorage.getItem("matchmaking-local-v1")!).state
        .tournaments[0],
  );
  expect(saved.status).toBe("active");
  expect(saved.matches).toHaveLength(3);
  expect(new Set(saved.drawOrder).size).toBe(4);
  await expect(page.locator("video")).toHaveCount(0);
});

test("cinematic: sessão autenticada prepara perfil por trás do vídeo", async ({
  page,
}) => {
  // Controlled HTTP fixture, not a real Auth/database or Realtime validation.
  const authUrl = "http://127.0.0.1:54321";
  const now = new Date().toISOString(),
    expires = Math.floor(Date.now() / 1000) + 3600;
  const user = {
    id: "11111111-1111-4111-8111-111111111111",
    aud: "authenticated",
    role: "authenticated",
    email: "cinematic@example.test",
    email_confirmed_at: now,
    created_at: now,
    updated_at: now,
    is_anonymous: false,
    app_metadata: { provider: "email", providers: ["email"] },
    user_metadata: {},
  };
  const token = `${Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url")}.${Buffer.from(JSON.stringify({ sub: user.id, aud: "authenticated", role: "authenticated", exp: expires })).toString("base64url")}.fixture-only`;
  await page.addInitScript(
    ({ endpoint, session }) => {
      const namespace = Array.from(endpoint)
        .map((c) => c.codePointAt(0)!.toString(16))
        .join("-");
      localStorage.setItem(
        `matchmaking.auth.v1.${namespace}`,
        JSON.stringify(session),
      );
    },
    {
      endpoint: authUrl,
      session: {
        access_token: token,
        token_type: "bearer",
        expires_in: 3600,
        expires_at: expires,
        refresh_token: "fixture-only",
        user,
      },
    },
  );
  const reads: string[] = [],
    writes: string[] = [];
  await page.routeWebSocket(/.*/, (socket) => socket.close());
  await page.route("**/*", async (route) => {
    const req = route.request(),
      url = new URL(req.url());
    if (url.port === "8082" || url.port === "8081") return route.continue();
    const headers = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "*",
      "Access-Control-Allow-Methods": "*",
    };
    if (req.method() === "OPTIONS")
      return route.fulfill({ status: 204, headers });
    if (req.method() !== "GET") {
      writes.push(url.pathname);
      return route.abort();
    }
    reads.push(url.pathname);
    if (url.pathname === "/auth/v1/user")
      return route.fulfill({ headers, json: user });
    if (url.pathname === "/rest/v1/profiles")
      return route.fulfill({
        headers,
        json: {
          user_id: user.id,
          nickname: "Pedro da conta",
          created_at: now,
          updated_at: now,
        },
      });
    if (url.pathname === "/tournaments")
      return route.fulfill({ headers, json: { items: [], nextCursor: null } });
    return route.abort();
  });
  await page.goto("/profile");
  await expect(page.getByTestId("brand-intro")).toHaveAttribute(
    "aria-valuetext",
    "playing",
  );
  await expect(
    page.getByText("Pedro da conta", { exact: true }),
  ).toBeAttached();
  await expect(page.getByTestId("brand-intro")).toBeVisible();
  await expect(page.getByTestId("brand-intro")).toHaveCount(0);
  await expect(
    page.getByText("Conta conectada", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByLabel("Apelido da conta", { exact: true }),
  ).toHaveValue("Pedro da conta");
  expect(reads.filter((path) => path === "/auth/v1/user")).toHaveLength(1);
  expect(reads.filter((path) => path === "/rest/v1/profiles")).toHaveLength(1);
  expect(writes).toEqual([]);
  await expect(page).toHaveURL(/\/profile$/);
});
