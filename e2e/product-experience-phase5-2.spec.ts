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

test("5.2: Home com atividade aproxima a disputa e histórico mantém filtros", async ({
  page,
}, info) => {
  await seedProduct(page, [
    tournamentFixture("draft"),
    tournamentFixture("active"),
    tournamentFixture("completed"),
  ]);
  await page.goto("/");
  await expect(page.getByText("Bora competir?", { exact: true })).toHaveCount(
    0,
  );
  const active = page.getByRole("button", {
    name: "Abrir Liga dos amigos",
    exact: true,
  });
  await expect(active).toBeVisible();
  const firstHome = await active.boundingBox();
  if (page.viewportSize()!.width === 390) {
    expect(firstHome!.y).toBeLessThan(500);
    expect(firstHome!.height).toBeLessThan(320);
  }
  await capture(page, "09-home-with-activity");
  await active.focus();
  await active.press("Enter");
  await expect(page).toHaveURL(/\/tournament\/active\/bracket$/);
  await page.getByRole("tab", { name: "Torneios", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Meus campeonatos", exact: true }),
  ).toBeVisible();
  const firstList = await page
    .getByRole("button", { name: "Abrir Copa de sábado", exact: true })
    .boundingBox();
  if (page.viewportSize()!.width === 390)
    expect(firstList!.y).toBeLessThan(600);
  await capture(page, "10-history-compact");
  await page.getByRole("button", { name: "Concluídos", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Abrir Desafio da praça", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Abrir Liga dos amigos", exact: true }),
  ).toHaveCount(0);
  await page
    .getByLabel("Buscar campeonato", { exact: true })
    .fill("inexistente");
  await expect(
    page.getByRole("button", { name: "Limpar filtros", exact: true }),
  ).toBeVisible();
  await capture(page, "11-filter-no-matches");
  await page
    .getByRole("button", { name: "Limpar filtros", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Abrir Liga dos amigos", exact: true }),
  ).toBeVisible();
  await info.attach("operational-card-position", {
    body: JSON.stringify({ firstHome, firstList }),
    contentType: "application/json",
  });
});

test("5.2: retomada da conta preserva source cloud e precede rascunho local", async ({
  page,
}) => {
  await seedProduct(page, [tournamentFixture("draft")]);
  const cloudId = "22222222-2222-4222-8222-222222222222";
  const service = await controlledAccount(page, {
    signedIn: true,
    cups: { [cloudId]: tournamentFixture("active", "cloud-active") },
  });
  await page.goto("/");
  const cards = page.getByRole("button", { name: /^Abrir (Liga|Copa)/ });
  await expect(cards.first()).toHaveAttribute(
    "aria-label",
    "Abrir Liga dos amigos",
  );
  await capture(page, "12-home-account-resume");
  await cards.first().click();
  await expect(page).toHaveURL(
    new RegExp(`/tournament/${cloudId}/bracket\\?source=cloud$`),
  );
  expect(service.writes).toEqual([]);
  expect(service.blocked).toEqual([]);
});

test("5.2: conta e dispositivo têm identidades claras sem juntar históricos", async ({
  page,
}) => {
  await seedProduct(page, [tournamentFixture("completed")]);
  const service = await controlledAccount(page, { signedIn: true });
  await page.goto("/");
  await expect(
    page
      .getByText("Bom te ver por aqui, Pedro da conta.", { exact: true })
      .filter({ visible: true }),
  ).toBeVisible();
  const original = await page.evaluate(() =>
    JSON.stringify(
      JSON.parse(localStorage.getItem("matchmaking-local-v1")!).state
        .tournaments,
    ),
  );
  await page
    .getByRole("button", {
      name: "Abrir perfil de Pedro da conta",
      exact: true,
    })
    .click();
  await expect(
    page.getByLabel("Apelido da conta", { exact: true }),
  ).toHaveValue("Pedro da conta");
  await expect(
    page.getByLabel("Apelido deste dispositivo", { exact: true }),
  ).toHaveValue("Pedro local");
  await expect(
    page.getByText(
      "Seus campeonatos e estatísticas continuam neste dispositivo. Eles ainda não são enviados para sua conta.",
      { exact: true },
    ),
  ).toHaveCount(0);
  await capture(page, "13-account-profile");
  const localField = page.getByLabel("Apelido deste dispositivo", {
    exact: true,
  });
  await localField.scrollIntoViewIfNeeded();
  await capture(page, "14-device-profile");
  await localField.fill("Pedrão local");
  await page
    .getByRole("button", { name: "Salvar apelido local", exact: true })
    .click();
  await expect(
    page.getByText("Apelido deste dispositivo atualizado.", { exact: true }),
  ).toBeVisible();
  expect(service.writes).toEqual([]);
  await page.getByRole("tab", { name: "Início", exact: true }).click();
  await expect(
    page
      .getByText("Bom te ver por aqui, Pedro da conta.", { exact: true })
      .filter({ visible: true }),
  ).toBeVisible();
  await page.getByRole("tab", { name: "Perfil", exact: true }).click();
  await page
    .getByRole("button", { name: "Sair da conta", exact: true })
    .click();
  await expect(
    page.getByRole("button", {
      name: "Abrir perfil de Pedrão local",
      exact: true,
    }),
  ).toBeVisible();
  const saved = await page.evaluate(
    () => JSON.parse(localStorage.getItem("matchmaking-local-v1")!).state,
  );
  expect(saved.profile).toEqual({ id: "me", nickname: "Pedrão local" });
  expect(JSON.stringify(saved.tournaments)).toBe(original);
  expect(service.writes).toEqual(["/auth/v1/logout"]);
  expect(service.blocked).toEqual([]);
});

test("5.2: busca só com espaços oferece limpar filtro sem declarar histórico vazio", async ({
  page,
}) => {
  await seedProduct(page, [tournamentFixture("draft")]);
  await page.goto("/tournaments");
  await page.getByLabel("Buscar campeonato", { exact: true }).fill("   ");
  await expect(
    page.getByText("Seu primeiro campeonato começa aqui.", { exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Limpar filtros", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Limpar filtros", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Abrir Copa de sábado", exact: true }),
  ).toBeVisible();
});
