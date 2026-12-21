/**
 * What is left of the old person panel: the person page imports `genderLabel` until phase 07 rebuilds that page on
 * `lib/format.ts` and the `gender.*` keys (CONTRACTS §5.2). The workspace's panel is `components/workspace/PersonView`.
 */
export function genderLabel(t: (k: string) => string, gender: string): string {
  const g = (gender || "").toLowerCase();
  if (g.startsWith("m")) return t("gender.male");
  if (g.startsWith("f") || g.startsWith("w")) return t("gender.female");
  return "";
}
