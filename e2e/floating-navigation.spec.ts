import { expect, test, type Page, type Locator } from "@playwright/test";
import { tournamentFixture } from "../tests/fixtures/tournaments";
import { addParticipant } from "../src/features/tournaments/engine/tournament";

const tab = (page: Page, name: string) =>
  page.getByRole("tab", { name, exact: true });
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true }).filter({ visible: true });
const mobile = (page: Page) => page.viewportSize()!.width < 960;
const bar = (page: Page) => page.getByTestId("floating-navigation");
const visibleText = (page: Page, value: string) =>
  page.getByText(value, { exact: true }).filter({ visible: true });
async function blur(page: Page) {
  await page.evaluate(() => {
    if (document.activeElement instanceof HTMLElement)
      document.activeElement.blur();
  });
}
async function capture(page: Page, name: string) {
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth <= innerWidth + 1 &&
        document.body.scrollWidth <= innerWidth + 1,
    ),
  ).toBe(true);
  await page.screenshot({
    path: `.artifacts/phase3-navigation/after/${page.viewportSize()!.width}/${name}.png`,
  });
}
async function selected(page: Page, name: string) {
  await expect(tab(page, name)).toHaveAttribute("aria-selected", "true");
  await expect(
    page
      .getByRole("tablist", { name: "Navegação principal", exact: true })
      .getByRole("tab", { selected: true }),
  ).toHaveCount(1);
}
async function aboveNavigation(page: Page, element: Locator) {
  await element.evaluate((node) => node.scrollIntoView({ block: "end" }));
  const target = (await element.boundingBox())!;
  expect(target.y).toBeGreaterThanOrEqual(0);
  const limit = mobile(page)
    ? (await bar(page).boundingBox())!.y
    : page.viewportSize()!.height;
  expect(target.y + target.height).toBeLessThanOrEqual(
    limit - (mobile(page) ? 12 : 0),
  );
}
async function fixtures(page: Page) {
  let draft = tournamentFixture("draft");
  draft = addParticipant(
    draft,
    "Alexandre Maximiliano de Souza Rodrigues",
    "me",
  );
  draft = addParticipant(draft, "Beatriz de Almeida");
  const cups = [
    draft,
    tournamentFixture("active"),
    tournamentFixture("completed"),
  ];
  await page.addInitScript((tournaments) => {
    if (!localStorage.getItem("matchmaking-local-v1"))
      localStorage.setItem(
        "matchmaking-local-v1",
        JSON.stringify({
          version: 1,
          state: {
            tournaments,
            profile: { id: "me", nickname: "Pedro" },
            draft: {
              name: "",
              modality: "Futebol",
              customModality: "",
              capacity: 8,
              step: 0,
            },
          },
        }),
      );
  }, cups);
  return cups;
}

test("Fase 3: cápsula, contraste, destinos, repetição e retorno seguem a rota", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await selected(page, "Início");
  await expect(visibleText(page, "Bora competir?")).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  if (mobile(page)) {
    const rect = (await bar(page).boundingBox())!;
    expect(rect.x).toBeGreaterThanOrEqual(16);
    expect(
      page.viewportSize()!.width - rect.x - rect.width,
    ).toBeGreaterThanOrEqual(16);
    expect(rect.width).toBeLessThanOrEqual(420);
    expect(page.viewportSize()!.height - rect.y - rect.height).toBeCloseTo(
      12,
      0,
    );
    await expect(bar(page)).toHaveCSS("background-color", "rgb(25, 25, 25)");
    for (const item of await page.getByRole("tab").all()) {
      const box = (await item.boundingBox())!;
      expect(box.width).toBeGreaterThanOrEqual(44);
      expect(box.height).toBeGreaterThanOrEqual(44);
      const ratio = await item
        .locator('[data-testid="navigation-label"]')
        .evaluate((el) => {
          const lum = (c: string) =>
            c
              .match(/[\d.]+/g)!
              .slice(0, 3)
              .map(Number)
              .map((n) => n / 255)
              .map((n) =>
                n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4,
              )
              .reduce((s, n, i) => s + n * [0.2126, 0.7152, 0.0722][i], 0);
          const foreground = lum(getComputedStyle(el).color);
          // Selected indicator is the lighter (lowest contrast) dark surface.
          const surface = document.querySelector(
            el.closest('[aria-selected="true"]')
              ? '[data-testid="navigation-indicator"]'
              : '[data-testid="floating-navigation"]',
          )!;
          const background = lum(getComputedStyle(surface).backgroundColor);
          return (foreground + 0.05) / (background + 0.05);
        });
      expect(ratio).toBeGreaterThanOrEqual(4.5);
    }
    await bar(page).evaluate((el) =>
      el.setAttribute("data-persistence-proof", "same-node"),
    );
  } else await expect(bar(page)).toHaveCount(0);
  await capture(page, "home");
  for (const name of ["Torneios", "Perfil", "Início", "Perfil"]) {
    await tab(page, name).click();
    await selected(page, name);
  }
  await tab(page, "Perfil").click({ clickCount: 3 });
  await page.goBack();
  await selected(page, "Início");
  await page.goForward();
  await selected(page, "Perfil");
  if (mobile(page))
    await expect(bar(page)).toHaveAttribute(
      "data-persistence-proof",
      "same-node",
    );
  await tab(page, "Torneios").focus();
  await expect(tab(page, "Torneios")).toBeFocused();
  await page.keyboard.press("Enter");
  await selected(page, "Torneios");
  await expect(
    page.getByRole("heading", { name: "Meus campeonatos", exact: true }),
  ).toBeVisible();
  await capture(page, "tournaments");
  await tab(page, "Perfil").click();
  await expect(visibleText(page, "Perfil de competidor")).toBeVisible();
  await capture(page, "profile");
  await page.goto("/auth/sign-in");
  await selected(page, "Perfil");
  await page.reload();
  await selected(page, "Perfil");
  await page.goto("/invalid-phase3-route");
  await expect(page.getByRole("tab", { selected: true })).toHaveCount(0);
  await tab(page, "Início").click();
  await selected(page, "Início");
  expect(errors).toEqual([]);
});

