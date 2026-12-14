import { expect, test, type Page } from "@playwright/test";
import { tournamentFixture } from "../tests/fixtures/tournaments";
import { controlledAccount, seedProduct } from "./helpers/product-fixtures";

test.use({ reducedMotion: "no-preference" });
async function playing(page: Page) {
  await expect(page.getByTestId("brand-intro")).toHaveAttribute(
    "aria-valuetext",
    "playing",
  );
  await expect(page.locator("[inert]")).toHaveCount(1);
}
async function released(page: Page) {
  await expect(page.getByTestId("brand-intro")).toHaveCount(0, {
    timeout: 8000,
  });
  await expect(page.getByTestId("cinematic-video")).toHaveCount(0);
  await expect(page.locator("[inert]")).toHaveCount(0);
}

test("intro preservada: vídeo termina e libera a criação real", async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await playing(page);
  const video = page.getByTestId("cinematic-video");
  const result = await video.evaluate(
    (element: HTMLVideoElement) =>
      new Promise<{ time: number; duration: number }>((resolve) =>
        element.addEventListener(
          "ended",
          () =>
            resolve({ time: element.currentTime, duration: element.duration }),
          { once: true },
        ),
      ),
  );
  expect(result).toEqual({ time: 4, duration: 4 });
  await released(page);
  await expect(page.getByText("Bora competir?", { exact: true })).toBeVisible();
  await page.screenshot({
    path: `.artifacts/phase5-2/20261214/intro/${page.viewportSize()!.width}/application-after-video.png`,
  });
  await page
    .getByRole("button", { name: "Criar campeonato", exact: true })
    .first()
    .click();
  await expect(
    page.getByLabel("Nome do campeonato", { exact: true }),
  ).toBeVisible();
  expect(errors).toEqual([]);
  await info.attach("approved-video-ended", {
    body: JSON.stringify(result),
    contentType: "application/json",
  });
});

test("intro preservada: perfil da conta prepara por trás e não repete ao navegar", async ({
  page,
}) => {
  const service = await controlledAccount(page, { signedIn: true });
  const requests: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes(".mp4")) requests.push(request.url());
  });
  await page.goto("/profile");
  await playing(page);
  await expect(
    page.getByText("Pedro da conta", { exact: true }),
  ).toBeAttached();
  await released(page);
  await expect(
    page.getByLabel("Apelido da conta", { exact: true }),
  ).toHaveValue("Pedro da conta");
  await page.getByRole("tab", { name: "Início", exact: true }).click();
  await expect(
    page
      .getByText("Bom te ver por aqui, Pedro da conta.", { exact: true })
      .filter({ visible: true }),
  ).toBeVisible();
  await expect(page.getByTestId("brand-intro")).toHaveCount(0);
  expect(requests).toHaveLength(1);
  expect(service.reads.filter((path) => path === "/auth/v1/user")).toHaveLength(
    1,
  );
  expect(
    service.reads.filter((path) => path === "/rest/v1/profiles"),
  ).toHaveLength(1);
  expect(service.writes).toEqual([]);
  expect(service.blocked).toEqual([]);
});

test("intro preservada: convite conserva destino e consulta única", async ({
  page,
}) => {
  const token = "A".repeat(43),
    reads: string[] = [];
  await page.route("**/invite-preview", async (route) => {
    const headers = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "X-Invite-Token",
    };
    if (route.request().method() === "OPTIONS")
      return route.fulfill({ status: 204, headers });
    reads.push(route.request().headers()["x-invite-token"]);
    await route.fulfill({
      headers,
      json: {
        name: "Convite da Fase 5.2",
        modality: "Futebol",
        format: "single_elimination",
        role: "viewer",
        status: "draft",
        availableSlots: 4,
        expiresAt: "2027-01-01T00:00:00Z",
        availability: "available",
      },
    });
  });
  await page.goto(`/invite#token=${token}`);
  await playing(page);
  await released(page);
  await expect(page).toHaveURL(/\/invite$/);
  await expect(
    page.getByText("Convite da Fase 5.2", { exact: true }),
  ).toBeVisible();
  expect(reads).toEqual([token]);
});

test("intro preservada: reduced motion não requisita mídia", async ({
  page,
}) => {
  const requests: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes(".mp4")) requests.push(request.url());
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/auth/sign-in?returnTo=invite");
  await released(page);
  await expect(page).toHaveURL(/\/auth\/sign-in\?returnTo=invite$/);
  expect(requests).toEqual([]);
});

test("intro preservada: campeão aguarda a liberação e mantém celebração", async ({
  page,
}) => {
  const cup = tournamentFixture("completed", "phase52-champion");
  await seedProduct(page, [cup]);
  await page.goto(`/tournament/${cup.id}/champion`);
  await playing(page);
  await expect(page.getByTestId("champion-reveal")).toHaveAttribute(
    "aria-valuetext",
    "idle",
  );
  await expect(page.getByTestId("champion-confetti")).toHaveCount(0);
  await released(page);
  await expect(page.getByTestId("champion-confetti")).toHaveCount(1);
  await expect(page.getByTestId("champion-reveal")).toHaveAttribute(
    "aria-valuetext",
    "completed",
    { timeout: 7000 },
  );
  await expect(page.getByTestId("champion-confetti")).toHaveCount(0);
  await page.screenshot({
    path: `.artifacts/phase5-2/20261214/intro/${page.viewportSize()!.width}/champion-after-video.png`,
  });
});
