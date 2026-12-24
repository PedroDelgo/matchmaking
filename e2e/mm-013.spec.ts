import { test, expect } from "@playwright/test";
import { controlledAccount, seedProduct } from "./helpers/product-fixtures";
import type { Tournament } from "../src/features/tournaments/domain/types";
test("Home retoma Copa com nomes longos repetidos e placar extenso", async ({
  page,
}) => {
  await seedProduct(page, []);
  await controlledAccount(page, { signedIn: false });
  const click = async (name: string) =>
    page
      .getByRole("button", { name, exact: true })
      .last()
      .click({ timeout: 6000 });
  await page.goto("/tournament/create");
  await page
    .getByLabel("Nome do campeonato", { exact: true })
    .fill("Copa de Inverno");
  await click("Continuar");
  await click("Grupos + mata-mata");
  await click("8");
  await click("Continuar");
  await click("Criar campeonato");
  for (let i = 0; i < 8; i++) {
    await page
      .getByLabel("Nome ou apelido", { exact: true })
      .fill("Alexandre do Vale das Flores");
    await click("Adicionar");
  }
  await click("Sortear confrontos");
  await expect(page.getByText("Jogador", { exact: true })).toBeVisible();
  await page.goto("/");
  await click("Abrir Copa de Inverno");
  const match = page.getByRole("button", { name: /^Registrar / }).first();
  await expect(match).toHaveAccessibleName(/Flores · \d+ × .*Flores · \d+/);
  await match.click();
  await page.getByLabel("Placar A", { exact: true }).fill("12345");
  await page.getByLabel("Placar B", { exact: true }).fill("12345");
  await click("Salvar resultado");
  await page.reload();
  await expect(page.getByText("12345 × 12345", { exact: true })).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(page.viewportSize()!.width);
});
for (const other of [false, true])
  test(
    other ? "Copa complementar" : "Copa local da sala ao título",
    async ({ page }, info) => {
      const width = page.viewportSize()!.width;
      const n = (width === 390 || width === 768) !== other ? 16 : 8;
      const check = async (target: ReturnType<typeof btn>, step: string) => {
        const bar =
          width === 1440
            ? { y: page.viewportSize()!.height }
            : await page.getByTestId("floating-navigation").boundingBox();
        const rect = await target.boundingBox();
        if (!rect || !bar) throw Error("Ausência de controle");
        console.log(
          width,
          n,
          step,
          Math.round(rect.y + rect.height),
          Math.round(bar.y),
        );
        expect(rect.height).toBeGreaterThanOrEqual(44);
        expect(rect.y + rect.height).toBeLessThanOrEqual(bar.y);
      };
      await seedProduct(page, []);
      const api = await controlledAccount(page, { signedIn: true });
      await page.emulateMedia({
        reducedMotion: other ? "no-preference" : "reduce",
      });
      const btn = (name: string) =>
        page.getByRole("button", { name, exact: true });
      const click = async (name: string) =>
        btn(name).last().click({ timeout: 6000 });
      const shot = async (file: string) => {
        await page.evaluate(() => document.fonts.ready);
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
        ).toBeLessThanOrEqual(width);
        await page.screenshot({
          path: info.outputPath(width + "-" + file + ".png"),
        });
      };
      const data = () =>
        page.evaluate(
          () =>
            JSON.parse(localStorage.getItem("matchmaking-local-v1")!).state
              .tournaments[0] as Tournament,
        );
      await page.goto("/tournament/create");
      await page
        .getByLabel("Nome do campeonato", { exact: true })
        .fill("Copa do Parque");
      await click("Continuar");
      await click("Grupos + mata-mata");
      await click(String(n));
      await shot("criacao");
      await check(btn("Continuar"), "CTA");
      await click("Continuar");
      await page.reload();
      await expect(page.getByText(/Vitória 3/)).toBeVisible();
      await expect(
        page.getByRole("radio", { name: "Na minha conta" }),
      ).toHaveCount(0);
      await click("Criar campeonato");
      await click("Preencher com participantes de exemplo");
      await click("Sortear confrontos");
      await expect(btn("Rodada 1")).toBeVisible();
      const original = await data();
      await page.reload();
      await expect(btn("Rodada 1")).toBeVisible();
      expect((await data()).drawOrder).toEqual(original.drawOrder);
      await shot("grupos");
      await check(
        page.getByRole("button", { name: /^Registrar / }).last(),
        "jogo",
      );
      await btn("Ver sala").evaluate((el) =>
        el.scrollIntoView({ block: "center" }),
      );
      await check(btn("Ver sala"), "sala");
      await page.goto("/tournaments");
      await click("Abrir Copa do Parque");
      await expect(btn("Rodada 1")).toBeVisible();
      async function score(ko = false) {
        await page
          .getByRole("button", { name: /^Registrar / })
          .first()
          .click({ timeout: 5000 });
        await page.getByLabel("Placar A", { exact: true }).fill(ko ? "2" : "0");
        await page.getByLabel("Placar B", { exact: true }).fill("0");
        await click("Salvar resultado");
      }
      for (let i = 0; i < n / 4; i++) {
        if (i) await click("ABCD"[i]);
        for (let j = 0; j < 6; j++) await score();
        await expect(btn("Mata-mata")).toBeDisabled();
        if (!i) await shot("empate");
        for (let k = 0; k < 2; k++)
          await page
            .getByRole("button", { name: /^Escolher / })
            .first()
            .click({ timeout: 5000 });
        await click("Confirmar ordem");
      }
      await btn("Confirmar mata-mata").evaluate((el) =>
        el.scrollIntoView({ block: "center" }),
      );
      await check(btn("Confirmar mata-mata"), "cruzamento");
      await shot("classificados");
      await click("Confirmar mata-mata");
      await shot("chave");
      for (let i = 0; i < n / 2 - 1; i++) await score(true);
      await expect(page.getByTestId("cup-podium")).toBeVisible();
      await page.reload();
      await expect(page.getByTestId("cup-podium")).toBeVisible();
      await check(
        page.getByRole("button", { name: /^Corrigir / }).first(),
        "final",
      );
      await check(btn("Ver sala"), "fim");
      await check(btn("Histórico"), "histórico");
      await shot("campeao");
      const final = await data();
      await expect(page.getByTestId("cup-podium")).toContainText(
        final.participants.find((p) => p.id === final.championId)!.displayName,
      );
      expect(final.championId).toBe(final.matches.at(-1)?.winnerId);
      expect(final.matches).toHaveLength(2 * n - 1);
      await click("Grupos");
      await click("Rodada 1");
      await page
        .getByRole("button", { name: /^Corrigir / })
        .first()
        .click();
      await page.getByLabel("Placar A", { exact: true }).fill("1");
      await click("Salvar resultado");
      await expect(btn("Confirmar correção")).toBeVisible();
      await click("Cancelar");
      expect(await data()).toEqual(final);
      await click("Rodada 1");
      await page
        .getByRole("button", { name: /^Corrigir / })
        .first()
        .click();
      await page.getByLabel("Placar A", { exact: true }).fill("12345");
      await click("Salvar resultado");
      await click("Confirmar correção");
      await page.reload();
      await expect(btn("Mata-mata")).toBeDisabled();
      expect((await data()).championId).toBeUndefined();
      expect((await data()).cup?.retained?.matches).toEqual(
        final.cup?.bracket?.matches,
      );
      expect(
        api.writes.filter(
          (p) => p.startsWith("/tournament") || p === "/commands",
        ),
      ).toEqual([]);
    },
  );
