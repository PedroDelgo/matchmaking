import { test, expect } from "@playwright/test";
import { tournamentFixture } from "../tests/fixtures/tournaments";
import { recordResult } from "../src/features/tournaments/engine/tournament";
import { seedProduct, controlledAccount } from "./helpers/product-fixtures";

for (const scenario of ["ativa", "longa", "rascunho", "vazia", "concluída"]) {
  test("Home 5.3B " + scenario, async ({ page }, info) => {
    const active = tournamentFixture("active");
    const long = scenario === "longa";
    active.name = long
      ? "Copa de Inverno dos Amigos da Vila Olímpica de São Paulo"
      : "Copa da Vila";
    active.modality = "Videogame";
    const names = [
      "Lucas",
      "Bia",
      long ? "Ana Carolina dos Santos" : "Ana",
      long ? "Marina Almeida da Silva" : "Marina",
    ];
    active.drawOrder.forEach((id, index) => {
      active.participants.find((p) => p.id === id)!.displayName = names[index];
    });
    const started = recordResult(active, active.matches[0].id, 3, 1);
    const draft = tournamentFixture("draft"),
      done = tournamentFixture("completed");
    const playing = scenario === "ativa" || long;
    await seedProduct(
      page,
      playing
        ? [draft, started]
        : scenario === "rascunho"
          ? [draft, done]
          : scenario === "vazia"
            ? []
            : [done],
    );
    await controlledAccount(page);
    await page.goto("/");
    const btn = (name: string) =>
      page.getByRole("button", { name, exact: true });
    await expect(btn("Criar campeonato").last()).toBeVisible();
    await expect(btn("Entrar com código")).toBeVisible();
    await expect(
      page.getByRole("tab", { name: "Perfil", exact: true }),
    ).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBeTruthy();
    await page.screenshot({
      path: info.outputPath("home-" + scenario + ".png"),
    });
    if (playing || scenario === "rascunho") {
      const card = btn("Abrir " + (playing ? started : draft).name);
      await expect(card).toHaveCount(1);
      await expect(card).toContainText("Neste dispositivo");
      await expect(card).toContainText(
        playing ? "Continuar disputa" : "Retomar sala",
      );
      if (playing)
        await expect(card).toContainText(names[2] + " × " + names[3]);
      const box = (await card.boundingBox())!;
      console.log(
        scenario,
        page.viewportSize()!.width,
        box.y,
        box.y + box.height,
      );
      expect(box.y + box.height).toBeLessThan(page.viewportSize()!.height - 86);
      await expect(btn("Ver todos")).toBeVisible();
      await card.focus();
      await card.press("Enter");
      await expect(page).toHaveURL(
        playing ? /active\/bracket$/ : /draft\/lobby$/,
      );
    } else {
      await expect(
        page.getByText("Continuar disputa", { exact: true }),
      ).toHaveCount(0);
      await expect(page.getByText("Retomar sala", { exact: true })).toHaveCount(
        0,
      );
    }
  });
}
