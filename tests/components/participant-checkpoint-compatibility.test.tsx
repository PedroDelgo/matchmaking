import React from "react";
import { fireEvent, render } from "@testing-library/react-native";
import { useLocalSearchParams } from "expo-router";
import { LobbyScreen } from "../../src/screens/LobbyScreen";
import { useTournament } from "../../src/features/tournaments/useTournament";
import {
  RemoteError,
  type RemoteTournaments,
} from "../../src/features/tournaments/remote/client";
import {
  addParticipant,
  startTournament,
} from "../../src/features/tournaments/engine/tournament";
import { confirmParticipants } from "../../src/features/tournaments/engine/participants";
import { tournamentFixture } from "../fixtures/tournaments";

jest.mock("../../src/features/tournaments/useTournament", () => ({
  useTournament: jest.fn(),
}));
jest.mock("../../src/components/InviteManager", () => ({
  InviteManager: () => null,
}));
jest.mock("../../src/hooks/useReducedMotion", () => ({
  useMotionPreference: () => ({ ready: true, reduced: true }),
  useReducedMotion: () => true,
}));

const id = "11111111-1111-4111-8111-111111111111";
let current: ReturnType<typeof useTournament>;
let mutate: jest.Mock;
beforeEach(() => {
  jest.mocked(useLocalSearchParams).mockReturnValue({ id, source: "cloud" });
  mutate = jest.fn(async (_id, _type, payload) => {
    let tournament = confirmParticipants(
      current.tournament!,
      payload.participants,
    );
    if (payload.start) tournament = startTournament(tournament, () => 0.999);
    current = { ...current, tournament, revision: current.revision! + 1 };
    return { tournament, revision: current.revision };
  });
  current = {
    preview: undefined,
    tournament: tournamentFixture("draft", id),
    cloud: true,
    id,
    revision: 10,
    client: {
      apiUrl: "http://127.0.0.1:8090",
      userId: "owner",
      mutate,
    } as unknown as RemoteTournaments,
    canManage: true,
    access: { role: "organizer" },
    busy: false,
    pending: false,
    status: "success",
    error: undefined,
    sync: undefined,
    href: (tab) => `/tournament/${id}/${tab}?source=cloud`,
    reload: jest.fn(),
    add: jest.fn(),
    remove: jest.fn(),
    score: jest.fn(),
    start: jest.fn(),
  };
  jest.mocked(useTournament).mockImplementation(() => current);
});

async function add(ui: Awaited<ReturnType<typeof render>>, name: string) {
  await fireEvent.changeText(ui.getByLabelText("Nome ou apelido"), name);
  await fireEvent.press(ui.getByRole("button", { name: "Adicionar" }));
}

test("sala edita imediatamente e confirma quatro participantes em um checkpoint", async () => {
  const ui = await render(<LobbyScreen />);
  for (const name of ["Ana", "Bia", "Caio", "Davi"]) await add(ui, name);
  expect(current.tournament!.participants).toHaveLength(0);
  expect(mutate).not.toHaveBeenCalled();
  expect(current.add).not.toHaveBeenCalled();
  expect(ui.getByText("4/4 no rascunho")).toBeTruthy();
  await fireEvent.press(
    ui.getByRole("button", { name: "Confirmar participantes" }),
  );
  expect(mutate).toHaveBeenCalledTimes(1);
  expect(mutate).toHaveBeenCalledWith(
    id,
    "confirm_participants",
    {
      participants: ["Ana", "Bia", "Caio", "Davi"].map((displayName) => ({
        displayName,
      })),
    },
    10,
  );
  expect(ui.getByText("4/4 confirmados")).toBeTruthy();
  expect(
    ui.queryByRole("button", { name: "Confirmar participantes" }),
  ).toBeNull();
});

test("sortear confirma o rascunho no mesmo comando e bloqueia dois toques", async () => {
  const ui = await render(<LobbyScreen />);
  for (const name of ["Ana", "Bia", "Caio", "Davi"]) await add(ui, name);
  mutate.mockImplementationOnce(async () => {
    await fireEvent.press(
      ui.getByRole("button", { name: "Sortear confrontos" }),
    );
    expect(mutate).toHaveBeenCalledTimes(1);
    return { tournament: tournamentFixture("active", id) };
  });
  await fireEvent.press(ui.getByRole("button", { name: "Sortear confrontos" }));
  expect(mutate).toHaveBeenCalledTimes(1);
  expect(mutate.mock.calls[0][2].start).toBe(true);
  expect(current.start).not.toHaveBeenCalled();
});

test("falha mantém rascunho; conflito exige revisão explícita sem substituir participante concorrente", async () => {
  const ui = await render(<LobbyScreen />);
  await add(ui, "Rascunho");
  mutate.mockRejectedValueOnce(new RemoteError("OFFLINE"));
  await fireEvent.press(
    ui.getByRole("button", { name: "Confirmar participantes" }),
  );
  expect(ui.getByText("Rascunho")).toBeTruthy();
  mutate.mockImplementationOnce(async () => {
    current = {
      ...current,
      tournament: addParticipant(current.tournament!, "Entrou por convite"),
      revision: 11,
    };
    throw new RemoteError("REVISION_CONFLICT", 409);
  });
  await fireEvent.press(
    ui.getByRole("button", { name: "Confirmar participantes" }),
  );
  expect(ui.getByText("Rascunho")).toBeTruthy();
  expect(
    ui.getByRole("button", { name: "Confirmar participantes" }),
  ).toBeDisabled();
  expect(mutate).toHaveBeenCalledTimes(2);
  await fireEvent.press(
    ui.getByRole("button", { name: "Descartar rascunho e revisar sala" }),
  );
  expect(ui.getByText("Entrou por convite")).toBeTruthy();
  expect(ui.queryByText("Rascunho")).toBeNull();
  expect(current.tournament!.participants.map((p) => p.displayName)).toEqual([
    "Entrou por convite",
  ]);
});

test("adicionar e remover um nome do rascunho não envia comando nem perde a lista confirmada", async () => {
  current = {
    ...current,
    tournament: addParticipant(current.tournament!, "Confirmado"),
  };
  const ui = await render(<LobbyScreen />);
  await add(ui, "Temporário");
  await fireEvent.press(
    ui.getByRole("button", { name: "Remover Temporário, jogador 2" }),
  );
  await fireEvent.press(ui.getByRole("button", { name: "Remover" }));
  expect(ui.queryByText("Temporário")).toBeNull();
  expect(ui.getByText("Confirmado")).toBeTruthy();
  expect(mutate).not.toHaveBeenCalled();
  expect(
    ui.queryByRole("button", { name: "Confirmar participantes" }),
  ).toBeNull();
});

test("substituição de participante importado não reutiliza sua identidade no rascunho", async () => {
  current = {
    ...current,
    tournament: addParticipant(current.tournament!, "Original"),
  };
  const previousId = current.tournament!.participants[0].id;
  const ui = await render(<LobbyScreen />);
  await fireEvent.press(
    ui.getByRole("button", { name: "Remover Original, jogador 1" }),
  );
  await fireEvent.press(ui.getByRole("button", { name: "Remover" }));
  await add(ui, "Substituto");
  await fireEvent.press(
    ui.getByRole("button", { name: "Confirmar participantes" }),
  );
  expect(mutate).toHaveBeenCalledWith(
    id,
    "confirm_participants",
    {
      participants: [{ displayName: "Substituto" }],
    },
    10,
  );
  expect(current.tournament!.participants[0].id).not.toBe(previousId);
});
