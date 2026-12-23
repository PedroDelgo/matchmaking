import { test, expect } from "@playwright/test";
import { tournamentFixture } from "../tests/fixtures/tournaments";
import { controlledAccount, seedProduct } from "./helpers/product-fixtures";

for (const long of [false, true]) {
  test(
    "sala local " + (long ? "com nomes longos" : "vazia"),
    async ({ page }, info) => {
      const t = tournamentFixture("draft", "sala");
      t.name = long
        ? "Copa de Inverno dos Amigos da Vila Olímpica de São Paulo"
        : "Copa da Vila";
      await seedProduct(page, [t]);
      await controlledAccount(page);
      await page.goto("/tournament/sala/lobby?created=1");
      if (long) {
        await page.evaluate(() => {
          const key = "matchmaking-local-v1",
            data = JSON.parse(localStorage.getItem(key)!);
          data.state.profile.nickname = "Alexandre da Silva dos Santos";
          localStorage.setItem(key, JSON.stringify(data));
        });
        await page.reload();
        await expect(page.getByText(/Organizador: Alexandre/)).toBeVisible();
      }
      const field = page.getByLabel("Nome ou apelido", { exact: true }),
        btn = (name: string) => page.getByRole("button", { name, exact: true }),
        add = btn("Adicionar");
      await expect(field).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      const { width, height } = page.viewportSize()!;
      const b = (await add.boundingBox())!;
      console.log(
        width,
        long,
        (await field.boundingBox())!.y,
        b.y,
        b.y + b.height,
      );
      if (width < 720) {
        expect(b.y + b.height).toBeLessThan(height - 86);
        expect(b.height).toBeGreaterThanOrEqual(44);
        expect((await field.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      }
      await page.screenshot({
        path: info.outputPath(long ? "sala-longa.png" : "sala.png"),
      });
      await field.focus();
      await expect(field).toBeFocused();
      await field.press("Enter");
      await expect(
        page.getByText(/Nome do participante é obrigatório/),
      ).toBeVisible();
      await field.fill("Ana");
      await field.press("Enter");
      await btn("Editar Ana, jogador 1").click();
      await expect(field).toBeFocused();
      const duplicate = page.getByText(/Esse apelido já está/);
      await expect(duplicate).toHaveCount(0);
      await field.fill("Marina");
      await btn("Salvar apelido").click();
      await field.fill("marina");
      await expect(duplicate).toBeVisible();
      await field.fill("");
      await btn("Remover Marina, jogador 1").click();
      await btn("Remover").click();
      await expect(btn("Editar Marina, jogador 1")).toHaveCount(0);
      await expect(btn("Salvar na minha conta")).toBeVisible();
    },
  );
}
test("espectador não edita a sala", async ({ page }) => {
  const id = "22222222-2222-4222-8222-222222222222";
  await controlledAccount(page, {
    signedIn: true,
    role: "viewer",
    cups: { [id]: tournamentFixture("draft", id) },
  });
  await page.goto("/tournament/" + id + "/lobby?source=cloud");
  await expect(page.getByText(/Na nuvem .*Você acompanha/)).toBeVisible();
  await expect(page.getByLabel("Nome ou apelido")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Sortear confrontos" }),
  ).toBeDisabled();
});
