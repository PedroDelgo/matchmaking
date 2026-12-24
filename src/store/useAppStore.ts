import { begin, project, validCup } from "./localCup";
import { decide } from "../features/tournaments/engine/league";
import { validateTournament } from "../features/tournaments/domain/validation";
import { confirmParticipants } from "../features/tournaments/engine/participants";
import { create } from "zustand";
import {
  createJSONStorage,
  persist,
  type StateStorage,
} from "zustand/middleware";
import { localStorageAdapter } from "./storage";
import type { Tournament } from "../features/tournaments/domain/types";
import {
  createTournament,
  addParticipant,
  removeParticipant,
  startTournament,
  recordResult,
} from "../features/tournaments/engine/tournament";

export type Draft = {
  format?: "league" | "cup";
  name: string;
  modality: string;
  customModality: string;
  capacity: 4 | 8 | 16;
  step: number;
};
export const emptyDraft: Draft = {
  name: "",
  modality: "Futebol",
  customModality: "",
  capacity: 8,
  step: 0,
};
type Profile = { id: string; nickname: string };
type Persisted = { tournaments: Tournament[]; profile: Profile; draft: Draft };
type AppState = Persisted & {
  hydrated: boolean;
  storageError: string | null;
  setHydrated: () => void;
  setStorageError: (error: string | null) => void;
  updateDraft: (patch: Partial<Draft>) => void;
  resetDraft: () => void;
  updateProfile: (nickname: string) => void;
  create: () => string;
  add: (id: string, name: string, profileId?: string) => void;
  rename: (id: string, participantId: string, name: string) => void;
  remove: (id: string, participantId: string) => void;
  fillExamples: (id: string) => void;
  saveCup: (t: Tournament, c: NonNullable<Tournament["cup"]>) => void;
  start: (id: string) => void;
  score: (
    id: string,
    matchId: string,
    a: number,
    b: number,
    tie?: string,
  ) => void;
  decideChampion: (id: string, pid: string) => void;
  deleteTournament: (id: string) => void;
};

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null;
export function validatePersisted(v: unknown): v is Persisted {
  if (
    !isObject(v) ||
    !Array.isArray(v.tournaments) ||
    !isObject(v.profile) ||
    typeof v.profile.id !== "string" ||
    typeof v.profile.nickname !== "string" ||
    !isObject(v.draft)
  )
    return false;
  const d = v.draft;
  if (
    (d.format === "cup"
      ? d.capacity === 4
      : d.format !== undefined &&
        (d.format !== "league" || d.capacity === 16)) ||
    typeof d.name !== "string" ||
    typeof d.modality !== "string" ||
    typeof d.customModality !== "string" ||
    ![4, 8, 16].includes(d.capacity as number) ||
    !Number.isInteger(d.step) ||
    Number(d.step) < 0 ||
    Number(d.step) > 2
  )
    return false;
  const tournamentIds = new Set<string>();
  return v.tournaments.every((t) => {
    if (
      !(t?.cup !== undefined ? validCup(t) : validateTournament(t)) ||
      tournamentIds.has(t.id)
    )
      return false;
    tournamentIds.add(t.id);
    return true;
  });
}

const storageVersion = 3;
export function compatible(version: unknown, state: unknown) {
  if (!validatePersisted(state)) return false;
  if (
    version !== 3 &&
    (state.draft.format === "cup" ||
      state.tournaments.some((t) => t.cup !== undefined))
  )
    return false;
  if (version === 1)
    return (
      state.draft.format === undefined &&
      state.tournaments.every((t) => t.format === undefined)
    );
  return (
    (version === 2 || version === storageVersion) &&
    "schema" in state &&
    state.schema === "local-formats"
  );
}
let storageBlocked = false;
let hydratedValue: string | undefined;
const guardedStorage: StateStorage = {
  getItem: async (key) => {
    const raw = await localStorageAdapter.getItem(key);
    if (raw === null) return null;
    // Zustand treats a missing state in valid JSON as empty storage. Validate
    // the envelope first so hydration cannot overwrite the original contents.
    const envelope: unknown = JSON.parse(raw);
    if (!isObject(envelope) || !compatible(envelope.version, envelope.state))
      throw new Error("Dados locais inválidos ou incompatíveis.");
    const { tournaments, profile, draft } = envelope.state as Persisted;
    hydratedValue = JSON.stringify({
      state: { schema: "local-formats", tournaments, profile, draft },
      version: storageVersion,
    });
    return raw;
  },
  setItem: async (key, value) => {
    if (storageBlocked || value === hydratedValue) return;
    hydratedValue = undefined;
    try {
      await localStorageAdapter.setItem(key, value);
    } catch {
      storageBlocked = true;
      useAppStore.setState({
        storageError:
          "Não foi possível salvar. Mantenha o app aberto e libere espaço no dispositivo. Recarregue para tentar novamente.",
      });
    }
  },
  removeItem: (key) => localStorageAdapter.removeItem(key),
};

