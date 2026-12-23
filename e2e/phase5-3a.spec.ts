import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { tournamentFixture } from "../tests/fixtures/tournaments";
import { recordResult } from "../src/features/tournaments/engine/tournament";
import { seedProduct, controlledAccount } from "./helpers/product-fixtures";

function cup() {
  const t = tournamentFixture("active", "22222222-2222-4222-8222-222222222222");
  t.name = "Copa da Vila";
  t.modality = "Videogame";
  const names = ["Lucas", "Bia", "Ana", "Marina"];
  t.drawOrder.forEach((id, i) => {
    t.participants.find((p) => p.id === id)!.displayName = names[i];
  });
  return recordResult(t, t.matches[0].id, 3, 1);
}

async function capture(page: Page, info: TestInfo, name: string) {
  await page.evaluate(() => document.fonts.ready);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
  await page.screenshot({ path: info.outputPath(name + ".png") });
}
const game = (page: Page, n: number) =>
  page.getByRole("button", {
    name: "Partida " + n + ", Semifinais",
    exact: true,
  });
test("rodada e classificação da Copa da Vila", async ({ page }, info) => {
  const t = cup();
  await seedProduct(page, [t]);
  await controlledAccount(page);
  await page.goto("/");
  await page.getByText("Copa da Vila", { exact: true }).first().click();
  await expect(game(page, 2)).toBeVisible();
  await capture(page, info, "chave");
  const { width, height } = page.viewportSize()!;
  const first = await game(page, 1).boundingBox(),
    second = await game(page, 2).boundingBox();
  console.log(width, "games", first, second);
  await expect(game(page, 2)).toContainText("Ana");
  await expect(game(page, 2)).toContainText("Marina");
  await expect(game(page, 2)).toContainText("Registrar placar");
  if (width < 720) {
    expect(second!.y + second!.height).toBeLessThanOrEqual(height - 86);
    await page.getByRole("button", { name: "Árvore completa" }).click();
    await expect(page.getByLabel(/Árvore completa do torneio/)).toBeVisible();
    await page.getByRole("button", { name: "Por rodada" }).click();
  }
  await game(page, 2).click();
  await expect(page.getByLabel(/^Placar de /)).toHaveCount(2);
});

test("vitórias, saldo e detalhes com teclado", async ({ page }, info) => {
  let t = cup();
  t = recordResult(t, t.matches[1].id, 2, 0);
  t = recordResult(t, t.matches[2].id, 3, 1);
  await seedProduct(page, [t]);
  await controlledAccount(page);
  await page.goto("/tournament/" + t.id + "/bracket");
  await page.getByRole("tab", { name: "Estatísticas" }).click();
  await expect(
    page.getByText("Ranking da disputa", { exact: true }),
  ).toBeVisible();
  await capture(page, info, "ranking");
  const { width, height } = page.viewportSize()!;
  if (width >= 720) return;
  const rows = page.getByRole("button", { name: /º, .*vitórias, saldo/ });
  await expect(rows).toHaveCount(4);
  await expect(rows.first()).toHaveAccessibleName(/Lucas.*2 vitórias, saldo 4/);
  for (const row of await rows.all()) {
    const box = (await row.boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.y + box.height).toBeLessThanOrEqual(height - 86);
    expect(
      await row.evaluate((el) => el.scrollWidth <= el.clientWidth),
    ).toBeTruthy();
  }
  const last = rows.last();
  console.log(width, "last", await last.boundingBox());
  await last.focus();
  await page.keyboard.press("Enter");
  const detail = page.getByText(/Maior sequência de vitórias/);
  await expect(detail).toBeVisible();
  await expect
    .poll(async () => {
      const box = (await detail.boundingBox())!;
      return box.y + box.height;
    })
    .toBeLessThanOrEqual(height - 86);
  await capture(page, info, "detalhe");
  await expect(last).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(detail).toHaveCount(0);
  await expect(last).toBeFocused();
  await page.getByRole("button", { name: "Tabela completa" }).click();
  await expect(page.getByText("PF", { exact: true })).toBeVisible();
});
test("espectador acompanha sem registrar", async ({ page }, info) => {
  const t = cup();
  await controlledAccount(page, {
    signedIn: true,
    role: "viewer",
    cups: { [t.id]: t },
  });
  await page.goto("/tournament/" + t.id + "/bracket?source=cloud");
  await expect(game(page, 2)).toContainText("Acompanhar confronto");
  await expect(page.getByText("Reconectando", { exact: true })).toBeVisible();
  await expect(page.getByText(/registrar ou revisar/)).toHaveCount(0);
  await capture(page, info, "espectador");
  const { width, height } = page.viewportSize()!;
  if (width < 720) {
    const b = (await game(page, 2).boundingBox())!;
    console.log(width, "viewer", b);
    expect(b.y + b.height).toBeLessThanOrEqual(height - 86);
  }
  await game(page, 2).click();
  await expect(page.getByText(/Somente o organizador registra/)).toBeVisible();
  await expect(page.getByLabel(/^Placar de /)).toHaveCount(0);
  await page.goto("/tournament/" + t.id + "/stats?source=cloud");
  await expect(
    page.getByText("Ranking da disputa", { exact: true }),
  ).toBeVisible();
  if (width < 720) {
    const last = page.getByRole("button", { name: /4º, .*vitórias, saldo/ });
    const box = (await last.boundingBox())!;
    expect(box.y + box.height).toBeLessThanOrEqual(height - 86);
  }
  await capture(page, info, "ranking-espectador");
});

test("nomes longos e homônimos mantêm a identidade", async ({ page }, info) => {
  const t = cup();
  t.participants[0].displayName = "Alexandre dos Santos";
  t.participants[1].displayName = "Alexandre dos Santos";
  await seedProduct(page, [t]);
  await controlledAccount(page);
  await page.goto("/tournament/" + t.id + "/stats");
  const rows = page.getByRole("button", { name: /Alexandre dos Santos/ });
  await expect(rows).toHaveCount(2);
  for (const id of [1, 2])
    await expect(
      page.getByText("Alexandre dos Santos · " + id, { exact: false }),
    ).toBeVisible();
  for (const row of await rows.all())
    expect(
      await row.evaluate((el) => el.scrollWidth <= el.clientWidth),
    ).toBeTruthy();
  await capture(page, info, "nomes");
});
