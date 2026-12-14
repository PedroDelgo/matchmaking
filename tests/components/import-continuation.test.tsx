import React from "react";
import { fireEvent, render } from "@testing-library/react-native";
import { router } from "expo-router";
import { ImportTournament } from "../../src/components/ImportTournament";
import { authContinuation } from "../../src/components/authContinuation";
import { useRemoteTournaments } from "../../src/features/tournaments/remote/RemoteProvider";
import { tournamentFixture } from "../fixtures/tournaments";

jest.mock("../../src/features/tournaments/remote/RemoteProvider", () => ({
  useRemoteTournaments: jest.fn(),
}));
const remote = jest.mocked(useRemoteTournaments);
beforeEach(() => {
  jest.clearAllMocks();
  remote.mockReturnValue({ client: null } as ReturnType<
    typeof useRemoteTournaments
  >);
});

test("signed-out import preserves the exact local tournament and requires another review", async () => {
  const tournament = tournamentFixture("draft", "local-cup");
  const before = JSON.stringify(tournament);
  const ui = await render(<ImportTournament tournament={tournament} />);
  await fireEvent.press(
    ui.getByRole("button", { name: "Salvar na minha conta" }),
  );
  await fireEvent.press(
    ui.getByRole("button", { name: "Entrar na minha conta" }),
  );
  expect(router.push).toHaveBeenCalledWith(
    "/auth/sign-in?returnTo=import&localTournamentId=local-cup",
  );
  expect(JSON.stringify(tournament)).toBe(before);
});

test("authenticated arrival never imports until review and explicit confirmation", async () => {
  const tournament = tournamentFixture("active", "local-cup");
  const importCopy = jest
    .fn()
    .mockResolvedValue({ tournamentId: "cloud-copy" });
  remote.mockReturnValue({
    client: { import: importCopy },
  } as unknown as ReturnType<typeof useRemoteTournaments>);
  const ui = await render(<ImportTournament tournament={tournament} />);
  expect(importCopy).not.toHaveBeenCalled();
  await fireEvent.press(
    ui.getByRole("button", { name: "Salvar na minha conta" }),
  );
  expect(importCopy).not.toHaveBeenCalled();
  await fireEvent.press(ui.getByRole("button", { name: "Confirmar cópia" }));
  expect(importCopy).toHaveBeenCalledTimes(1);
  expect(importCopy).toHaveBeenCalledWith(tournament, false);
  await fireEvent.press(
    ui.getByRole("button", { name: "Abrir cópia na nuvem" }),
  );
  expect(router.push).toHaveBeenLastCalledWith(
    "/tournament/cloud-copy?source=cloud",
  );
});

test("Auth continuation accepts only known intents and existing local identities", () => {
  expect(
    authContinuation("import", "local-cup", ["local-cup"]).destination,
  ).toBe("/tournament/local-cup/lobby?showImport=1");
  expect(
    authContinuation("import", "deleted-cup", ["local-cup"]).destination,
  ).toBe("/profile");
  expect(
    authContinuation("https://outside.example", "local-cup", ["local-cup"])
      .destination,
  ).toBe("/profile");
  expect(
    authContinuation(["import"], ["local-cup"], ["local-cup"]).destination,
  ).toBe("/profile");
  expect(authContinuation("invite", undefined, []).destination).toBe("/invite");
  expect(authContinuation("create", undefined, []).destination).toBe(
    "/tournament/create",
  );
});
