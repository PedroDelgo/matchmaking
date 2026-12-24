import React from "react";
import { router } from "expo-router";
import { EmptyState, LoadingState } from "./ui";
import { useAuth } from "../features/auth/AuthProvider";
import { useRemoteTournaments } from "../features/tournaments/remote/RemoteProvider";

/** Empty is a confirmed query result, never the default for a pending service. */
export function TournamentListFeedback({
  source,
  filtering = false,
  context = "list",
  onClear,
}: {
  source: string;
  filtering?: boolean;
  context?: "home" | "list";
  onClear: () => void;
}) {
  const auth = useAuth(),
    remote = useRemoteTournaments();
  if (source !== "local") {
    if (!remote.client && auth.status === "initializing")
      return <LoadingState label="Verificando sua conta…" />;
    // CloudListNotice owns the loading/error state and retry, including when
    // old items remain visible. Do not pair it with a contradictory empty state.
    if (remote.client && remote.status !== "success") return null;
    if (auth.session && !remote.client) return null;
    if (source === "cloud" && !remote.client)
      return (
        <EmptyState
          title="Campeonatos da sua conta"
          description="Entre para acessar os campeonatos da sua conta. Os deste dispositivo continuam disponíveis."
          actionLabel="Entrar na minha conta"
          onAction={() => router.push("/auth/sign-in")}
        />
      );
  }
  if (filtering)
    return (
      <EmptyState
        title="Nenhum campeonato por aqui."
        description="Tente outro nome ou filtro entre os campeonatos carregados."
        actionLabel="Limpar filtros"
        onAction={onClear}
      />
    );
  return (
    <EmptyState
      title={
        source === "local"
          ? "Nenhum campeonato neste dispositivo."
          : source === "cloud"
            ? "Nenhum campeonato na sua conta."
            : "Seu primeiro campeonato começa aqui."
      }
      description={
        source === "local"
          ? "Crie uma disputa neste dispositivo, sem precisar de conta."
          : source === "cloud"
            ? "Crie na sua conta ou salve uma cópia de um campeonato deste dispositivo."
            : "Crie uma disputa e reúna os participantes."
      }
      actionLabel={
        context === "home" && source === "all"
          ? "Criar meu primeiro campeonato"
          : "Criar campeonato"
      }
      onAction={() => router.push("/tournament/create")}
    />
  );
}
