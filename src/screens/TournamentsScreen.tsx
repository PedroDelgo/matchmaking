import React, { useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { Shell } from "../components/Shell";
import { Text, Button, PageHeading, Field } from "../components/ui";
import { TournamentListFeedback } from "../components/TournamentListFeedback";
import { TournamentGrid } from "../components/TournamentGrid";
import { useAppStore } from "../store/useAppStore";
import { colors } from "../theme/tokens";
import { useRemoteTournaments } from "../features/tournaments/remote/RemoteProvider";
import { CloudListNotice } from "../components/CloudListNotice";
import { useRemoteListRefresh } from "../hooks/useRemoteListRefresh";
import {
  TournamentOriginFilter,
  TournamentStatusFilter,
} from "../components/TournamentFilters";
export function TournamentsScreen() {
  const remote = useRemoteTournaments(),
    [source, setSource] = useState("all");
  useRemoteListRefresh(remote.client);
  const all = useAppStore((s) => s.tournaments),
    [filter, setFilter] = useState("all"),
    [search, setSearch] = useState("");
  const list = all.filter(
    (t) =>
      source !== "cloud" &&
      (filter === "all" || t.status === filter) &&
      t.name
        .toLocaleLowerCase("pt-BR")
        .includes(search.toLocaleLowerCase("pt-BR")),
  );
  const cloud = remote.items.filter(
    (t) =>
      source !== "local" &&
      (filter === "all" || t.status === filter) &&
      t.name
        .toLocaleLowerCase("pt-BR")
        .includes(search.toLocaleLowerCase("pt-BR")),
  );
  const count = list.length + cloud.length;
  return (
    <Shell
      storageLabel={
        source === "local"
          ? undefined
          : source === "cloud"
            ? "Filtro · Na nuvem"
            : "Cada campeonato indica onde está salvo."
      }
    >
      <PageHeading
        title="Meus campeonatos"
        action={
          <Button
            label="Criar campeonato"
            icon="add"
            onPress={() => router.push("/tournament/create")}
          />
        }
      />
      <View style={{ gap: 16, marginBottom: 20 }}>
        <TournamentOriginFilter value={source} onChange={setSource} />
        <Field
          label="Buscar campeonato"
          placeholder="Procure pelo nome"
          value={search}
          onChangeText={setSearch}
        />
        <TournamentStatusFilter value={filter} onChange={setFilter} />
      </View>
      {source !== "local" ? (
        <CloudListNotice onLocal={() => setSource("local")} />
      ) : null}
      {count ? (
        <>
          <Text
            variant="caption"
            color={colors.muted}
            style={{ marginBottom: 16 }}
          >
            {count} campeonato{count === 1 ? "" : "s"}
            {source !== "local" &&
            (remote.nextCursor ||
              (remote.client && remote.status !== "success"))
              ? " · nos resultados carregados"
              : ""}
          </Text>
          <TournamentGrid compact tournaments={list} summaries={cloud} />
        </>
      ) : (
        <TournamentListFeedback
          source={source}
          filtering={filter !== "all" || search.length > 0}
          onClear={() => {
            setFilter("all");
            setSearch("");
            setSource("all");
          }}
        />
      )}
    </Shell>
  );
}
