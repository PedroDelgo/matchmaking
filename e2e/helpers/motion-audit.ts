import { expect, type Page, type TestInfo } from "@playwright/test";

export async function observePresentation(page: Page, testId: string) {
  await page.addInitScript((id) => {
    const scope = window as typeof window & {
      presentationAudit: {
        phases: { phase: string; at: number }[];
        longTasks: number[];
        maxFrameGap: number;
      };
    };
    const audit = {
      phases: [] as { phase: string; at: number }[],
      longTasks: [] as number[],
      maxFrameGap: 0,
    };
    scope.presentationAudit = audit;
    let seen = false,
      last = "",
      previous = 0;
    const observer = new MutationObserver(() => {
      const element = document.querySelector(`[data-testid="${id}"]`);
      const phase =
        element?.getAttribute("aria-valuetext") ?? (seen ? "removed" : "");
      if (element) seen = true;
      if (phase && phase !== last) {
        audit.phases.push({ phase, at: performance.now() });
        last = phase;
      }
      if (last === "removed") observer.disconnect();
    });
    observer.observe(document, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["aria-valuetext"],
    });
    if (PerformanceObserver.supportedEntryTypes.includes("longtask")) {
      new PerformanceObserver((list) => {
        if (seen && last !== "removed")
          audit.longTasks.push(
            ...list.getEntries().map((entry) => entry.duration),
          );
      }).observe({ entryTypes: ["longtask"] });
    }
    const frame = (at: number) => {
      if (last === "removed") return;
      if (seen && previous)
        audit.maxFrameGap = Math.max(audit.maxFrameGap, at - previous);
      previous = at;
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }, testId);
}

export async function attachPresentationAudit(
  page: Page,
  info: TestInfo,
  minimum: number,
  maximum: number,
  startPhase?: string,
) {
  const audit = await page.evaluate(
    () =>
      (
        window as typeof window & {
          presentationAudit: {
            phases: { phase: string; at: number }[];
            longTasks: number[];
            maxFrameGap: number;
          };
        }
      ).presentationAudit,
  );
  const start = startPhase
    ? audit.phases.find((item) => item.phase === startPhase)!
    : audit.phases[0];
  expect(start).toBeTruthy();
  const duration = audit.phases.at(-1)!.at - start.at;
  expect(duration).toBeGreaterThanOrEqual(minimum);
  expect(duration).toBeLessThanOrEqual(maximum);
  await info.attach("motion-telemetry", {
    body: JSON.stringify({ ...audit, duration }),
    contentType: "application/json",
  });
}
