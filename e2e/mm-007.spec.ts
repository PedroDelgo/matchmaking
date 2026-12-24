import { test, expect, type Locator, type TestInfo } from "@playwright/test";
import { controlledAccount, seedProduct } from "./helpers/product-fixtures";
import { tournamentFixture } from "../tests/fixtures/tournaments";
import { recordResult } from "../src/features/tournaments/engine/tournament";

async function visible(target: Locator, info: TestInfo, state: string) {
  const page = target.page();
  await expect(target).toBeInViewport({ ratio: 1 });
  await page.evaluate(() => document.fonts.ready);
  await expect(target).toBeVisible();
  const probe = () =>
    target.evaluate((el) => {
      const b = el.getBoundingClientRect();
      const hit = (y: number) =>
        [0.15, 0.5, 0.85].every((x) =>
          el.contains(document.elementFromPoint(b.x + x * b.width, y)),
        );
      return {
        center: hit(b.y + b.height / 2),
        bottom: hit(b.bottom - 5),
        fits: document.documentElement.scrollWidth <= innerWidth,
      };
    });
  const nav = page.getByTestId("floating-navigation");
  await expect(nav).toBeVisible();
  const top = (await nav.boundingBox())!.y;
  const initial = await probe();
  const b = (await target.boundingBox())!;
  console.log(
    JSON.stringify({ ...initial, top }),
    info.project.name,
    state,
    Math.round(b.y),
    Math.round(b.y + b.height),
  );
  await page.screenshot({ path: info.outputPath(state + ".png") });
  expect(initial.fits).toBe(true);
  const clearance = top - b.y - b.height;
  expect.soft(clearance, state + " antes de rolar").toBeGreaterThanOrEqual(0);
  if (state === "ranking" || state === "retomada") {
    expect(b.height).toBeGreaterThanOrEqual(44);
    await target.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await expect
      .poll(probe)
      .toEqual({ center: true, bottom: true, fits: true });
    const after = (await target.boundingBox())!;
    console.log(
      state,
      "scroll",
      b.y - after.y,
      "bottom",
      after.y + after.height,
    );
    expect(after.y + after.height).toBeLessThanOrEqual(
      (await nav.boundingBox())!.y,
    );
    if (state === "ranking") {
      expect(after.y).toBeLessThan(b.y);
      await page.getByRole("button", { name: /3º, .*vitórias, saldo/ }).focus();
      await page.keyboard.press("Tab");
      await expect(target).toBeFocused();
      await expect
        .poll(probe)
        .toEqual({ center: true, bottom: true, fits: true });
    }
    await page.screenshot({ path: info.outputPath(state + "-scroll.png") });
    expect
      .soft(initial, state + " antes de rolar")
      .toEqual({ center: true, bottom: true, fits: true });
  }
}
for (const viewer of [false, true]) {
  test(
    viewer
      ? "espectador consulta a disputa"
      : "organizador retoma da sala ao ranking",
    async ({ page }, info) => {
      test.skip(
        ![320, 390].includes(page.viewportSize()!.width),
        "MM-007 cobre 320 e 390 px",
      );
      const id = "22222222-2222-4222-8222-222222222222";
      const cup = tournamentFixture(viewer ? "active" : "draft", id);
      cup.name = "Copa de Inverno dos Amigos da Vila Olímpica";
      const names = [
        "Ana Carolina dos Santos",
        "Marina Almeida da Silva",
        "Lucas",
        "Bia",
      ];
      const btn = (name: string) =>
        page.getByRole("button", { name, exact: true });
      const card = btn("Abrir " + cup.name);
      const game = btn("Partida 2, Semifinais");
      if (viewer) {
        cup.participants.forEach((p, i) => (p.displayName = names[i]));
        await controlledAccount(page, {
          signedIn: true,
          role: "viewer",
          cups: { [id]: recordResult(cup, cup.matches[0].id, 3, 1) },
        });
      } else {
        await seedProduct(page, [cup]);
        await controlledAccount(page);
        await page.goto("/");
        await visible(card, info, "rascunho");
        await card.click();
        await visible(btn("Adicionar"), info, "sala");
        for (const name of names) {
          await page.getByLabel("Nome ou apelido", { exact: true }).fill(name);
          await btn("Adicionar").click();
        }
        await btn("Sortear confrontos").click();
        const first = btn("Partida 1, Semifinais");
        await visible(first, info, "chave");
        await first.click();
        const scores = page.getByLabel(/^Placar de /);
        await scores.first().fill("3");
        await scores.last().fill("1");
        await btn("Confirmar resultado").click();
        await btn("Salvar resultado").click();
        await btn("Continuar no chaveamento").click();
        await expect(game).toBeVisible();
      }
      await page.goto("/");
      await expect(card).toContainText("Continuar disputa");
      await visible(card, info, "ativa");
      await card.click();
      await expect(game).toContainText(
        viewer ? "Acompanhar confronto" : "Registrar placar",
      );
      await visible(game, info, "retomada");
      if (viewer) {
        await game.click();
        await expect(
          page.getByText(/Somente o organizador registra/),
        ).toBeVisible();
        await expect(page.getByLabel(/^Placar de /)).toHaveCount(0);
        await page.goBack();
        await expect(game).toBeVisible();
      }
      await page.getByRole("tab", { name: "Estatísticas" }).click();
      const rows = page.getByRole("button", { name: /º, .*vitórias, saldo/ });
      await expect(rows).toHaveCount(4);
      await expect(rows.first()).toHaveAccessibleName(
        /1º, .*1 vitórias, saldo \+?2/,
      );
      await visible(rows.last(), info, "ranking");
    },
  );
}
