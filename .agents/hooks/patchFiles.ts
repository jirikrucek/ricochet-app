const PATCH_HEADER =
  /^\*\*\* (?:(?:Add|Update|Delete) File|Move to): (.+)$/;

/** The paths of the files a Codex apply_patch patch adds, updates, deletes or moves. */
export function patchFiles(patch: string): string[] {
  return patch.split(/\r?\n/).flatMap((line) => {
    const match = PATCH_HEADER.exec(line.trim());
    return match ? [match[1].trim()] : [];
  });
}
