import React from "react";
import { fireEvent, render } from "@testing-library/react-native";
import { useLocalSearchParams } from "expo-router";
import { LobbyScreen } from "../../src/screens/LobbyScreen";
import { useTournament } from "../../src/features/tournaments/useTournament";
import { useAuth } from "../../src/features/auth/AuthProvider";
import { tournamentFixture } from "../fixtures/tournaments";
import { confirmParticipants } from "../../src/features/tournaments/engine/participants";
import { startTournament } from "../../src/features/tournaments/engine/tournament";
jest.mock("../../src/features/tournaments/useTournament", () => ({
  useTournament: jest.fn(),
}));
jest.mock("../../src/features/auth/AuthProvider", () => ({
  useAuth: jest.fn(),
}));
jest.mock("../../src/components/InviteManager", () => ({
  InviteManager: () => null,
}));
const cup = "11111111-1111-4111-8111-111111111111";
let current: ReturnType<typeof useTournament>;
let mutate: jest.Mock;
beforeEach(() => {
  jest.clearAllMocks();
  jest
    .mocked(useLocalSearchParams)
    .mockReturnValue({ id: cup, source: "cloud" });
  jest
    .mocked(useAuth)
    .mockReturnValue({ profile: { nickname: "Owner" } } as ReturnType<
      typeof useAuth
    >);
  current = {
    tournament: tournamentFixture("draft", cup),
    id: cup,
    cloud: true,
    revision: 1,
    canManage: true,
    access: { role: "organizer" },
    busy: false,
    pending: false,
    status: "success",
    href: (tab: string) => `/tournament/${cup}/${tab}`,
    add: jest.fn(),
    remove: jest.fn(),
    start: jest.fn(),
    score: jest.fn(),
    reload: jest.fn(),
  } as unknown as ReturnType<typeof useTournament>;
  mutate = jest.fn(async (_id, type, payload) => {
    let tournament = confirmParticipants(
      current.tournament!,
      payload.participants,
    );
    if (payload.start) tournament = startTournament(tournament, () => 0.999);
    current = { ...current, tournament, revision: 2 };
    return { tournamentId: cup, revision: 2, tournament };
  });
  current.client = {
    userId: "owner",
    apiUrl: "http://127.0.0.1:8090",
    mutate,
  } as unknown as NonNullable<typeof current.client>;
  jest.mocked(useTournament).mockImplementation(() => current);
});

test("cloud participant edits stay local until one explicit checkpoint", async () => {
  const ui = await render(<LobbyScreen />);
  for (const name of ["Ana", "Bia", "Caio", "Davi"]) {
    await fireEvent.changeText(ui.getByLabelText("Nome ou apelido"), name);
    await fireEvent.press(ui.getByRole("button", { name: "Adicionar" }));
  }
  expect(mutate).not.toHaveBeenCalled();
  expect(current.add).not.toHaveBeenCalled();
  expect(current.tournament?.participants).toHaveLength(0);
  await fireEvent.press(
    ui.getByRole("button", { name: "Editar Bia, jogador 2" }),
  );
  await fireEvent.changeText(
    ui.getByLabelText("Nome ou apelido"),
    "Bia atualizada",
  );
  await fireEvent.press(ui.getByRole("button", { name: "Salvar apelido" }));
  await fireEvent.press(
    ui.getByRole("button", { name: "Confirmar participantes" }),
  );
  expect(mutate).toHaveBeenCalledTimes(1);
  expect(mutate).toHaveBeenCalledWith(
    cup,
    "confirm_participants",
    {
      participants: ["Ana", "Bia atualizada", "Caio", "Davi"].map(
        (displayName) => ({ displayName }),
      ),
    },
    1,
  );
  expect(
    ui.queryByRole("button", { name: "Confirmar participantes" }),
  ).toBeNull();
});

test("dirty full lobby starts with one atomic checkpoint and draw command", async () => {
  const ui = await render(<LobbyScreen />);
  for (const name of ["Ana", "Bia", "Caio", "Davi"]) {
    await fireEvent.changeText(ui.getByLabelText("Nome ou apelido"), name);
    await fireEvent.press(ui.getByRole("button", { name: "Adicionar" }));
  }
  await fireEvent.press(ui.getByRole("button", { name: "Sortear confrontos" }));
  expect(mutate).toHaveBeenCalledTimes(1);
  expect(mutate.mock.calls[0][2].start).toBe(true);
  expect(current.start).not.toHaveBeenCalled();
  expect(current.tournament?.matches).toHaveLength(3);
});

test("concurrent room revision preserves draft and requires explicit review", async () => {
  const ui = await render(<LobbyScreen />);
  await fireEvent.changeText(ui.getByLabelText("Nome ou apelido"), "Ana");
  await fireEvent.press(ui.getByRole("button", { name: "Adicionar" }));
  current = {
    ...current,
    revision: 2,
    tournament: confirmParticipants(current.tournament!, [
      { displayName: "Bia remota" },
    ]),
  };
  await ui.rerender(<LobbyScreen />);
  expect(
    ui.getByRole("button", { name: "Confirmar participantes" }),
  ).toBeDisabled();
  expect(ui.getByText("Ana")).toBeTruthy();
  expect(mutate).not.toHaveBeenCalled();
  await fireEvent.press(
    ui.getByRole("button", { name: "Descartar rascunho e revisar sala" }),
  );
  expect(ui.getByText("Bia remota")).toBeTruthy();
  expect(ui.queryByText("Ana")).toBeNull();
});
test("same nickname never binds a new draft player to an existing participant identity", async () => {
  current = {
    ...current,
    tournament: confirmParticipants(current.tournament!, [
      { displayName: "Ana" },
    ]),
  };
  const oldId = current.tournament!.participants[0].id;
  const ui = await render(<LobbyScreen />);
  await fireEvent.press(
    ui.getByRole("button", { name: "Remover Ana, jogador 1" }),
  );
  await fireEvent.press(ui.getByRole("button", { name: "Remover" }));
  await fireEvent.changeText(ui.getByLabelText("Nome ou apelido"), "Ana");
  await fireEvent.press(ui.getByRole("button", { name: "Adicionar" }));
  await fireEvent.press(
    ui.getByRole("button", { name: "Confirmar participantes" }),
  );
  expect(mutate).toHaveBeenCalledWith(
    cup,
    "confirm_participants",
    { participants: [{ displayName: "Ana" }] },
    1,
  );
  expect(current.tournament!.participants[0].id).not.toBe(oldId);
});
