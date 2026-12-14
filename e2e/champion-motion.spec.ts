import { expect, test, type Page } from "@playwright/test";
import { tournamentFixture } from "../tests/fixtures/tournaments";
import type { Tournament } from "../src/features/tournaments/domain/types";
import { recordResult } from "../src/features/tournaments/engine/tournament";
import {
  observePresentation,
  attachPresentationAudit,
} from "./helpers/motion-audit";

test.use({
  reducedMotion: "no-preference",
  video: { mode: "on", size: { width: 390, height: 844 } },
});
async function seed(page: Page, tournament: Tournament) {
  await page.addInitScript((cup) => {
    if (!localStorage.getItem("matchmaking-local-v1"))
      localStorage.setItem(
        "matchmaking-local-v1",
        JSON.stringify({
          version: 1,
          state: {
            tournaments: [cup],
            profile: { id: "me", nickname: "Pedro" },
            draft: {
              name: "",
              modality: "Futebol",
              customModality: "",
              capacity: 4,
              step: 0,
            },
          },
        }),
      );
  }, tournament);
}
async function capture(page: Page, name: string) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBe(true);
  await page.screenshot({
    path: `.artifacts/cinematic-intro/regression/champion/${page.viewportSize()!.width}/${name}.png`,
  });
}

test("campeão: intro libera a celebração, estatísticas reais e revisita estática", async ({
  page,
}, info) => {
  const tournament = tournamentFixture("completed", "cinematic-champion");
  await seed(page, tournament);
  await observePresentation(page, "champion-reveal");
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(`/tournament/${tournament.id}/champion`, {
    waitUntil: "domcontentloaded",
  });
  await page.waitForFunction(
    () =>
      document
        .querySelector('[data-testid="brand-intro"]')
        ?.getAttribute("aria-valuetext") === "playing",
    undefined,
    { polling: "raf" },
  );
  const reveal = page.getByTestId("champion-reveal");
  await expect(reveal).toHaveAttribute("aria-valuetext", "idle");
  await expect(page.getByTestId("champion-confetti")).toHaveCount(0);
  await expect(page.getByTestId("brand-intro")).toHaveCount(0);
  await expect(page.getByTestId("champion-confetti")).toHaveCount(1);
  await expect(reveal.getByText("Campeão!", { exact: true })).toHaveCSS(
    "color",
    "rgb(255, 255, 255)",
  );
  await expect(
    page.getByRole("button", { name: "Pular celebração", exact: true }),
  ).toHaveCount(0);
  await expect(page.getByTestId("champion-trophy")).toHaveCSS("opacity", "1");
  await capture(page, "reveal");
  await expect(reveal).toHaveAttribute("aria-valuetext", "statistics");
  await page.getByTestId("champion-statistics").scrollIntoViewIfNeeded();
  await expect(reveal.getByText("Vitórias", { exact: true })).toBeVisible();
  await expect(
    reveal.getByText("Aproveitamento", { exact: true }).locator(".."),
  ).toHaveCSS("opacity", "1");
  await expect(page.getByTestId("champion-particle-0")).toHaveCSS("opacity", "0");
  expect(
    await reveal.getByText("Aproveitamento", { exact: true }).evaluate((label) => {
      const lineHeight = Number.parseFloat(getComputedStyle(label).lineHeight);
      return label.getBoundingClientRect().height <= lineHeight + 1;
    }),
  ).toBe(true);
  if (page.viewportSize()!.width < 360) {
    const metric = await reveal.getByText("Vitórias", { exact: true }).boundingBox();
    const statistics = await page.getByTestId("champion-statistics").boundingBox();
    expect(
      Math.abs(metric!.x + metric!.width / 2 - statistics!.x - statistics!.width / 2),
    ).toBeLessThan(1);
  }
  await capture(page, "statistics");
  await expect(reveal).toHaveAttribute("aria-valuetext", "completed");
  await expect(page.getByTestId("champion-confetti")).toHaveCount(0);
  await attachPresentationAudit(page, info, 4700, 6500, "preparing");
  const path = page.getByTestId("champion-path");
  await path.scrollIntoViewIfNeeded();
  const wins = tournament.matches.filter(
    (match) => match.winnerId === tournament.championId,
  );
  await expect(
    path.getByText(`CAMINHO ATÉ O TÍTULO · ${wins.length} CONFRONTOS`, {
      exact: true,
    }),
  ).toBeVisible();
  for (const match of wins) {
    const other =
      match.participant1Id === tournament.championId
        ? match.participant2Id
        : match.participant1Id;
    await expect(
      path.getByText(
        `vs. ${tournament.participants.find((p) => p.id === other)!.displayName}`,
        { exact: true },
      ),
    ).toBeVisible();
  }
  await capture(page, "path");
  await page.reload();
  await expect(reveal).toHaveAttribute("aria-valuetext", "completed");
  await expect(page.getByTestId("champion-confetti")).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.waitForTimeout(250);
  await expect(page.getByTestId("champion-confetti")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("final confirmada permite sair da celebração sem redirecionamento tardio", async ({
  page,
}) => {
  let tournament = tournamentFixture("active", "champion-focus");
  for (const match of tournament.matches.filter((m) => m.nextMatchId !== null))
    tournament = recordResult(tournament, match.id, 3, 1);
  const final = tournament.matches.find((m) => m.nextMatchId === null)!;
  await seed(page, tournament);
  await page.goto(`/match/${final.id}?tournamentId=${tournament.id}`);
  const first = tournament.participants.find(
    (p) => p.id === final.participant1Id,
  )!;
  await page
    .getByLabel(`Placar de ${first.displayName}`, { exact: true })
    .fill("4");
  await page
    .getByRole("button", { name: "Confirmar resultado", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Salvar resultado", exact: true })
    .click();
  await expect(page).toHaveURL(
    new RegExp(`/tournament/${tournament.id}/champion$`),
  );
  await expect(page.getByTestId("champion-confetti")).toHaveCount(1);
  await page
    .getByRole("button", { name: "Ver todos os resultados", exact: true })
    .click();
  await expect(page).toHaveURL(
    new RegExp(`/tournament/${tournament.id}/bracket$`),
  );
  await page.waitForTimeout(5100);
  await expect(page).toHaveURL(
    new RegExp(`/tournament/${tournament.id}/bracket$`),
  );
  await expect(page.getByTestId("champion-confetti")).toHaveCount(0);
  const saved = await page.evaluate(
    () =>
      JSON.parse(localStorage.getItem("matchmaking-local-v1")!).state
        .tournaments[0],
  );
  expect(saved.status).toBe("completed");
  expect(saved.championId).toBe(final.participant1Id);
});
