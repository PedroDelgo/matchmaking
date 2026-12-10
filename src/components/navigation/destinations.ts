export const destinations = [
  { label: "Início", href: "/", icon: "home-outline" },
  { label: "Torneios", href: "/tournaments", icon: "trophy-outline" },
  { label: "Perfil", href: "/profile", icon: "person-outline" },
] as const;

export function activeDestination(path: string) {
  if (path === "/") return 0;
  if (
    path === "/tournaments" ||
    path.startsWith("/tournament/") ||
    path.startsWith("/match/") ||
    path === "/invite" ||
    path.startsWith("/invite/")
  )
    return 1;
  if (path === "/profile" || path.startsWith("/auth/")) return 2;
  return -1;
}
