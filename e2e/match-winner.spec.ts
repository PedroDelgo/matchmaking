import { expect, test } from "@playwright/test";
import { tournamentFixture } from "../tests/fixtures/tournaments";
import {
  attachPresentationAudit,
  observePresentation,
} from "./helpers/motion-audit";

test.use({ video: { mode: "on", size: { width: 390, height: 844 } } });

for (const reduced of [false, true]) {
  test(`vencedor confirmado: progressão, correção e revisita; reduced=${reduced}`, async ({
    page,
  }, info) => {
    await page.emulateMedia({
      reducedMotion: reduced ? "reduce" : "no-preference",
    });
    await observePresentation(page, "match-winner-feedback");
    const t = tournamentFixture("active", "winner-motion");
    const match = t.matches[0];
    const name1 = t.participants.find(
      (p) => p.id === match.participant1Id,
    )!.displayName;
    const name2 = t.participants.find(
      (p) => p.id === match.participant2Id,
    )!.displayName;
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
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
                capacity: 8,
                step: 0,
              },
            },
          }),
        );
    }, t);
    await page.goto(`/match/${match.id}?tournamentId=${t.id}`);
    await page.getByLabel(`Placar de ${name1}`, { exact: true }).fill("3");
    await page.getByLabel(`Placar de ${name2}`, { exact: true }).fill("1");
    await page
      .getByRole("button", { name: "Confirmar resultado", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Salvar resultado", exact: true })
      .click();
    const feedback = page.getByTestId("match-winner-feedback");
    await feedback.scrollIntoViewIfNeeded();
    await expect(
      feedback.getByText(`${name1} venceu.`, { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", {
        name: "Continuar no chaveamento",
        exact: true,
      }),
    ).toBeEnabled();
    await expect(feedback).toHaveAttribute("aria-valuetext", "completed");
    if (!reduced) await attachPresentationAudit(page, info, 900, 2000);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    ).toBe(true);
    await page.screenshot({
      path: `.artifacts/phase4-motion/screenshots/winner/${page.viewportSize()!.width}/${reduced ? "reduced" : "confirmed"}.png`,
    });
    await expect(
      feedback.getByText("Avança para: Final.", { exact: true }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Corrigir resultado", exact: true })
      .click();
    await expect(feedback).toHaveCount(0);
    await page.getByLabel(`Placar de ${name1}`, { exact: true }).fill("1");
    await page.getByLabel(`Placar de ${name2}`, { exact: true }).fill("3");
    await page
      .getByRole("button", { name: "Confirmar resultado", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Salvar resultado", exact: true })
      .click();
    await expect(
      feedback.getByText(`${name2} venceu.`, { exact: true }),
    ).toBeVisible();
    await expect(feedback).toHaveAttribute("aria-valuetext", "completed");
    await page.reload();
    await expect(feedback).toHaveAttribute("aria-valuetext", "idle");
    await page.waitForTimeout(1100);
    await expect(feedback).toHaveAttribute("aria-valuetext", "idle");
    await expect(
      feedback.getByText(`${name2} venceu.`, { exact: true }),
    ).toBeVisible();
    const saved = await page.evaluate(
      () =>
        JSON.parse(localStorage.getItem("matchmaking-local-v1")!).state
          .tournaments[0],
    );
    expect(saved.drawOrder).toEqual(t.drawOrder);
    expect(saved.participants).toEqual(t.participants);
    expect(saved.matches[0]).toMatchObject({
      score1: 1,
      score2: 3,
      winnerId: match.participant2Id,
    });
    expect(errors).toEqual([]);
  });
}
