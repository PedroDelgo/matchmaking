import { expect, test, type Page } from "@playwright/test";
import { tournamentFixture } from "../tests/fixtures/tournaments";
import { controlledAccount, seedProduct } from "./helpers/product-fixtures";

async function capture(page: Page, name: string) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBe(true);
  await page.screenshot({
    path: `.artifacts/phase5-2/20261214/screenshots/${page.viewportSize()!.width}/${name}.png`,
  });
}

test("5.2: sala prioriza adicionar participantes e mantém importação secundária", async ({
  page,
}, info) => {
  const cup = tournamentFixture("draft", "orientation-cup");
  await seedProduct(page, [cup]);
  await page.goto(`/tournament/${cup.id}/lobby?created=1`);
  const field = page.getByLabel("Nome ou apelido", { exact: true }),
    add = page.getByRole("button", { name: "Adicionar", exact: true });
  await expect(field).toBeVisible();
  const bounds = {
    field: await field.boundingBox(),
    add: await add.boundingBox(),
    copy: await page
      .getByRole("button", { name: "Salvar na minha conta", exact: true })
      .boundingBox(),
  };
  expect(bounds.field!.y).toBeLessThan(bounds.copy!.y);
  if (page.viewportSize()!.width === 390)
    expect(bounds.add!.y + bounds.add!.height).toBeLessThan(750);
  await capture(page, "01-lobby-primary-action");
  await field.fill("Ana");
  await field.press("Enter");
  await expect(page.getByText("Ana", { exact: true })).toBeVisible();
  const saved = await page.evaluate(
    () =>
      JSON.parse(localStorage.getItem("matchmaking-local-v1")!).state
        .tournaments[0],
  );
  expect(saved.participants).toHaveLength(1);
  expect(saved.status).toBe("draft");
  await info.attach("lobby-action-position", {
    body: JSON.stringify(bounds),
    contentType: "application/json",
  });
});

test("5.2: login retorna à intenção de cópia e exige confirmar novamente", async ({
  page,
}) => {
  const cup = tournamentFixture("active", "import-intent");
  await seedProduct(page, [cup]);
  const service = await controlledAccount(page);
  await page.goto(`/tournament/${cup.id}/lobby`);
  const original = await page.evaluate(() =>
    JSON.stringify(
      JSON.parse(localStorage.getItem("matchmaking-local-v1")!).state
        .tournaments,
    ),
  );
  await page
    .getByRole("button", { name: "Salvar na minha conta", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Entrar na minha conta", exact: true })
    .click();
  await expect(page).toHaveURL(
    /\/auth\/sign-in\?returnTo=import&localTournamentId=import-intent$/,
  );
  await page.getByLabel("E-mail", { exact: true }).fill("phase52@example.test");
  await page.getByLabel("Senha", { exact: true }).fill("fixture-password");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page).toHaveURL(
    /\/tournament\/import-intent\/lobby\?showImport=1$/,
  );
  await expect(
    page
      .getByText("Salvar uma cópia na nuvem", { exact: true })
      .filter({ visible: true }),
  ).toBeVisible();
  expect(
    service.writes.filter((path) => path === "/tournament-imports"),
  ).toHaveLength(0);
  await capture(page, "02-import-intent-restored");
  await page
    .getByRole("button", { name: "Salvar na minha conta", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Confirmar cópia", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Abrir cópia na nuvem", exact: true }),
  ).toBeVisible();
  expect(
    service.writes.filter((path) => path === "/tournament-imports"),
  ).toHaveLength(1);
  expect(
    await page.evaluate(() =>
      JSON.stringify(
        JSON.parse(localStorage.getItem("matchmaking-local-v1")!).state
          .tournaments,
      ),
    ),
  ).toBe(original);
  expect(service.blocked).toEqual([]);
});

for (const path of ["/", "/tournaments"]) {
  test(`5.2: ${path} separa consulta, falha e vazio confirmado`, async ({
    page,
  }) => {
    await seedProduct(page, []);
    const service = await controlledAccount(page, {
      signedIn: true,
      list: "loading",
    });
    try {
      await page.goto(path, { waitUntil: "domcontentloaded" });
      await expect(
        page.getByText("Buscando campeonatos na nuvem…", { exact: true }),
      ).toBeVisible();
      await expect(
        page.getByText("Seu primeiro campeonato começa aqui.", { exact: true }),
      ).toHaveCount(0);
      await capture(page, path === "/" ? "03-home-loading" : "04-list-loading");
      service.releaseList("error");
      await expect(
        page.getByRole("button", { name: "Tentar novamente", exact: true }),
      ).toBeVisible();
      await expect(
        page.getByText("Seu primeiro campeonato começa aqui.", { exact: true }),
      ).toHaveCount(0);
      await capture(page, path === "/" ? "05-home-error" : "06-list-error");
      service.list = "success";
      await page
        .getByRole("button", { name: "Tentar novamente", exact: true })
        .click();
      await expect(
        page.getByText("Seu primeiro campeonato começa aqui.", { exact: true }),
      ).toBeVisible();
      expect(service.blocked).toEqual([]);
    } finally {
      service.releaseList("success");
    }
  });
}

test("5.2: erro de atualização conserva cards e não contamina o filtro local", async ({
  page,
}) => {
  const cloudId = "22222222-2222-4222-8222-222222222222";
  await seedProduct(page, []);
  const service = await controlledAccount(page, {
    signedIn: true,
    cups: { [cloudId]: tournamentFixture("active", "cloud-active") },
  });
  await page.goto("/tournaments");
  const card = page.getByRole("button", {
    name: "Abrir Liga dos amigos",
    exact: true,
  });
  await expect(card).toBeVisible();
  service.list = "error";
  await page
    .getByRole("button", { name: "Atualizar nuvem", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Tentar novamente", exact: true }),
  ).toBeVisible();
  await expect(card).toBeVisible();
  await expect(
    page.getByText("Os campeonatos já carregados continuam visíveis.", {
      exact: true,
    }),
  ).toBeVisible();
  await capture(page, "07-list-keeps-loaded-cards");
  await page
    .getByRole("button", { name: "Neste dispositivo", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Tentar novamente", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByText("Nenhum campeonato neste dispositivo.", { exact: true }),
  ).toBeVisible();
  await capture(page, "08-local-list-isolated");
  expect(service.blocked).toEqual([]);
});
