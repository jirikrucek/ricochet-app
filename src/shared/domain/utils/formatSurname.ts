// `[prefix] surname [suffix]`, leaving out the parts a player doesn't have.
export function formatSurname(player: {
  surnamePrefix?: string | undefined;
  surname: string;
  surnameSuffix?: string | undefined;
}): string {
  return [player.surnamePrefix, player.surname, player.surnameSuffix]
    .filter(Boolean)
    .join(' ');
}
