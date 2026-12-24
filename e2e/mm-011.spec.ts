import {
  createTournament,
  addParticipant,
  startTournament,
  recordResult,
} from "../src/features/tournaments/engine/tournament";
import { test, expect } from "@playwright/test";
import { controlledAccount, seedProduct } from "./helpers/product-fixtures";
import { tournamentFixture } from "../tests/fixtures/tournaments";
import type { Tournament } from "../src/features/tournaments/domain/types";
test("Liga local do rascunho à correção do título", async ({ page }, info) => {
  test.setTimeout(90000);
  const old = tournamentFixture("draft", "legacy");
  await seedProduct(page, [old]);
  const api = await controlledAccount(page, { signedIn: true });
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const shot = async (file: string) => {
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: info.outputPath(file + ".png") });
  };
  const data = () =>
    page.evaluate(
      () =>
        JSON.parse(localStorage.getItem("matchmaking-local-v1")!).state
          .tournaments as Tournament[],
    );
  await page.goto("/tournament/create");
  await page
    .getByLabel("Nome do campeonato", { exact: true })
    .fill("Liga do Parque");
  await button("Continuar").click();
  await button("Pontos corridos").click();
  await button("8").click();
  await expect(page.getByText(/7 rodadas · 28 partidas/)).toBeVisible();
  await expect(button("16")).toHaveCount(0);
  await button("4").click();
  await expect(page.getByText(/3 rodadas · 6 partidas/)).toBeVisible();
  await shot("formato");
  await expect(button("Continuar")).toBeInViewport({ ratio: 1 });
  await button("Continuar").click();
  await page.reload();
  await expect(page.getByText(/Vitória 3/)).toBeVisible();
  await expect(page.getByRole("radio", { name: "Na minha conta" })).toHaveCount(
    0,
  );
  await page
    .getByText(/Vitória 3/)
    .evaluate((el) => el.scrollIntoView({ block: "center" }));
  await shot("revisao");
  await button("Criar campeonato").last().click();
  await expect(page.getByText(/Cópia na nuvem indisponível/)).toBeVisible();
  await button("Preencher com participantes de exemplo").click();
  await button("Sortear confrontos").click();
  await expect(button("Rodada 1")).toBeVisible();
  await shot("rodadas");
  await expect(button("Rodada 1")).toBeInViewport({ ratio: 1 });
  async function score(edit = false) {
    const game = page
      .getByRole("button", {
        name: edit ? /^Corrigir .* × / : /^Registrar .* × /,
      })
      .first();
    await game.click();
    await page.getByLabel("Placar A", { exact: true }).fill(edit ? "2" : "1");
    await page.getByLabel("Placar B", { exact: true }).fill("1");
    await button(edit ? "Salvar correção" : "Salvar resultado").click();
    await expect(page.getByLabel("Placar A", { exact: true })).toHaveCount(0);
  }
  for (let r = 1; r <= 3; r++) {
    await button("Rodada " + r).click();
    await score();
    if (r === 1) {
      await page.goto("/");
      await expect(button("Abrir Liga do Parque")).toBeVisible();
      await shot("retomada");
      await button("Abrir Liga do Parque").click();
      await expect(button("Rodada 1")).toBeVisible();
      await expect(
        page.getByText("1/6 jogos").filter({ visible: true }),
      ).toHaveCount(1);
      await button("Classificação").click();
      await expect(
        page.getByRole("button", { name: /1 ponto, saldo/ }),
      ).toHaveCount(2);
      await shot("classificacao");
      const entry = page
        .getByRole("button", { name: /1 ponto, saldo/ })
        .first();
      await entry.focus();
      await page.keyboard.press("Enter");
      await expect(
        page.getByText(/pontos marcados · 1 sofridos/),
      ).toBeVisible();
      await button("Rodadas").click();
    }
    await score();
  }
  await expect(page.getByText("Empate na liderança")).toBeVisible();
  await shot("empate");
  const bar = page.getByTestId("floating-navigation");
  if (await bar.isVisible()) {
    const box = (await button("Confirmar campeão").boundingBox())!;
    expect(box.y + box.height).toBeLessThan((await bar.boundingBox())!.y);
  }
  await expect(button("Confirmar campeão")).toBeDisabled();
  await button("Marina").click();
  await button("Confirmar campeão").click();
  await page.reload();
  await expect(
    page.getByText("Campeão da liga", { exact: true }),
  ).toBeVisible();
  await shot("campeao");
  const [before, legacy] = await data();
  expect(legacy).toEqual(old);
  expect(before.decision?.participantId).toBe(before.participants[1].id);
  await button("Rodadas").click();
  await button("Rodada 1").click();
  await score(true);
  await expect(page.getByText(/Classificação final/)).toBeVisible();
  await page.reload();
  await expect(page.getByText(/Classificação final/)).toBeVisible();
  expect(api.reads.filter((p) => p.includes(before.id))).toEqual([]);
  const [after] = await data();
  expect(after.decision).toBeUndefined();
  expect(after.championId).toBe(after.matches[0].participant1Id);
  expect(after.matches.slice(1)).toEqual(before.matches.slice(1));
  expect(api.writes.filter((p) => p.startsWith("/tournament"))).toEqual([]);
  await shot("corrigido");
});
test("Oito vagas, última rodada e título por pontos", async ({
  page,
}, info) => {
  const api = await controlledAccount(page, { signedIn: true });
  let t: Tournament = {
    ...createTournament({
      name: "Liga de Inverno",
      modality: "Futebol",
      capacity: 8,
    }),
    format: "league",
  };
  for (const n of [
    "Ana",
    "Bia",
    "Caio",
    "Davi",
    "Eva",
    "Felipe",
    "Gabi",
    "Hugo",
  ])
    t = addParticipant(t, n);
  t = startTournament(t, () => 0.99);
  for (const m of t.matches.slice(0, -1)) t = recordResult(t, m.id, 1, 1);
  await page.addInitScript((cup) => {
    localStorage.setItem(
      "matchmaking-local-v1",
      JSON.stringify({
        version: 2,
        state: {
          schema: "local-formats",
          tournaments: [cup],
          profile: { id: "me", nickname: "Organizador" },
          draft: {
            capacity: 8,
            modality: "Futebol",
            customModality: "",
            name: "",
            step: 0,
          },
        },
      }),
    );
  }, t);
  await page.goto("/tournament/" + t.id + "/bracket");
  await expect(page.getByText("27/28 jogos")).toBeVisible();
  await expect(page.getByRole("button", { name: "Rodada 7" })).toBeInViewport({
    ratio: 1,
  });
  await page.getByRole("button", { name: /^Registrar .* × / }).click();
  await page.getByLabel("Placar A").fill("3");
  await page.getByLabel("Placar B").fill("0");
  await page.getByRole("button", { name: "Salvar resultado" }).click();
  await expect(page.getByText("Campeão da liga")).toBeVisible();
  const last = page
    .getByRole("button", { name: /pontos, saldo .*detalhes/ })
    .last();
  await last.evaluate((el) => el.scrollIntoView({ block: "center" }));
  await expect(last).toBeInViewport({ ratio: 1 });
  const nav = page.getByTestId("floating-navigation");
  if (await nav.isVisible()) {
    const box = (await last.boundingBox())!;
    expect(box.y + box.height).toBeLessThan((await nav.boundingBox())!.y);
  }
  await page.screenshot({ path: info.outputPath("oito.png") });
  expect(api.writes.filter((p) => p.startsWith("/tournament"))).toEqual([]);
  expect(api.reads.filter((p) => p.includes(t.id))).toEqual([]);
});