test("Fase 3: foco de edição, viewport de teclado, safe area e rascunho", async ({
  page,
}) => {
  await page.goto("/tournament/create");
  await selected(page, "Torneios");
  const input = page.getByLabel("Nome do campeonato", { exact: true });
  await input.fill("Copa persistida da navegação");
  if (mobile(page)) await expect(bar(page)).toHaveCount(0);
  const original = page.viewportSize()!;
  await page.setViewportSize({ ...original, height: 430 });
  await input.scrollIntoViewIfNeeded();
  await expect(input).toBeInViewport();
  // RNW's on-drag policy also dismisses focus at the end of this emulated scroll.
  // Settle its 100 ms scroll-end callback, then capture an actual editing state.
  await page.waitForTimeout(150);
  await input.evaluate((element) =>
    (element as HTMLElement).focus({ preventScroll: true }),
  );
  await expect(input).toBeFocused();
  if (mobile(page)) await expect(bar(page)).toHaveCount(0);
  await capture(page, "create-editing-keyboard-viewport");
  await expect(input).toBeFocused();
  if (mobile(page)) await expect(bar(page)).toHaveCount(0);
  await blur(page);
  await page.setViewportSize(original);
  await selected(page, "Torneios");
  await tab(page, "Perfil").click();
  await expect(page).toHaveURL(/\/profile$/);
  await selected(page, "Perfil");
  await page.goBack();
  await expect(page).toHaveURL(/\/tournament\/create$/);
  await selected(page, "Torneios");
  await expect(input).toHaveValue("Copa persistida da navegação");
  await page.reload();
  await expect(input).toHaveValue("Copa persistida da navegação");
  if (mobile(page)) {
    // Exercise the real SafeAreaProvider measurement with simulated CSS insets.
    await page.evaluate(() => {
      const probe = [
        ...document.querySelectorAll<HTMLElement>("body > div"),
      ].find((el) => el.style.paddingBottom.includes("safe-area-inset-bottom"));
      if (!probe) throw new Error("SafeAreaProvider measurement not found");
      probe.style.paddingBottom = "34px";
      probe.style.paddingLeft = "8px";
      probe.style.paddingRight = "8px";
      window.dispatchEvent(new Event("resize"));
    });
    await expect
      .poll(async () => {
        const box = (await bar(page).boundingBox())!;
        return Math.round(original.height - box.y - box.height);
      })
      .toBe(46);
    const host = (await page
      .getByTestId("floating-navigation-host")
      .boundingBox())!;
    expect(host.x).toBe(24);
  }
  await aboveNavigation(page, button(page, "Continuar"));
  await capture(page, "create-safe-area");
});

