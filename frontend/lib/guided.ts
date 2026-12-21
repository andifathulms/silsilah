// lib/guided.ts: the guided start's steps (spec-editor §9.1, phase 04 Task 26). Pure.

export type GuidedMode = "me" | "other" | "elder";
export type GuidedStep = "first" | "parents" | "fatherParents" | "motherParents" | "siblings" | "spouse" | "children";

/** The steps still shown, given which parents were named (null = not asked yet: both are assumed). */
export function guidedSteps(mode: GuidedMode, father: boolean | null, mother: boolean | null): GuidedStep[] {
  if (mode === "elder") return ["first", "spouse", "children"];
  const named = father !== false || mother !== false;
  return [
    "first",
    "parents",
    ...(father !== false ? (["fatherParents"] as const) : []),
    ...(mother !== false ? (["motherParents"] as const) : []),
    ...(named ? (["siblings"] as const) : []),
  ];
}

/** "Anda anak ke-{nth}" among siblings typed eldest first: their numbers, or null when nth is not given. */
export function siblingNumbers(count: number, nth: number | null): number[] | null {
  if (nth === null) return null;
  return Array.from({ length: count }, (_, i) => (i + 1 < nth ? i + 1 : i + 2));
}
