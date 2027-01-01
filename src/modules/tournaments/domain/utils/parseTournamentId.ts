// The number in a tournament's URL, or undefined for text that no stored number
// reads as, such as "abc" or "017", so each tournament has one URL.
export function parseTournamentId(text: string): number | undefined {
  const id = Number(text);
  return /^[1-9]\d*$/.test(text) && Number.isSafeInteger(id) ? id : undefined;
}
