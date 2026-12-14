import React from "react";
import { fireEvent, render } from "@testing-library/react-native";
import { HomeScreen } from "../../src/screens/HomeScreen";
import { TournamentsScreen } from "../../src/screens/TournamentsScreen";
import { useRemoteTournaments } from "../../src/features/tournaments/remote/RemoteProvider";
import { useAuth } from "../../src/features/auth/AuthProvider";
import { useAppStore, emptyDraft } from "../../src/store/useAppStore";
import { tournamentFixture } from "../fixtures/tournaments";
import { router } from "expo-router";

jest.mock("../../src/features/tournaments/remote/RemoteProvider", () => ({
  useRemoteTournaments: jest.fn(),
}));
jest.mock("../../src/features/auth/AuthProvider", () => ({
  useAuth: jest.fn(),
}));
type Remote = ReturnType<typeof useRemoteTournaments>;
let remote: Remote;
beforeEach(() => {
  jest.clearAllMocks();
  useAppStore.setState({
    tournaments: [],
    profile: { id: "me", nickname: "Pedro" },
    draft: { ...emptyDraft },
    hydrated: true,
  });
  remote = {
    client: { list: jest.fn().mockResolvedValue(undefined) },
    items: [],
    nextCursor: null,
    status: "success",
    details: {},
    busy: false,
    pending: {},
    syncById: {},
  } as unknown as Remote;
  jest.mocked(useRemoteTournaments).mockImplementation(() => remote);
  jest
    .mocked(useAuth)
    .mockReturnValue({ status: "authenticated", session: null } as ReturnType<
      typeof useAuth
    >);
});

for (const Screen of [HomeScreen, TournamentsScreen]) {
  test.each(["loading", "error", "offline", "unauthorized"] as const)(
    `${Screen.name}: %s is never a confirmed empty list`,
    async (status) => {
      remote = {
        ...remote,
        status,
        error: status === "loading" ? undefined : "A nuvem está indisponível.",
      };
      const ui = await render(<Screen />);
      expect(ui.queryByText("Seu primeiro campeonato começa aqui.")).toBeNull();
      if (status === "loading")
        expect(ui.getByText("Buscando campeonatos na nuvem…")).toBeTruthy();
      else expect(ui.getByText("A nuvem está indisponível.")).toBeTruthy();
    },
  );
}

test("failed refresh keeps existing cards and local selection hides unrelated service errors", async () => {
  useAppStore.setState({ tournaments: [tournamentFixture("active")] });
  remote = { ...remote, status: "error", error: "A nuvem está indisponível." };
  const ui = await render(<TournamentsScreen />);
  expect(
    ui.getByRole("button", { name: "Abrir Liga dos amigos" }),
  ).toBeTruthy();
  await fireEvent.press(ui.getByRole("button", { name: "Tentar novamente" }));
  expect(remote.client!.list).toHaveBeenCalledTimes(2);
  await fireEvent.press(ui.getByRole("button", { name: "Neste dispositivo" }));
  expect(ui.queryByText("A nuvem está indisponível.")).toBeNull();
  expect(
    ui.getByRole("button", { name: "Abrir Liga dos amigos" }),
  ).toBeTruthy();
});

test("success confirms empty; a search with no matches offers a filter reset", async () => {
  const ui = await render(<TournamentsScreen />);
  expect(ui.getByText("Seu primeiro campeonato começa aqui.")).toBeTruthy();
  await fireEvent.changeText(
    ui.getByLabelText("Buscar campeonato"),
    "inexistente",
  );
  expect(ui.getByText("Nenhum campeonato por aqui.")).toBeTruthy();
  await fireEvent.press(ui.getByRole("button", { name: "Limpar filtros" }));
  expect(ui.getByLabelText("Buscar campeonato").props.value).toBe("");
  expect(ui.getByText("Seu primeiro campeonato começa aqui.")).toBeTruthy();
});

test("Home prioritizes an active cloud cup before local drafts without changing stored order", async () => {
  const local = [tournamentFixture("draft"), tournamentFixture("completed")];
  useAppStore.setState({ tournaments: local });
  remote = {
    ...remote,
    items: [
      {
        tournamentId: "cloud-active",
        name: "Copa da conta",
        modality: "Futebol",
        capacity: 4,
        status: "active",
        revision: 1,
        participantCount: 4,
        completedMatches: 0,
        totalMatches: 3,
        createdAt: "2026-01-01T00:00:00Z",
        updatedAt: "2026-01-02T00:00:00Z",
      },
    ],
  };
  const ui = await render(<HomeScreen />);
  expect(ui.queryByText("Bora competir?")).toBeNull();
  const cards = ui.getAllByRole("button", { name: /^Abrir / });
  expect(cards[0].props.accessibilityLabel).toBe("Abrir Copa da conta");
  await fireEvent.press(cards[0]);
  expect(router.push).toHaveBeenLastCalledWith(
    "/tournament/cloud-active?source=cloud",
  );
  expect(useAppStore.getState().tournaments).toBe(local);
  expect(local.map((cup) => cup.status)).toEqual(["draft", "completed"]);
});

test("a whitespace search never declares that an existing tournament history is empty", async () => {
  const tournaments = [tournamentFixture("draft")];
  useAppStore.setState({ tournaments });
  const ui = await render(<TournamentsScreen />);
  await fireEvent.changeText(ui.getByLabelText("Buscar campeonato"), "   ");
  expect(ui.queryByText("Seu primeiro campeonato começa aqui.")).toBeNull();
  expect(ui.getByRole("button", { name: "Limpar filtros" })).toBeTruthy();
  await fireEvent.press(ui.getByRole("button", { name: "Limpar filtros" }));
  expect(ui.getByRole("button", { name: "Abrir Copa de sábado" })).toBeTruthy();
  expect(useAppStore.getState().tournaments).toBe(tournaments);
});
