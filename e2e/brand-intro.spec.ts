import { expect, test, type Page } from "@playwright/test";

test.use({
  reducedMotion: "no-preference",
  video: { mode: "on", size: { width: 390, height: 844 } },
});

async function monitor(page: Page) {
  await page.addInitScript(() => {
    const scope = window as typeof window & {
      brandAudit: {
        phases: { phase: string; at: number }[];
        longTasks: number[];
        frameGaps: number[];
      };
    };
    const audit: typeof scope.brandAudit = {
      phases: [],
      longTasks: [],
      frameGaps: [],
    };
    scope.brandAudit = audit;
    let seen = false,
      last = "",
      previousFrame = 0;
    const observer = new MutationObserver(() => {
      const intro = document.querySelector('[data-testid="brand-intro"]');
      const phase =
        intro?.getAttribute("aria-valuetext") ?? (seen ? "removed" : "");
      if (intro) seen = true;
      if (phase && phase !== last) {
        audit.phases.push({ phase, at: performance.now() });
        last = phase;
      }
      if (phase === "removed") observer.disconnect();
    });
    observer.observe(document, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["aria-valuetext"],
    });
    if (PerformanceObserver.supportedEntryTypes.includes("longtask")) {
      const tasks = new PerformanceObserver((list) => {
        if (!seen || last === "removed") return;
        audit.longTasks.push(
          ...list.getEntries().map((entry) => entry.duration),
        );
      });
      tasks.observe({ entryTypes: ["longtask"] });
    }
    const frame = (time: number) => {
      if (seen && last === "removed") return;
      if (seen && previousFrame) audit.frameGaps.push(time - previousFrame);
      previousFrame = time;
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
}
async function screenshot(page: Page, name: string) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBe(true);
  await page.screenshot({
    path: `.artifacts/phase4-motion/screenshots/intro/${page.viewportSize()!.width}/${name}.png`,
  });
}

test("intro: primeira abertura, palavras brancas, encontro e logo oficial", async ({
  page,
}, info) => {
  await monitor(page);
  const commands: string[] = [];
  page.on("request", (request) => {
    if (request.method() === "POST" && request.url().includes("/commands"))
      commands.push(request.url());
  });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const intro = page.getByTestId("brand-intro");
  await expect(intro).toBeVisible();
  await expect(page.getByTestId("intro-match")).toHaveCSS(
    "color",
    "rgb(255, 255, 255)",
  );
  await expect(page.getByTestId("intro-making")).toHaveCSS(
    "color",
    "rgb(255, 255, 255)",
  );
  await expect(page.getByTestId("intro-orange-surface")).toHaveCSS(
    "background-color",
    "rgb(255, 106, 0)",
  );
  await expect(intro).toHaveCSS("background-color", "rgb(0, 0, 0)");
  await page.waitForFunction(
    () =>
      document
        .querySelector('[data-testid="brand-intro"]')
        ?.getAttribute("aria-valuetext") === "impact",
    undefined,
    { polling: "raf" },
  );
  for (const id of ["intro-match", "intro-making"]) {
    const bounds = await page.getByTestId(id).evaluate((element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      const rect = range.getBoundingClientRect();
      return { left: rect.left, right: rect.right, width: innerWidth };
    });
    expect(bounds.left).toBeGreaterThanOrEqual(-1);
    expect(bounds.right).toBeLessThanOrEqual(bounds.width + 1);
  }
  await screenshot(page, "impact");
  await expect(page.getByTestId("intro-official-brand")).toHaveCSS(
    "opacity",
    "1",
  );
  await screenshot(page, "official-logo");
  await expect(intro).toHaveCount(0);
  await expect(page.getByText("Bora competir?", { exact: true })).toBeVisible();
  await screenshot(page, "application");
  const audit = await page.evaluate(
    () =>
      (
        window as typeof window & {
          brandAudit: { phases: { phase: string; at: number }[] };
        }
      ).brandAudit,
  );
  const started = audit.phases.find((item) => item.phase === "anticipation")!;
  const ended = audit.phases.find((item) => item.phase === "removed")!;
  expect(ended.at - started.at).toBeGreaterThanOrEqual(2850);
  expect(ended.at - started.at).toBeLessThan(4500);
  expect(commands).toEqual([]);
  await info.attach("intro-timing-and-main-thread", {
    body: JSON.stringify(audit, null, 2),
    contentType: "application/json",
  });
});

test("intro: recarga e troca de abas não repetem a sessão", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByTestId("brand-intro")).toBeVisible();
  await expect(page.getByTestId("brand-intro")).toHaveCount(0);
  expect(
    await page.evaluate(() =>
      sessionStorage.getItem("matchmaking-brand-intro-v1"),
    ),
  ).toBe("presented");
  await monitor(page);
  await page.reload();
  await expect(page.getByText("Bora competir?", { exact: true })).toBeVisible();
  await page.getByRole("tab", { name: "Perfil", exact: true }).click();
  await expect(page).toHaveURL(/\/profile$/);
  await expect(page.getByTestId("brand-intro")).toHaveCount(0);
  const phases = await page.evaluate(() =>
    (
      window as typeof window & { brandAudit: { phases: { phase: string }[] } }
    ).brandAudit.phases.map((item) => item.phase),
  );
  expect(phases).not.toContain("approach");
});

test("intro: preserva deep link de convite sem navegar para Home", async ({
  page,
}) => {
  const token = "A".repeat(43),
    received: string[] = [];
  await page.route("**/invite-preview", async (route) => {
    if (route.request().method() === "OPTIONS") {
      await route.fulfill({
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Headers": "X-Invite-Token",
        },
      });
      return;
    }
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
  // Invitation capture intentionally removes the capability from the URL.
  await expect(page).toHaveURL(/\/invite$/);
  await expect(
    page.getByText("Convite preservado", { exact: true }),
  ).toBeVisible();
  expect(received).toEqual([token]);
  await expect(
    page.getByRole("tab", { name: "Torneios", exact: true }),
  ).toHaveAttribute("aria-selected", "true");
});

test("intro: redução de movimento libera o destino sem aguardar três segundos", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/auth/sign-in?next=invite");
  await expect(page.getByTestId("brand-intro")).toHaveCount(0, {
    timeout: 1500,
  });
  await expect(page).toHaveURL(/\/auth\/sign-in\?next=invite$/);
  await expect(
    page.getByRole("tab", { name: "Perfil", exact: true }),
  ).toHaveAttribute("aria-selected", "true");
});

test("intro: storage indisponível usa sessão em memória e não repete na rota", async ({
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
