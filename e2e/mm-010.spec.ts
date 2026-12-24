import { test, expect, type Page } from "@playwright/test";
import { controlledAccount, seedProduct } from "./helpers/product-fixtures";
import { tournamentFixture } from "../tests/fixtures/tournaments";
const btn = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
async function format(page: Page) {
  await page.goto("/tournament/create");
  await page
    .getByLabel("Nome do campeonato", { exact: true })
    .fill("Copa do Parque");
  await page.getByRole("radio", { name: "Videogame", exact: true }).click();
  await btn(page, "Continuar").click();
  await expect(btn(page, "4")).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(
    () =>
      new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
  );
}
test("MM010 formato e revisão", async ({ page }, info) => {
  await controlledAccount(page);
  await format(page);
  const c = btn(page, "Continuar"),
    b = (await c.boundingBox())!;
  console.log(
    info.project.name,
    "CTA",
    b.y,
    b.y + b.height,
    (await page.getByTestId("floating-navigation").isVisible())
      ? await page.getByTestId("floating-navigation").boundingBox()
      : null,
  );
  await page.screenshot({ path: info.outputPath("formato.png") });
  if (page.viewportSize()!.width <= 390) {
    const top = (await page.getByTestId("floating-navigation").boundingBox())!
      .y;
    expect(b.y + b.height).toBeLessThan(top);
    await expect(c).toBeInViewport({ ratio: 1 });
  }
  for (const control of [btn(page, "4"), btn(page, "8"), btn(page, "16"), c]) {
    expect((await control.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }
  await btn(page, "4").focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText(/2 rodadas · 3 partidas/)).toBeVisible();
  await c.click();
  await expect(
    page.getByText("Tudo pronto para começar?", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText(/selecione manualmente o vencedor/),
  ).toBeVisible();
  await page.screenshot({ path: info.outputPath("revisao.png") });
  await page.getByRole("radio", { name: "Na minha conta" }).click();
  await expect(btn(page, "Entrar e continuar criação")).toBeVisible();
  await btn(page, "Continuar neste dispositivo").click();
  // No desktop, a navegação também oferece a entrada para criar.
  await btn(page, "Criar campeonato").last().click();
  await expect(page.getByLabel("Nome ou apelido")).toBeVisible();
  await page.goto("/");
  await btn(page, "Abrir Copa do Parque").click();
  await expect(page.getByLabel("Nome ou apelido")).toBeVisible();
});

for (const guest of [false, true]) {
  test(
    guest ? "MM010 convidado" : "MM010 indisponível",
    async ({ page }, info) => {
      test.skip(
        !guest && process.env.MM010_OFFLINE !== "1",
        "Exige preview sem URL da API",
      );
      const cup = tournamentFixture("draft", "local");
      await seedProduct(page, [cup]);
      const service = await controlledAccount(page, { signedIn: true, guest });
      if (!guest) {
        await page.goto("/tournaments");
        await expect(btn(page, "Abrir perfil de Pedro da conta")).toBeVisible();
        await btn(page, "Na nuvem").click();
        await expect(btn(page, "Ver neste dispositivo")).toBeVisible();
        await expect(btn(page, "Entrar na minha conta")).toHaveCount(0);
        await page.screenshot({ path: info.outputPath("conta.png") });
        await btn(page, "Ver neste dispositivo").click();
        await expect(btn(page, "Abrir " + cup.name)).toBeVisible();
      }
      await page.goto("/tournament/local/lobby");
      const reason = guest
        ? /Você está como convidado/
        : /Campeonatos na nuvem indisponíveis/;
      const notice = page.getByText(reason).first();
      await expect(notice).toBeVisible();
      await notice.evaluate((el) => el.scrollIntoView({ block: "center" }));
      await expect(btn(page, "Salvar na minha conta")).toHaveCount(0);
      await page.screenshot({ path: info.outputPath("copia.png") });
      await format(page);
      await btn(page, "4").click();
      await btn(page, "Continuar").click();
      await page.getByRole("radio", { name: "Na minha conta" }).click();
      await expect(page.getByText(reason)).toBeVisible();
      await page.reload();
      await expect(page.getByText(reason)).toBeVisible();
      await expect(
        page.getByText("Copa do Parque", { exact: true }),
      ).toBeVisible();
      await expect(page.getByText("4 vagas")).toBeVisible();
      await expect(btn(page, "Entrar e continuar criação")).toHaveCount(0);
      const local = btn(page, "Continuar neste dispositivo");
      await local.evaluate((el) => el.scrollIntoView({ block: "center" }));
      await page.screenshot({ path: info.outputPath("destino.png") });
      await local.click();
      // No desktop, a navegação também oferece a entrada para criar.
      await btn(page, "Criar campeonato").last().click();
      await expect(page.getByLabel("Nome ou apelido")).toBeVisible();
      expect(service.writes.filter((p) => p.startsWith("/tournament"))).toEqual(
        [],
      );
    },
  );
}
test("MM010 origens e paginação", async ({ page }, info) => {
  const local = tournamentFixture("draft", "local");
  await seedProduct(page, [local]);
  const a = tournamentFixture("active", "22222222-2222-4222-8222-222222222222");
  const b = tournamentFixture(
    "completed",
    "33333333-3333-4333-8333-333333333333",
  );
  await controlledAccount(page, {
    signedIn: true,
    pageSize: 1,
    cups: { [a.id]: a, [b.id]: b },
  });
  await page.goto("/");
  const counters = page.getByTestId("home-counters");
  await expect(counters).toContainText("Somente campeonatos carregados");
  await expect(counters).toContainText(/02\s*Campeonatos/);
  await expect(
    page.getByText("Armazenamento local · Neste dispositivo", { exact: true }),
  ).toHaveCount(0);
  await counters.evaluate((el) => el.scrollIntoView({ block: "center" }));
  await page.screenshot({ path: info.outputPath("parcial.png") });
  await btn(page, "Na nuvem").click();
  await expect(counters).toContainText(/01\s*Campeonatos/);
  await btn(page, "Carregar mais da nuvem").click();
  await expect(counters).toContainText(/02\s*Campeonatos/);
  await expect(counters).not.toContainText("Somente");
  await btn(page, "Todas as origens").click();
  await expect(counters).toContainText(/03\s*Campeonatos/);
  await page.goto("/tournaments");
  await btn(page, "Na nuvem").click();
  const search = page.getByLabel("Buscar campeonato");
  await search.fill("Desafio");
  await btn(page, "Carregar mais da nuvem").click();
  await expect(search).toHaveValue("Desafio");
  await expect(btn(page, "Abrir " + b.name)).toBeVisible();
  await expect(btn(page, "Abrir " + local.name)).toHaveCount(0);
});