function replace(id: string, update: (t: Tournament) => Tournament) {
  const all = useAppStore.getState().tournaments;
  if (!all.some((t) => t.id === id))
    throw new Error("Campeonato não encontrado.");
  useAppStore.setState({
    tournaments: all.map((t) => (t.id === id ? update(t) : t)),
  });
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      tournaments: [],
      profile: {
        id: `local-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
        nickname: "Organizador",
      },
      draft: { ...emptyDraft },
      hydrated: false,
      storageError: null,
      setHydrated: () => set({ hydrated: true }),
      setStorageError: (storageError) => set({ storageError }),
      updateDraft: (patch) => set({ draft: { ...get().draft, ...patch } }),
      resetDraft: () => set({ draft: { ...emptyDraft } }),
      updateProfile: (nickname) => {
        if (!nickname.trim()) throw new Error("Digite seu apelido.");
        set({
          profile: { ...get().profile, nickname: nickname.trim().slice(0, 40) },
        });
      },
      create: () => {
        const d = get().draft;
        const t = createTournament({
          name: d.name,
          modality: d.modality === "Outro" ? d.customModality : d.modality,
          capacity: d.capacity,
        });
        if (d.format === "cup") {
          if (d.capacity === 4) throw Error("Escolha 8 ou 16 vagas");
          t.cup = { groups: [] };
        }
        if (d.format === "league") {
          if (d.capacity === 16) throw new Error("Escolha 4 ou 8 vagas.");
          t.format = "league";
        }
        set({
          tournaments: [t, ...get().tournaments],
          draft: { ...emptyDraft },
        });
        return t.id;
      },
      add: (id, name, profileId) =>
        replace(id, (t) => addParticipant(t, name, profileId)),
      rename: (id, participantId, name) =>
        replace(id, (t) => {
          if (!t.participants.some((p) => p.id === participantId))
            throw new Error("Participante não encontrado.");
          return confirmParticipants(
            t,
            t.participants.map((p) => ({
              participantId: p.id,
              displayName: p.id === participantId ? name : p.displayName,
            })),
          );
        }),
      remove: (id, participantId) =>
        replace(id, (t) => removeParticipant(t, participantId)),
      fillExamples: (id) =>
        replace(id, (t) => {
          const names = [
            "Lucas",
            "Marina",
            "Rafael",
            "Bia",
            "André",
            "Camila",
            "Bruno",
            "Júlia",
            "Diego",
            "Letícia",
            "Caio",
            "Ana",
            "Felipe",
            "Lia",
            "Davi",
            "Sofia",
          ];
          let next = t;
          let i = 0;
          while (next.participants.length < next.capacity) {
            const name = names[i++ % names.length];
            if (!next.participants.some((p) => p.displayName === name))
              next = addParticipant(next, name);
            else if (i > 32) next = addParticipant(next, `${name} ${i}`);
          }
          return next;
        }),
      saveCup: (t, c) =>
        replace(t.id, (current) => {
          if (current !== t || !current.cup) throw Error("Reabra a Copa.");
          const next = project(t, c);
          if (!validCup(next)) throw Error("Copa inválida");
          return next;
        }),
      start: (id) =>
        replace(id, (t) => (t.cup ? begin(t) : startTournament(t))),
      score: (id, mid, a, b, tie) =>
        replace(id, (t) => {
          if (t.cup) throw Error("Use a tela da Copa");
          return recordResult(t, mid, a, b, tie);
        }),
      decideChampion: (id, pid) =>
        replace(id, (t) => decide(t, pid, new Date().toISOString())),
      deleteTournament: (id) =>
        set({ tournaments: get().tournaments.filter((t) => t.id !== id) }),
    }),
    {
      name: "matchmaking-local-v1",
      version: storageVersion,
      skipHydration: true,
      storage: createJSONStorage(() => guardedStorage),
      partialize: (s) => ({
        schema: "local-formats" as const,
        tournaments: s.tournaments,
        profile: s.profile,
        draft: s.draft,
      }),
      migrate: (state, version) => {
        if (
          (version === 1 || version === 2) &&
          compatible(version, state) &&
          validatePersisted(state)
        )
          return { ...state, schema: "local-formats" as const };
        throw new Error("Versão dos dados incompatível.");
      },
      merge: (persisted, current) => {
        if (persisted === undefined) return current;
        if (!validatePersisted(persisted))
          throw new Error("Dados locais inválidos.");
        return {
          ...current,
          tournaments: persisted.tournaments,
          profile: persisted.profile,
          draft: persisted.draft,
        };
      },
      onRehydrateStorage: () => (_state, error) => {
        // Defer so a failed read does not replace the original data during hydration.
        if (error) {
          storageBlocked = true;
          useAppStore.setState({
            hydrated: true,
            storageError:
              "Não conseguimos ler os dados salvos. O conteúdo original foi preservado. Recarregue para tentar novamente.",
          });
        } else useAppStore.setState({ hydrated: true });
      },
    },
  ),
);

let hydrationStarted = false;
export function hydrateApp() {
  if (!hydrationStarted) {
    hydrationStarted = true;
    void useAppStore.persist.rehydrate();
  }
}
