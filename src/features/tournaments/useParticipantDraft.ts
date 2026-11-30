import { useRef, useState } from "react";
import { addParticipant, removeParticipant } from "./engine/tournament";
import type { Tournament } from "./domain/types";
import type { useTournament } from "./useTournament";

type Draft = {
  scope: string;
  revision: number;
  base: Tournament;
  value: Tournament;
};

/** Editing a remote roster never changes the confirmed cache or sends HTTP. */
export function useParticipantDraft(source: ReturnType<typeof useTournament>) {
  const scope = `${source.client?.apiUrl}|${source.client?.userId}|${source.id}`;
  const [draft, setDraft] = useState<Draft | null>(null);
  const current = useRef<Draft | null>(null);
  const sequence = useRef(0);
  const active = draft?.scope === scope ? draft : null;
  const deltas = (d: Draft) => ({
    additions: d.value.participants
      .filter((p) => !d.base.participants.some((b) => b.id === p.id))
      .map((p) => p.displayName),
    removals: d.base.participants
      .filter((p) => !d.value.participants.some((v) => v.id === p.id))
      .map((p) => p.id),
  });
  const changes = active ? deltas(active) : { additions: [], removals: [] };
  const dirty = changes.additions.length + changes.removals.length > 0;
  const stale = dirty && active?.revision !== source.revision;
  const edit = (change: (t: Tournament) => Tournament) => {
    if (
      !source.tournament ||
      !source.canManage ||
      source.busy ||
      source.pending
    )
      throw new Error("Aguarde a confirmação da tentativa anterior.");
    if (stale)
      throw new Error(
        "O campeonato mudou. Revise a lista atualizada antes de editar.",
      );
    const previous = current.current?.scope === scope ? current.current : null;
    const d =
      previous &&
      deltas(previous).additions.length + deltas(previous).removals.length > 0
        ? previous
        : {
            scope,
            revision: source.revision!,
            base: source.tournament,
            value: source.tournament,
          };
    const next = { ...d, value: change(d.value) };
    current.current = next;
    setDraft(next);
  };
  const reset = () => {
    current.current = null;
    setDraft(null);
  };
  return {
    participants:
      dirty && source.tournament?.status === "draft"
        ? active!.value.participants
        : (source.tournament?.participants ?? []),
    dirty,
    stale,
    reset,
    async add(name: string, profileId?: string) {
      if (!source.cloud) return source.add(name, profileId);
      edit((t) => {
        const next = addParticipant(t, name);
        let id: string;
        do {
          id = `draft-${source.id}-${++sequence.current}`;
        } while (
          t.participants.some((p) => p.id === id) ||
          source.tournament!.participants.some((p) => p.id === id)
        );
        next.participants[next.participants.length - 1].id = id;
        return next;
      });
    },
    async remove(id: string) {
      if (!source.cloud) return source.remove(id);
      edit((t) => removeParticipant(t, id));
    },
    async confirm(start = false) {
      if (source.cloud && !source.canManage)
        throw new Error("Somente o organizador pode confirmar participantes.");
      const d = current.current?.scope === scope ? current.current : null;
      if (!dirty || !d) return start ? source.start() : source.tournament!;
      if (stale)
        throw new Error(
          "O campeonato mudou. Revise a lista atualizada antes de confirmar.",
        );
      const result = await source.client!.mutate(
        source.id,
        "checkpoint_participants",
        {
          ...deltas(d),
          start,
        },
        d.revision,
      );
      if (current.current === d) reset();
      return result.tournament;
    },
  };
}
