import React from "react";
import { View } from "react-native";
import { Button, Notice, Text } from "./ui";
import { useRemoteTournaments } from "../features/tournaments/remote/RemoteProvider";
import { useAuth } from "../features/auth/AuthProvider";
import { router } from "expo-router";
export function CloudListNotice({
  compact = false,
  onLocal,
}: {
  compact?: boolean;
  onLocal?: () => void;
}) {
  const remote = useRemoteTournaments();
  const auth = useAuth();
  if (!remote.client)
    return auth.session && auth.status !== "initializing" ? (
      <View style={{ gap: 8, marginBottom: 16 }}>
        <Notice message="Campeonatos na nuvem indisponíveis nesta versão. Os dados deste dispositivo continuam disponíveis." />
        {onLocal && (
          <Button
            label="Ver neste dispositivo"
            variant="outline"
            onPress={onLocal}
          />
        )}
      </View>
    ) : null;
  const loading = ["loading", "refreshing"].includes(remote.status);
  const failed = !loading && remote.status !== "success";
  const inline = compact && remote.status === "success" && !remote.nextCursor;
  return (
    <View
      style={{
        gap: 12,
        marginBottom: 20,
        flexDirection: inline ? "row" : "column",
        alignItems: inline ? "center" : undefined,
      }}
    >
      {remote.items.length > 0 || remote.status === "success" ? (
        <Text variant="caption" style={inline ? { flex: 1 } : undefined}>
          {remote.items.length} campeonato{remote.items.length === 1 ? "" : "s"}{" "}
          da conta carregado{remote.items.length === 1 ? "" : "s"}
          {remote.nextCursor ? " · há mais resultados" : ""}.
        </Text>
      ) : null}
      {remote.status === "loading" ? (
        <Text>Buscando campeonatos na nuvem…</Text>
      ) : null}
      {remote.status === "refreshing" ? (
        <Text>Atualizando campeonatos na nuvem…</Text>
      ) : null}
      {remote.error || failed ? (
        <Notice
          tone="error"
          message={
            remote.error ??
            "Não foi possível carregar os campeonatos da conta. Tente novamente."
          }
        />
      ) : null}
      {failed && remote.items.length > 0 ? (
        <Text variant="caption">
          Os campeonatos já carregados continuam visíveis.
        </Text>
      ) : null}
      {remote.nextCursor ? (
        <Text variant="caption">
          Busca e filtros consideram os campeonatos carregados. Carregue mais
          para ampliar a lista.
        </Text>
      ) : null}
      <View style={{ flexDirection: "row", gap: 12, flexWrap: "wrap" }}>
        <Button
          label={
            remote.status === "unauthorized"
              ? "Entrar novamente"
              : failed
                ? "Tentar novamente"
                : "Atualizar nuvem"
          }
          variant="ghost"
          disabled={["loading", "refreshing"].includes(remote.status)}
          onPress={() => {
            if (remote.status === "unauthorized") router.push("/auth/sign-in");
            else void remote.client?.list();
          }}
        />
        {remote.nextCursor ? (
          <Button
            label="Carregar mais da nuvem"
            variant="outline"
            disabled={["loading", "refreshing"].includes(remote.status)}
            onPress={() => {
              void remote.client?.list(true);
            }}
          />
        ) : null}
      </View>
    </View>
  );
}
