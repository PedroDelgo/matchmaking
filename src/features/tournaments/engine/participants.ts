import type { ParticipantEdit, Tournament } from "../domain/types";

/** A local draft only; server callers supply their own independent ID allocator. */
export function confirmParticipants(
  current: Tournament,
  edits: readonly ParticipantEdit[],
  allocate?: () => string,
): Tournament {
  if (current.status !== "draft")
    throw new Error("Os participantes só podem mudar antes do sorteio.");
  if (edits.length > current.capacity) throw new Error("A sala está completa.");
  const used = new Set<string>();
  const reserved = new Set(current.participants.map((p) => p.id));
  let suffix = 1;
  const participants = edits.map((edit) => {
    const name = edit.displayName.trim();
    if (!name || name.length > 80 || /[\u0000-\u001f\u007f-\u009f]/.test(name))
      throw new Error(
        "Nome do participante é obrigatório e deve ter até 80 caracteres.",
      );
    if (edit.participantId !== undefined) {
      const existing = current.participants.find(
        (p) => p.id === edit.participantId,
      );
      if (!existing || used.has(existing.id))
        throw new Error("Participante inválido ou repetido.");
      used.add(existing.id);
      return { ...existing, displayName: name };
    }
    let id: string;
    if (allocate) id = allocate();
    else {
      while (
        reserved.has(`${current.id}-p${suffix}`) ||
        used.has(`${current.id}-p${suffix}`)
      )
        suffix++;
      id = `${current.id}-p${suffix++}`;
    }
    if (reserved.has(id) || used.has(id))
      throw new Error("Identificação de participante repetida.");
    used.add(id);
    return { id, displayName: name, createdAt: new Date().toISOString() };
  });
  return { ...current, participants };
}
