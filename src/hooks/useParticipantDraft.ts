import { useState } from "react";
import type {
  ParticipantEdit,
  Tournament,
} from "../features/tournaments/domain/types";
import { confirmParticipants } from "../features/tournaments/engine/participants";

type Draft = {
  scope: string;
  base: Tournament;
  revision?: number;
  edits: ParticipantEdit[];
  preview: Tournament;
};

/** Screen draft, never an official shared snapshot or an offline mutation queue. */
export function useParticipantDraft(
  confirmed: Tournament | undefined,
  scope: string,
  revision: number | undefined,
  enabled: boolean,
) {
  const [stored, setStored] = useState<Draft | null>(null);
  const candidate =
    enabled &&
    confirmed &&
    stored?.scope === scope &&
    stored.base.id === confirmed.id
      ? stored
      : null;
  const matches =
    candidate &&
    confirmed &&
    candidate.edits.length === confirmed.participants.length &&
    candidate.edits.every(
      (p, i) =>
        p.displayName.trim() === confirmed.participants[i].displayName &&
        p.participantId === confirmed.participants[i].id,
    );
  const draft = matches ? null : candidate;
  const edits =
    draft?.edits ??
    confirmed?.participants.map((p) => ({
      participantId: p.id,
      displayName: p.displayName,
    })) ??
    [];
  return {
    tournament: draft?.preview ?? confirmed,
    edits,
    dirty: !!draft,
    revision: draft?.revision ?? revision,
    conflict: !!draft && draft.revision !== revision,
    stage(next: ParticipantEdit[]) {
      if (!confirmed || !enabled) return;
      const base = draft?.base ?? confirmed;
      const preview = confirmParticipants(base, next);
      setStored({
        scope,
        base,
        revision: draft?.revision ?? revision,
        edits: next,
        preview,
      });
    },
    clear: () =>
      setStored((current) => (current?.scope === scope ? null : current)),
  };
}
