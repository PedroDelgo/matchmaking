import { expect, test, type Locator, type Page } from "@playwright/test";
import { tournamentFixture } from "../tests/fixtures/tournaments";
import type { Tournament } from "../src/features/tournaments/domain/types";

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true }).filter({ visible: true });
const text = (page: Page, value: string) =>
  page.getByText(value, { exact: true }).filter({ visible: true });
const field = (page: Page, label: string) =>
  page.getByLabel(label, { exact: true }).filter({ visible: true });

async function capture(page: Page, state: string) {
  expect(
    await page.evaluate(() => ({
      body: document.body.scrollWidth <= innerWidth + 1,
      document: document.documentElement.scrollWidth <= innerWidth + 1,
    })),
  ).toEqual({ body: true, document: true });
  await page.screenshot({
    path: `.artifacts/phase2-evidence/${page.viewportSize()!.width}/${state}.png`,
  });
}

// Use rendered foreground/background, including inherited transparent surfaces.
async function contrast(locator: Locator) {
  return locator.evaluate((element) => {
    const rgb = (value: string) => value.match(/[\d.]+/g)!.map(Number);
    const luminance = (value: number[]) =>
      value
        .slice(0, 3)
        .map((n) => n / 255)
        .map((n) => (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4))
        .reduce((sum, n, i) => sum + n * [0.2126, 0.7152, 0.0722][i], 0);
    const foreground = luminance(rgb(getComputedStyle(element).color));
    let node: Element | null = element;
    let background = [255, 255, 255];
    while (node) {
      const value = rgb(getComputedStyle(node).backgroundColor);
      if (value.length === 3 || value[3] === 1) {
        background = value;
        break;
      }
      node = node.parentElement;
    }
    const surface = luminance(background);
    return (
      (Math.max(foreground, surface) + 0.05) /
      (Math.min(foreground, surface) + 0.05)
    );
  });
}

async function localTournament(page: Page): Promise<Tournament> {
  return page.evaluate(
    () =>
      JSON.parse(localStorage.getItem("matchmaking-local-v1")!).state
        .tournaments[0],
  );
}

test("Fase 2: etapas, teclado, edição local explícita e identidade persistida", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(text(page, "Bora competir?")).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  expect(await contrast(text(page, "Bora competir?"))).toBeGreaterThanOrEqual(
    3,
  );
  expect(
    await contrast(text(page, "A DISPUTA COMEÇA AQUI")),
  ).toBeGreaterThanOrEqual(4.5);
  expect(
    await contrast(text(page, "Entrar com código")),
  ).toBeGreaterThanOrEqual(4.5);
  expect(
    await contrast(text(page, "Criar campeonato").last()),
  ).toBeGreaterThanOrEqual(4.5);
  await capture(page, "home-empty");
  await button(page, "Criar campeonato").first().focus();
  await page.keyboard.press("Enter");
  await expect(field(page, "Nome do campeonato")).toBeVisible();
  await field(page, "Nome do campeonato").fill("Copa da resenha");
  await page.getByRole("radio", { name: "Videogame", exact: true }).click();
  await capture(page, "create-identity");
  await button(page, "Continuar").click();
  await button(page, "4").click();
  await capture(page, "create-format");
  await button(page, "Continuar").click();
  await expect(text(page, "Tudo pronto para começar?")).toBeVisible();
  await text(page, "Tudo pronto para começar?").evaluate((element) =>
    element.scrollIntoView({ block: "start" }),
  );
  await capture(page, "create-review");
  await button(page, "Criar campeonato").last().click();
  await expect(field(page, "Nome ou apelido")).toBeVisible();
  for (const name of [
    "Alexandre Maximiliano de Souza Rodrigues",
    "Bia",
    "Caio",
    "Davi",
  ]) {
    await field(page, "Nome ou apelido").fill(name);
    await field(page, "Nome ou apelido").press("Enter");
    await expect(text(page, name)).toBeVisible();
    // The row renders before the async add handler releases its submission
    // lock. The cleared field is the visible completion of that operation.
    await expect(field(page, "Nome ou apelido")).toHaveValue("");
  }
  const before = (await localTournament(page)).participants[1];
  await button(page, "Editar Bia, jogador 2").click();
  await field(page, "Nome ou apelido").fill("Beatriz de Almeida");
  expect((await localTournament(page)).participants[1]).toEqual(before);
  await button(page, "Salvar apelido").click();
  await expect(text(page, "Beatriz de Almeida")).toBeVisible();
  expect((await localTournament(page)).participants[1]).toEqual({
    ...before,
    displayName: "Beatriz de Almeida",
  });
  await page.reload();
  await expect(text(page, "Beatriz de Almeida")).toBeVisible();
  await text(page, "A galera da disputa").scrollIntoViewIfNeeded();
  await capture(page, "participants");
  await text(page, "Alexandre Maximiliano de Souza Rodrigues").evaluate(
    (element) => element.scrollIntoView({ block: "start" }),
  );
  await capture(page, "participants-names");
  await button(page, "Sortear confrontos").click();
  await expect(text(page, "O caminho até o troféu")).toBeVisible();
  await capture(page, "bracket");
  await button(page, "Partida 1, Semifinais").evaluate((element) =>
    element.scrollIntoView({ block: "center" }),
  );
  await capture(page, "bracket-matches");
  await button(page, "Partida 1, Semifinais").click();
  await expect(
    page.locator('input[aria-label^="Placar de "]').first(),
  ).toBeVisible();
  await capture(page, "match");
  expect(errors).toEqual([]);
});

test("Fase 2: cards, campeão confirmado e estatísticas responsivas", async ({
  page,
}) => {
  const tournaments = [
    tournamentFixture("draft"),
    tournamentFixture("active"),
    tournamentFixture("completed"),
  ];
  await page.addInitScript((cups) => {
    localStorage.setItem(
      "matchmaking-local-v1",
      JSON.stringify({
        version: 1,
        state: {
          tournaments: cups,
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
  }, tournaments);
  await page.goto("/");
  await button(page, "Abrir Liga dos amigos").scrollIntoViewIfNeeded();
  await capture(page, "home-cards");
  await page.goto(`/tournament/${tournaments[2].id}/champion`);
  await expect(text(page, "Campeão!")).toBeVisible();
  await capture(page, "champion");
  await page.goto(`/tournament/${tournaments[2].id}/stats`);
  await expect(text(page, "Ranking da disputa")).toBeVisible();
  await text(page, "Partidas concluídas").scrollIntoViewIfNeeded();
  expect(
    await contrast(text(page, "Partidas concluídas")),
  ).toBeGreaterThanOrEqual(4.5);
  await capture(page, "statistics");
  await text(page, "Ranking da disputa").scrollIntoViewIfNeeded();
  await capture(page, "statistics-ranking");
  await page.goto(`/tournament/${tournaments[1].id}/bracket`);
  await expect(text(page, "O caminho até o troféu")).toBeVisible();
  if (page.viewportSize()!.width < 960) {
    await button(page, "Árvore completa").click();
    await expect(page.getByLabel(/Árvore completa do torneio/)).toBeVisible();
  }
  await capture(page, "bracket-overview");
});
