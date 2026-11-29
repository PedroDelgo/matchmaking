import React from "react";
import { Platform } from "react-native";
import { useURL } from "expo-linking";
import { act, fireEvent, render, waitFor } from "@testing-library/react-native";
import { InviteScreen } from "../../src/screens/InviteScreen";
import { useAuth } from "../../src/features/auth/AuthProvider";
import { signedOutAuthState } from "../../src/features/auth/AuthController";
import { useRemoteTournaments } from "../../src/features/tournaments/remote/RemoteProvider";
import { previewInvitation } from "../../src/features/invites/client";
import {
  forgetInvitation,
  pendingInvitation,
} from "../../src/features/invites/credential";

jest.mock("expo-linking", () => ({ useURL: jest.fn() }));
jest.mock("../../src/features/auth/AuthProvider", () => ({
  useAuth: jest.fn(),
}));
jest.mock("../../src/features/tournaments/remote/RemoteProvider", () => ({
  useRemoteTournaments: jest.fn(),
}));
jest.mock("../../src/features/invites/client", () => ({
  ...jest.requireActual("../../src/features/invites/client"),
  previewInvitation: jest.fn(),
}));

const first = "a".repeat(43),
  second = "b".repeat(43);
const userId = "11111111-1111-4111-8111-111111111111";
const preview = {
  name: "Copa A",
  modality: "Futebol",
  format: "single_elimination" as const,
  role: "participant" as const,
  status: "draft" as const,
  availableSlots: 4,
  expiresAt: "2026-11-30T12:00:00.000Z",
  availability: "available" as const,
};
const client = {
  userId,
  hasPendingAcceptance: jest.fn(),
  acceptInvitation: jest.fn(),
};
const url = (token: string) => `matchmaking://invite#token=${token}`;
const deferred = <T,>() => {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
};

beforeEach(() => {
  jest.clearAllMocks();
  jest.replaceProperty(Platform, "OS", "android");
  forgetInvitation();
  jest.mocked(useURL).mockReturnValue(url(first));
  client.hasPendingAcceptance.mockResolvedValue(false);
  jest.mocked(useAuth).mockReturnValue({
    ...signedOutAuthState,
    status: "authenticated",
    session: { user: { id: userId }, access_token: "session-fixture" },
  } as ReturnType<typeof useAuth>);
  jest
    .mocked(useRemoteTournaments)
    .mockReturnValue({ client } as unknown as ReturnType<
      typeof useRemoteTournaments
    >);
  jest.mocked(previewInvitation).mockImplementation(async (credential) => ({
    ...preview,
    name: credential.value === first ? "Copa A" : "Copa B",
  }));
});
afterEach(() => {
  forgetInvitation();
  jest.restoreAllMocks();
});

test("link nativo quente inválido retira a prévia, apelido e continuação anteriores", async () => {
  const ui = await render(<InviteScreen />);
  await waitFor(() => expect(ui.getByText("Copa A")).toBeTruthy());
  await fireEvent.changeText(
    ui.getByLabelText("Seu apelido na competição"),
    "Nome anterior",
  );
  jest.mocked(useURL).mockReturnValue(url("invalido"));
  await ui.rerender(<InviteScreen />);
  await waitFor(() =>
    expect(ui.getByText(/Este convite é inválido/)).toBeTruthy(),
  );
  expect(ui.queryByText("Copa A")).toBeNull();
  expect(ui.queryByRole("button", { name: "Entrar na competição" })).toBeNull();
  expect(pendingInvitation()).toBeNull();
  expect(client.acceptInvitation).not.toHaveBeenCalled();
});

test("novo fragmento nativo A/B limpa o apelido e só mostra a nova prévia confirmada", async () => {
  const ui = await render(<InviteScreen />);
  await waitFor(() => expect(ui.getByText("Copa A")).toBeTruthy());
  await fireEvent.changeText(
    ui.getByLabelText("Seu apelido na competição"),
    "Nome anterior",
  );
  const next = deferred<typeof preview>();
  jest.mocked(previewInvitation).mockReturnValueOnce(next.promise);
  jest.mocked(useURL).mockReturnValue(url(second));
  await ui.rerender(<InviteScreen />);
  expect(ui.queryByText("Copa A")).toBeNull();
  await act(() => next.resolve({ ...preview, name: "Copa B" }));
  await waitFor(() => expect(ui.getByText("Copa B")).toBeTruthy());
  expect(ui.getByLabelText("Seu apelido na competição").props.value).toBe("");
  expect(pendingInvitation()?.value === second).toBe(true);
  expect(client.acceptInvitation).not.toHaveBeenCalled();
});

test("prévia tardia do convite anterior não reaparece após link nativo inválido", async () => {
  const old = deferred<typeof preview>();
  jest.mocked(previewInvitation).mockReturnValueOnce(old.promise);
  const ui = await render(<InviteScreen />);
  await waitFor(() => expect(previewInvitation).toHaveBeenCalledTimes(1));
  jest.mocked(useURL).mockReturnValue(url("invalido"));
  await ui.rerender(<InviteScreen />);
  await act(() => old.resolve(preview));
  expect(ui.queryByText("Copa A")).toBeNull();
  expect(ui.queryByRole("button", { name: "Entrar na competição" })).toBeNull();
  expect(pendingInvitation()).toBeNull();
});