test("Fase 3: participantes, modal, chaveamento e estatísticas mantêm espaço e estado", async ({
  page,
}) => {
  const cups = await fixtures(page);
  await page.goto(`/tournament/${cups[0].id}/lobby`);
  await selected(page, "Torneios");
  await button(page, "Editar Beatriz de Almeida, jogador 2").click();
  const input = page.getByLabel("Nome ou apelido", { exact: true });
  await input.fill("Beatriz em edição");
  await blur(page);
  await tab(page, "Perfil").click();
  await expect(page).toHaveURL(/\/profile$/);
  await selected(page, "Perfil");
  await page.goBack();
  await expect(page).toHaveURL(
    new RegExp(`/tournament/${cups[0].id}/lobby$`),
  );
  await selected(page, "Torneios");
  await expect(input).toHaveValue("Beatriz em edição");
  await button(page, "Salvar apelido").click();
  await expect(
    page.getByText("Beatriz em edição", { exact: true }),
  ).toBeVisible();
  await capture(page, "participants");
  await button(page, "Remover Beatriz em edição, jogador 2").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await capture(page, "participants-modal");
  await button(page, "Cancelar").click();
  await tab(page, "Torneios").click();
  await expect(page).toHaveURL(/\/tournaments$/);
  await page.goto(`/tournament/${cups[1].id}/bracket`);
  await selected(page, "Torneios");
  await expect(visibleText(page, "O caminho até o troféu")).toBeVisible();
  await capture(page, "bracket");
  if (mobile(page)) await button(page, "Árvore completa").click();
  await capture(page, "bracket-tree");
  await page.goto(`/tournament/${cups[2].id}/stats`);
  await selected(page, "Torneios");
  await expect(visibleText(page, "Ranking da disputa")).toBeVisible();
  await visibleText(page, "Ranking da disputa").scrollIntoViewIfNeeded();
  await capture(page, "statistics");
  await aboveNavigation(
    page,
    visibleText(page, "Armazenamento local · Neste dispositivo"),
  );
  await capture(page, "footer-clearance");
  await page.reload();
  await selected(page, "Torneios");
});

test("Fase 3: indicador viaja na troca de rota e respeita reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await selected(page, "Início");
  // Warm the route bundle before measuring the navigation animation.
  await tab(page, "Perfil").click();
  await tab(page, "Início").click();
  if (mobile(page)) {
    await expect
      .poll(async () => {
        const indicator = (await page
          .getByTestId("navigation-indicator")
          .boundingBox())!;
        const home = (await tab(page, "Início").boundingBox())!;
        return Math.abs(
          indicator.x + indicator.width / 2 - home.x - home.width / 2,
        );
      })
      .toBeLessThan(2);
    const positions = await page.evaluate(async () => {
      const indicator = document.querySelector(
        '[data-testid="navigation-indicator"]',
      )!;
      const results: number[] = [];
      (
        document.querySelector(
          '[role="tab"][aria-label="Perfil"]',
        ) as HTMLElement
      ).click();
      const start = performance.now();
      while (performance.now() - start < 650) {
        results.push(indicator.getBoundingClientRect().x);
        await new Promise(requestAnimationFrame);
      }
      return results;
    });
    expect(Math.max(...positions) - Math.min(...positions)).toBeGreaterThan(
      100,
    );
    const low = Math.min(...positions),
      high = Math.max(...positions);
    expect(positions.some((n) => n > low + 2 && n < high - 2)).toBe(true);
  } else await tab(page, "Perfil").click();
  await selected(page, "Perfil");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await tab(page, "Início").click();
  await selected(page, "Início");
  if (mobile(page)) {
    const indicator = (await page
      .getByTestId("navigation-indicator")
      .boundingBox())!;
    const home = (await tab(page, "Início").boundingBox())!;
    expect(
      Math.abs(indicator.x + indicator.width / 2 - home.x - home.width / 2),
    ).toBeLessThan(2);
  }
  await expect(visibleText(page, "Bora competir?")).toBeVisible();
  await capture(page, "reduced-motion-home");
});

test("Fase 3: navegação responde durante carregamento de uma rota", async ({
  page,
}) => {
  if (!mobile(page)) {
    await page.goto("/");
    await tab(page, "Perfil").click();
    await expect(visibleText(page, "Perfil de competidor")).toBeVisible();
    await selected(page, "Perfil");
    await expect(bar(page)).toHaveCount(0);
    return;
  }
  let release!: () => void;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  let intercepted = false;
  await page.route(/\/profile-[^/]+\.js$/, async (route) => {
    intercepted = true;
    await pending;
    await route.continue();
  });
  await page.goto("/");
  await expect(visibleText(page, "Bora competir?")).toBeVisible();
  try {
    await tab(page, "Perfil").click();
    await expect.poll(() => intercepted).toBe(true);
    await selected(page, "Perfil");
    await tab(page, "Início").click();
    await selected(page, "Início");
  } finally {
    release();
  }
  await expect(visibleText(page, "Bora competir?")).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
});
