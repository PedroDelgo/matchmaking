/** UI destinations only. Never accept an arbitrary return URL from a query. */
export function authContinuation(
  returnTo: unknown,
  localTournamentId: unknown,
  localIds: readonly string[],
) {
  if (returnTo === "create")
    return {
      destination: "/tournament/create",
      query: "?returnTo=create",
      importing: false,
    };
  if (returnTo === "invite")
    return {
      destination: "/invite",
      query: "?returnTo=invite",
      importing: false,
    };
  if (
    returnTo === "import" &&
    typeof localTournamentId === "string" &&
    localIds.includes(localTournamentId)
  ) {
    const id = encodeURIComponent(localTournamentId);
    return {
      destination: `/tournament/${id}/lobby?showImport=1`,
      query: `?returnTo=import&localTournamentId=${id}`,
      importing: true,
    };
  }
  return { destination: "/profile", query: "", importing: false };
}
