import React, { useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { Motion } from "../components/Motion";
import { Shell } from "../components/Shell";
import {
  Text,
  Button,
  Panel,
  Field,
  Notice,
  InteractiveCard,
} from "../components/ui";
import { useAppStore } from "../store/useAppStore";
import { participantLabel } from "../features/tournaments/domain/labels";
import type { Tournament } from "../features/tournaments/domain/types";
import {
  choosePlaces,
  confirmBracket,
  qualification,
  previewScore,
  seeds,
  type Cup,
} from "../features/tournaments/engine/cup";

const row = { flexDirection: "row", alignItems: "center", gap: 6 } as const;
const letters = "ABCD";
export function CupScreen({ t, game }: { t: Tournament; game?: string }) {
  const c = t.cup!,
    groups = c.groups,
    b = c.bracket;
  const start = groups.findIndex((p) =>
    game
      ? p.games.matches.some((m) => m.id === game)
      : !qualification(p).places,
  );
  const [index, setIndex] = useState(Math.max(0, start)),
    [ko, setKo] = useState(!!b && start < 0),
    [round, setRound] = useState<number>(),
    [edit, setEdit] = useState(game),
    [choice, setChoice] = useState<string[]>([]),
    [details, setDetails] = useState(false);
  const [a, A] = useState(""),
    [d, D] = useState(""),
    [tie, setTie] = useState<string>(),
    [error, setError] = useState("");
  const [pending, setPending] = useState<{
    next: Cup;
    impact: string;
    original: Tournament;
  }>();
  const save = useAppStore((s) => s.saveCup);
  const name = (id?: string | null) => participantLabel(t, id);
  const lobby = () => router.push(`/tournament/${t.id}/lobby`);
  if (!groups.length)
    return (
      <Shell>
        <Button label="Retomar sala" onPress={lobby} />
      </Shell>
    );
  const pool = groups[index],
    q = qualification(pool),
    stage = ko && b ? b : pool.games;
  const active =
    round ??
    stage.matches.find((m) => m.id === edit)?.roundIndex ??
    stage.matches.find((m) => m.status === "ready")?.roundIndex ??
    stage.rounds.length - 1;
  const m = stage.matches.find((m) => m.id === edit);
  const order = seeds(c),
    ready = order.every(Boolean);
  const clear = () => {
    setChoice([]);
    setEdit(undefined);
    setRound(undefined);
    setTie(undefined);
    setPending(undefined);
    setError("");
    A("");
    D("");
  };
  function commit(next: Cup, original = t) {
    try {
      save(original, next);
      clear();
      if (!next.bracket) setKo(false);
    } catch (e) {
      setError((e as Error).message);
    }
  }
  function submit() {
    if (!/^\d+$/.test(a) || !/^\d+$/.test(d))
      return setError("Preencha os dois placares com números inteiros.");
    try {
      const result = previewScore(c, ko ? null : index, m!.id, +a, +d, tie);
      if (result.impact) setPending({ ...result, original: t });
      else commit(result.next);
    } catch (e) {
      setError((e as Error).message);
    }
  }
  const heading = ko ? "Mata-mata" : "Grupo " + letters[index];
  const slot =
    q.options[0].length === 1 ? [q.options[0][0], ...choice] : choice;
  const rows = [...q.rows].sort(
    (x, y) =>
      (q.places?.includes(x.participantId)
        ? q.places.indexOf(x.participantId)
        : 5) -
      (q.places?.includes(y.participantId)
        ? q.places.indexOf(y.participantId)
        : 5),
  );
  return (
    <Shell>
      <View style={{ gap: 6, paddingBottom: 96 }}>
        <Text variant="label">
          COPA · NESTE DISPOSITIVO ·{" "}
          {t.matches.filter((x) => x.status === "completed").length}/
          {2 * t.capacity - 1}
        </Text>
        <Text variant="heading">{t.name}</Text>
        {error && <Notice message={error} tone="error" />}
        {m ? (
          <Panel style={{ gap: 12, padding: 14 }}>
            <Text variant="label">
              {heading} · {stage.rounds[m.roundIndex].label}
            </Text>
            <Text variant="heading">
              {name(m.participant1Id)} × {name(m.participant2Id)}
            </Text>
            {pending ? (
              <>
                <Notice message={pending.impact} />
                <Text>
                  {a} × {d}
                </Text>
                <Button
                  label="Confirmar correção"
                  onPress={() => commit(pending.next, pending.original)}
                />
              </>
            ) : (
              <>
                <View style={row}>
                  <Field
                    containerStyle={{ flex: 1 }}
                    label="Placar A"
                    value={a}
                    keyboardType="number-pad"
                    onChangeText={(v) => {
                      A(v);
                      setTie(undefined);
                    }}
                  />
                  <Field
                    containerStyle={{ flex: 1 }}
                    label="Placar B"
                    value={d}
                    keyboardType="number-pad"
                    onChangeText={(v) => {
                      D(v);
                      setTie(undefined);
                    }}
                  />
                </View>
                {ko && a && d && +a === +d ? (
                  <>
                    <Text>Quem avançou no desempate?</Text>
                    {[m.participant1Id!, m.participant2Id!].map((id) => (
                      <Button
                        key={id}
                        variant={tie === id ? "secondary" : "outline"}
                        label={name(id)}
                        onPress={() => setTie(id)}
                      />
                    ))}
                  </>
                ) : null}
                <Button label="Salvar resultado" onPress={submit} />
              </>
            )}
            <Button label="Cancelar" variant="outline" onPress={clear} />
          </Panel>
        ) : (
          <>
            <View style={row}>
              {["Grupos", "Mata-mata"].map((label, i) => (
                <Button
                  key={label}
                  style={{ flex: 1, paddingHorizontal: 2 }}
                  label={label}
                  disabled={!!i && !b}
                  variant={ko === !!i ? "secondary" : "outline"}
                  accessibilityState={{ selected: ko === !!i }}
                  onPress={() => {
                    clear();
                    setKo(!!i);
                  }}
                />
              ))}
            </View>
            {ko && b ? (
              <>
                <Motion preset="transition">
                  <Text variant="heading">
                    {b.championId
                      ? "Campeão · " + name(b.championId)
                      : "Mata-mata confirmado"}
                  </Text>
                </Motion>
                <Text>
                  Eliminatórias · {b.matches.filter((x) => x.winnerId).length}/
                  {b.matches.length} jogos
                </Text>
              </>
            ) : (
              <>
                <View style={row}>
                  {groups.map((p, i) => (
                    <Button
                      style={{ flex: 1, paddingHorizontal: 0 }}
                      key={i}
                      label={letters[i] + (qualification(p).places ? " ✓" : "")}
                      accessibilityState={{ selected: index === i }}
                      variant={index === i ? "primary" : "outline"}
                      onPress={() => {
                        clear();
                        setIndex(i);
                      }}
                    />
                  ))}
                </View>
                <Text variant="label">
                  {heading} ·{" "}
                  {q.places
                    ? "Classificados definidos"
                    : q.complete
                      ? "Desempate necessário"
                      : "Provisório"}
                </Text>
                <Panel style={{ gap: 4, padding: 8 }}>
                  {[null, ...rows].map((r, i) => (
                    <View key={i} style={row}>
                      <Text style={{ flex: 1 }}>
                        {r
                          ? (q.places?.includes(r.participantId)
                              ? i + "º ✓ "
                              : q.places && r.position < 3
                                ? "– "
                                : r.position + "º ") + name(r.participantId)
                          : "Jogador"}
                      </Text>
                      {(r
                        ? [r.played, r.balance, r.leaguePoints]
                        : ["J", "SG", "PTS"]
                      ).map((v, j) => (
                        <Text
                          key={j}
                          style={{
                            width: j === 1 ? 50 : 32,
                            textAlign: "right",
                            fontVariant: ["tabular-nums"],
                          }}
                        >
                          {v}
                        </Text>
                      ))}
                    </View>
                  ))}
                  {details &&
                    rows.map((r) => (
                      <Text key={r.participantId}>
                        {name(r.participantId)} · {r.wins}V {r.draws}E{" "}
                        {r.losses}D · {r.pointsFor} feitos / {r.pointsAgainst}{" "}
                        sofridos
                      </Text>
                    ))}
                </Panel>
                {q.complete && !q.places && (
                  <>
                    <Text>
                      {slot.length === 2
                        ? "Revise os classificados."
                        : `Escolha o ${slot.length + 1}º colocado entre os empatados.`}
                    </Text>
                    {slot.map((id, i) => (
                      <Text key={id}>
                        {i + 1}º {name(id)}
                      </Text>
                    ))}
                    {slot.length === 2 ? (
                      <Button
                        label="Confirmar ordem"
                        onPress={() => commit(choosePlaces(c, index, slot))}
                      />
                    ) : (
                      q.options[slot.length]
                        .filter((id) => !slot.includes(id))
                        .map((id) => (
                          <Button
                            key={id}
                            label={"Escolher " + name(id)}
                            variant="outline"
                            onPress={() => setChoice([...choice, id])}
                          />
                        ))
                    )}
                    {!!choice.length && (
                      <Button
                        label="Refazer escolha"
                        variant="outline"
                        onPress={() => setChoice([])}
                      />
                    )}
                  </>
                )}
                {ready && !b && (
                  <Panel style={{ gap: 10, padding: 12 }}>
                    <Text variant="heading">Classificados · Revisão</Text>
                    {order.map((id, i) =>
                      i % 2 ? null : (
                        <Text key={i}>
                          {
                            letters[
                              groups.findIndex((g) =>
                                g.games.drawOrder.includes(id!),
                              )
                            ]
                          }
                          1 {name(id)} ×{" "}
                          {
                            letters[
                              groups.findIndex((g) =>
                                g.games.drawOrder.includes(order[i + 1]!),
                              )
                            ]
                          }
                          2 {name(order[i + 1])}
                        </Text>
                      ),
                    )}
                    <Button
                      label="Confirmar mata-mata"
                      onPress={() => {
                        commit(confirmBracket(c));
                        if (
                          useAppStore
                            .getState()
                            .tournaments.find((x) => x.id === t.id)?.cup
                            ?.bracket
                        )
                          setKo(true);
                      }}
                    />
                  </Panel>
                )}
              </>
            )}
            <Text variant="label">
              {heading} · {stage.rounds[active].label}
            </Text>
            <View style={row}>
              {stage.rounds.map((r, i) => (
                <Button
                  key={i}
                  style={{ flex: 1, paddingHorizontal: 0 }}
                  variant={active === i ? "secondary" : "outline"}
                  label={ko ? r.label : "Rodada " + (i + 1)}
                  accessibilityState={{ selected: active === i }}
                  onPress={() => setRound(i)}
                />
              ))}
            </View>
            {stage.matches
              .filter((v) => v.roundIndex === active)
              .map((v) => (
                <InteractiveCard
                  key={v.id}
                  disabled={v.status === "waiting"}
                  accessibilityLabel={
                    (v.status === "completed" ? "Corrigir " : "Registrar ") +
                    name(v.participant1Id) +
                    " × " +
                    name(v.participant2Id)
                  }
                  style={{ ...row, padding: 7, minHeight: 49 }}
                  onPress={() => {
                    setEdit(v.id);
                    A(String(v.score1 ?? ""));
                    D(String(v.score2 ?? ""));
                  }}
                >
                  <Text style={{ flex: 1, textAlign: "right" }}>
                    {ko && v.winnerId && v.winnerId === v.participant1Id
                      ? "✓ "
                      : ""}
                    {name(v.participant1Id)}
                  </Text>
                  <Text variant="heading" style={{ maxWidth: "42%" }}>
                    {v.score1 ?? "–"} × {v.score2 ?? "–"}
                  </Text>
                  <Text style={{ flex: 1 }}>
                    {ko && v.winnerId && v.winnerId === v.participant2Id
                      ? "✓ "
                      : ""}
                    {name(v.participant2Id)}
                  </Text>
                </InteractiveCard>
              ))}
            {ko && b && details && (
              <Panel style={{ gap: 6 }}>
                <Text variant="label">Histórico eliminatório</Text>
                {b.matches
                  .filter((x) => x.winnerId)
                  .map((x) => (
                    <Text key={x.id}>
                      {b.rounds[x.roundIndex].label} · {name(x.participant1Id)}{" "}
                      {x.score1} × {x.score2} {name(x.participant2Id)} · Avançou{" "}
                      {name(x.winnerId)}
                    </Text>
                  ))}
              </Panel>
            )}
            {
              <Button
                label={
                  details
                    ? "Ocultar detalhes"
                    : ko
                      ? "Histórico do mata-mata"
                      : "Estatísticas do grupo"
                }
                variant="outline"
                onPress={() => setDetails(!details)}
              />
            }
            <Button label="Ver sala" variant="outline" onPress={lobby} />
          </>
        )}
      </View>
    </Shell>
  );
}
