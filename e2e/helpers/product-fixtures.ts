import type { Page } from "@playwright/test";
import type { Tournament } from "../../src/features/tournaments/domain/types";
import type { TournamentSummary } from "../../src/features/tournaments/remote/client";

export async function seedProduct(page: Page, tournaments: Tournament[]) {
  await page.addInitScript((cups) => {
    if (!localStorage.getItem("matchmaking-local-v1"))
      localStorage.setItem(
        "matchmaking-local-v1",
        JSON.stringify({
          version: 1,
          state: {
            tournaments: cups,
            profile: { id: "me", nickname: "Pedro local" },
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
  }, tournaments);
}

/** Controlled UI fixtures. Every service request is fulfilled or blocked. */
export async function controlledAccount(
  page: Page,
  options: {
    role?: "organizer" | "viewer";
    signedIn?: boolean;
    guest?: boolean;
    userId?: string;
    pageSize?: number;
    list?: "loading" | "error" | "success";
    cups?: Record<string, Tournament>;
  } = {},
) {
  const now = new Date().toISOString(),
    exp = Math.floor(Date.now() / 1000) + 3600;
  const user = {
    id: options.userId ?? "11111111-1111-4111-8111-111111111111",
    aud: "authenticated",
    role: "authenticated",
    email: "phase52@example.test",
    email_confirmed_at: now,
    created_at: now,
    updated_at: now,
    is_anonymous: options.guest ?? false,
    app_metadata: { provider: "email", providers: ["email"] },
    user_metadata: {},
  };
  const token = `${Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url")}.${Buffer.from(JSON.stringify({ sub: user.id, aud: "authenticated", role: "authenticated", exp })).toString("base64url")}.fixture-only`;
  const session = {
    access_token: token,
    token_type: "bearer",
    expires_in: 3600,
    expires_at: exp,
    refresh_token: "fixture-only",
    user,
  };
  if (options.signedIn)
    await page.addInitScript((value) => {
      const namespace = Array.from("http://127.0.0.1:54321")
        .map((c) => c.codePointAt(0)!.toString(16))
        .join("-");
      localStorage.setItem(
        `matchmaking.auth.v1.${namespace}`,
        JSON.stringify(value),
      );
    }, session);
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const state = {
    list: options.list ?? "success",
    cups: { ...options.cups },
    reads: [] as string[],
    writes: [] as string[],
    blocked: [] as string[],
    releaseList(next: "error" | "success") {
      state.list = next;
      release();
    },
  };
  const copyId = "88888888-8888-4888-8888-888888888888";
  const snapshot = (id: string) => ({
    tournamentId: id,
    revision: 1,
    syncSequence: 1,
    updatedAt: now,
    access: { role: options.role ?? "organizer" },
    tournament: state.cups[id],
  });
  await page.routeWebSocket(/.*/, (socket) => socket.close());
  await page.route("**/*", async (route) => {
    const request = route.request(),
      url = new URL(request.url()),
      path = url.pathname;
    if (
      ["8081", "8082"].includes(url.port) &&
      ["GET", "HEAD"].includes(request.method())
    )
      return route.continue();
    const headers = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "*",
      "Access-Control-Allow-Methods": "*",
    };
    const send = (json: unknown, status = 200) =>
      route.fulfill({ headers, json, status });
    if (request.method() === "OPTIONS")
      return route.fulfill({ status: 204, headers });
    if (request.method() === "GET") state.reads.push(path);
    else state.writes.push(path);
    if (path === "/auth/v1/token") return send(session);
    if (path === "/auth/v1/logout") return send({});
    if (path === "/auth/v1/user") return send(user);
    if (path === "/rest/v1/profiles")
      return send({
        user_id: user.id,
        nickname: "Pedro da conta",
        created_at: now,
        updated_at: now,
      });
    if (path === "/tournaments" && request.method() === "GET") {
      if (state.list === "loading") await gate;
      if (state.list === "error")
        return send({ error: "API_UNAVAILABLE" }, 503);
      const items: TournamentSummary[] = Object.entries(state.cups).map(
        ([tournamentId, t]) => ({
          tournamentId,
          name: t.name,
          modality: t.modality,
          capacity: t.capacity,
          status: t.status,
          revision: 1,
          participantCount: t.participants.length,
          completedMatches: t.matches.filter((m) => m.status === "completed")
            .length,
          totalMatches: t.capacity - 1,
          createdAt: t.createdAt,
          updatedAt: t.createdAt,
        }),
      );
      if (options.pageSize) {
        const start = Number(url.searchParams.get("cursor") ?? 0),
          end = start + options.pageSize;
        return send({
          items: items.slice(start, end),
          nextCursor: end < items.length ? String(end) : null,
        });
      }
      return send({ items, nextCursor: null });
    }
    if (path === "/tournament-imports" && request.method() === "POST") {
      state.cups[copyId] = request.postDataJSON().payload.snapshot;
      return send(snapshot(copyId));
    }
    const detail = /^\/tournaments\/([^/]+)$/.exec(path);
    if (detail && state.cups[detail[1]]) return send(snapshot(detail[1]));
    if (/\/tournaments\/[^/]+\/(members|invites)$/.test(path))
      return send({ items: [] });
    state.blocked.push(path);
    return route.abort();
  });
  return state;
}
