import React, { useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { Text, Button, Notice, LoadingState } from "./ui";
import type { useTournament } from "../features/tournaments/useTournament";
import { ConnectionStatus } from "./ConnectionStatus";
export function RemoteTournamentNotice({
  source,
  dense = false,
  onRetryConfirmed,
}: {
  dense?: boolean;
  source: ReturnType<typeof useTournament>;
  onRetryConfirmed?: () => void;
}) {
  const [retryError, setRetryError] = useState("");
  if (!source.cloud) return null;
  const concise =
    dense &&
    source.status === "success" &&
    !source.busy &&
    !source.pending &&
    !source.preview &&
    !source.error;
  return (
    <View style={concise ? { marginBottom: 6 } : { gap: 12, marginBottom: 20 }}>
      {!concise && (
        <Text variant="label">
          Na nuvem
          {source.preview
            ? " · resultado provisório"
            : source.tournament
              ? " · revisão confirmada"
              : ""}
        </Text>
      )}
      <View
        style={{
          flexDirection: "row",
          gap: 12,
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: concise ? "nowrap" : "wrap",
        }}
      >
        <ConnectionStatus
          status={
            source.sync?.status ?? (source.client ? "connecting" : "offline")
          }
        />
        {source.client && source.sync?.status !== "access-ended" && (
          <Button
            label="Atualizar"
            style={concise ? { paddingHorizontal: 4 } : undefined}
            accessibilityLabel="Atualizar sincronização"
            icon="refresh-outline"
            variant="ghost"
            onPress={() => void source.reload()?.catch(() => {})}
          />
        )}
      </View>
      {source.status === "loading" ? <LoadingState /> : null}
      {source.status === "refreshing" ? (
        <Text>Atualizando campeonato…</Text>
      ) : null}
      {source.error ? <Notice tone="error" message={source.error} /> : null}
      {source.status === "unauthorized" && !source.client ? (
        <>
          <Notice message="Entre na sua conta e configure a API para abrir este campeonato." />
          <Button
            label="Entrar na minha conta"
            onPress={() => router.push("/auth/sign-in")}
          />
        </>
      ) : null}
      {["error", "offline", "conflict"].includes(source.status) ? (
        <Button
          label="Atualizar campeonato"
          variant="outline"
          onPress={() => {
            void source.reload()?.catch(() => {});
          }}
        />
      ) : null}
      {!concise && (
        <Text accessibilityLiveRegion="polite" variant="caption">
          {source.busy
            ? "Salvando…"
            : source.pending
              ? "Conferência pendente"
              : source.status === "offline"
                ? "Sem conexão"
                : source.tournament && source.status === "success"
                  ? "Salvo"
                  : ""}
        </Text>
      )}
      {retryError ? <Notice tone="error" message={retryError} /> : null}
      {source.pending && !source.busy ? (
        <>
          <Notice message="Há uma tentativa pendente de conferência neste aparelho. Repita a tentativa para conferir o resultado original antes de enviar outra alteração." />
          <Button
            label="Repetir tentativa pendente"
            variant="outline"
            disabled={source.busy}
            onPress={() => {
              setRetryError("");
              void source.client
                ?.retryPending(source.id)
                .then(() => onRetryConfirmed?.())
                .catch((e) => setRetryError((e as Error).message));
            }}
          />
        </>
      ) : null}
    </View>
  );
}
