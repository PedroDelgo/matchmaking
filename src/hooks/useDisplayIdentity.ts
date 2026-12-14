import { useAuth } from "../features/auth/AuthProvider";
import { useAppStore } from "../store/useAppStore";

/** Presentation identity only. Never links competitors or changes stored names. */
export function useDisplayIdentity() {
  const auth = useAuth(),
    local = useAppStore((s) => s.profile);
  return auth.session
    ? {
        name: auth.session.user.is_anonymous
          ? "Convidado"
          : (auth.profile?.nickname ?? "Sua conta"),
        scope: "Conta conectada",
        hint: "Abrir o perfil da conta. O perfil deste dispositivo é independente.",
      }
    : {
        name: local.nickname,
        scope: "Perfil deste dispositivo",
        hint: "Abrir o perfil deste dispositivo. Entre na conta pelo Perfil.",
      };
}