test("aceitação já enviada de A não substitui B quando sua resposta chega depois do novo link", async () => {
  const old = deferred<unknown>();
  client.acceptInvitation.mockReturnValueOnce(old.promise);
  const ui = await render(<InviteScreen />);
  await waitFor(() => expect(ui.getByText("Copa A")).toBeTruthy());
  await fireEvent.changeText(
    ui.getByLabelText("Seu apelido na competição"),
    "Jogador A",
  );
  await fireEvent.press(
    ui.getByRole("button", { name: "Entrar na competição" }),
  );
  jest.mocked(useURL).mockReturnValue(url(second));
  await ui.rerender(<InviteScreen />);
  await waitFor(() => expect(ui.getByText("Copa B")).toBeTruthy());
  await act(() =>
    old.resolve({
      tournamentId: "22222222-2222-4222-8222-222222222222",
      role: "participant",
      revision: 2,
      alreadyMember: false,
    }),
  );
  expect(
    ui.queryByText("Entrada confirmada. Você está na competição!"),
  ).toBeNull();
  expect(ui.getByText("Copa B")).toBeTruthy();
  expect(pendingInvitation()?.value === second).toBe(true);
  expect(
    ui.getByRole("button", { name: "Entrar na competição" }),
  ).toBeEnabled();
  expect(client.acceptInvitation).toHaveBeenCalledTimes(1);
});

test("retorno nativo de Auth conserva a continuação e não consulta novamente o convite", async () => {
  const ui = await render(<InviteScreen />);
  await waitFor(() => expect(ui.getByText("Copa A")).toBeTruthy());
  const before = jest.mocked(previewInvitation).mock.calls.length;
  jest
    .mocked(useURL)
    .mockReturnValue("matchmaking://auth/callback?code=callback-ficticio");
  await ui.rerender(<InviteScreen />);
  expect(ui.getByText("Copa A")).toBeTruthy();
  expect(pendingInvitation()?.value === first).toBe(true);
  expect(previewInvitation).toHaveBeenCalledTimes(before);
  expect(client.acceptInvitation).not.toHaveBeenCalled();
});

test("remontagem de efeitos não perde o link inicial nem duplica sua prévia", async () => {
  const ui = await render(
    <React.StrictMode>
      <InviteScreen />
    </React.StrictMode>,
  );
  await waitFor(() => expect(ui.getByText("Copa A")).toBeTruthy());
  expect(previewInvitation).toHaveBeenCalledTimes(1);
  expect(client.acceptInvitation).not.toHaveBeenCalled();
});

test("novo fragmento web protege B da resposta de aceitação já enviada de A", async () => {
  jest.replaceProperty(Platform, "OS", "web");
  const previousWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  const listeners = new Map<string, () => void>();
  let currentUrl = new URL(`https://example.test/invite#token=${first}`);
  const browser = {
    get location() {
      return currentUrl;
    },
    history: {
      state: null,
      replaceState: jest.fn((_state: unknown, _title: string, path: string) => {
        currentUrl = new URL(path, currentUrl);
      }),
    },
    addEventListener: (event: string, listener: () => void) => {
      listeners.set(event, listener);
    },
    removeEventListener: (event: string, listener: () => void) => {
      if (listeners.get(event) === listener) listeners.delete(event);
    },
  };
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: browser,
  });
  const old = deferred<unknown>();
  client.acceptInvitation.mockReturnValueOnce(old.promise);
  let ui: Awaited<ReturnType<typeof render>> | undefined;
  try {
    ui = await render(<InviteScreen />);
    const screen = ui;
    await waitFor(() => expect(screen.getByText("Copa A")).toBeTruthy());
    await fireEvent.changeText(
      screen.getByLabelText("Seu apelido na competição"),
      "Jogador A",
    );
    await fireEvent.press(
      screen.getByRole("button", { name: "Entrar na competição" }),
    );
    currentUrl = new URL(`https://example.test/invite#token=${second}`);
    await act(() => listeners.get("hashchange")!());
    await waitFor(() => expect(screen.getByText("Copa B")).toBeTruthy());
    expect(screen.getByLabelText("Seu apelido na competição").props.value).toBe(
      "",
    );
    expect(currentUrl.hash).toBe("");
    await act(() =>
      old.resolve({
        tournamentId: "22222222-2222-4222-8222-222222222222",
        role: "participant",
        revision: 2,
        alreadyMember: false,
      }),
    );
    expect(
      screen.queryByText("Entrada confirmada. Você está na competição!"),
    ).toBeNull();
    expect(screen.getByText("Copa B")).toBeTruthy();
    expect(pendingInvitation()?.value === second).toBe(true);
    expect(
      screen.getByRole("button", { name: "Entrar na competição" }),
    ).toBeEnabled();
    expect(client.acceptInvitation).toHaveBeenCalledTimes(1);
  } finally {
    await ui?.unmount();
    if (previousWindow)
      Object.defineProperty(globalThis, "window", previousWindow);
    else Reflect.deleteProperty(globalThis, "window");
  }
  expect(listeners.size).toBe(0);
});
