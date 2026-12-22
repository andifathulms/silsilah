/** Small, pure helpers for presenting people consistently across the UI. */

/** "Ahmad Rahman" → "AR", "Citra" → "C". Handles extra whitespace. */
export function initials(name: string): string {
  const parts = (name || "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  const first = parts[0].charAt(0);
  const last = parts.length > 1 ? parts[parts.length - 1].charAt(0) : "";
  return (first + last).toUpperCase();
}

/** CSS modifier for avatar rings / node accents: male | female | genderless. */
export function genderClass(gender: string | null | undefined): "male" | "female" | "genderless" {
  const g = (gender || "").toLowerCase();
  if (g.startsWith("m")) return "male";
  if (g.startsWith("f") || g.startsWith("w")) return "female";
  return "genderless";
}

/** Name with titles: "H. Darmo Wiryo, S.Pd." */
export function fullName(p: { name: string; title_prefix?: string; title_suffix?: string }): string {
  const core = [p.title_prefix?.trim(), p.name].filter(Boolean).join(" ");
  return p.title_suffix?.trim() ? `${core}, ${p.title_suffix.trim()}` : core;
}

/** A copy of the list in name order (the graph comes by id). */
export function byName<P extends { name: string }>(people: P[]): P[] {
  return [...people].sort((a, b) => a.name.localeCompare(b.name));
}
