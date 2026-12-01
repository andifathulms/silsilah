import type { Locale } from "./i18n";

type T = (key: string, vars?: Record<string, string | number>) => string;

export interface RelStruct {
  kind: string; // self|spouse|ancestor|descendant|sibling|pibling|nibling|cousin|unrelated
  up: number;
  down: number;
  gender: string; // "M"|"F"|""
}

function ordinal(n: number): string {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

/** Compose a localized kinship label from the backend's structured descriptor.
 *  Common depths are exact; deep/rare cases degrade to a readable fallback. */
export function kinLabel(locale: Locale, t: T, s: RelStruct): string {
  const byg = (m: string, f: string, n: string) =>
    s.gender === "M" ? t(m) : s.gender === "F" ? t(f) : t(n);
  const greatEN = (k: number) => "great-".repeat(Math.max(0, k));

  switch (s.kind) {
    case "self":
      return t("rel.self");
    case "unrelated":
      return t("rel.unrelated");
    case "spouse":
      return byg("rel.husband", "rel.wife", "rel.spouse");

    case "descendant":
      if (s.down === 1) return byg("rel.son", "rel.daughter", "rel.child");
      if (s.down === 2) return byg("rel.grandson", "rel.granddaughter", "rel.grandchild");
      // down >= 3: Indonesian uses "cicit" (3) then a generation fallback;
      // English keeps gender with a stacked "great-" prefix.
      if (locale === "id")
        return s.down === 3 ? t("rel.greatGrandchild") : t("rel.descendantN", { n: s.down });
      return greatEN(s.down - 2) + byg("rel.grandson", "rel.granddaughter", "rel.grandchild");

    case "ancestor":
      if (s.up === 1) return byg("rel.father", "rel.mother", "rel.parent");
      if (s.up === 2) return byg("rel.grandfather", "rel.grandmother", "rel.grandparent");
      if (locale === "id")
        return s.up === 3 ? t("rel.greatGrandparent") : t("rel.ancestorN", { n: s.up });
      return greatEN(s.up - 2) + byg("rel.grandfather", "rel.grandmother", "rel.grandparent");

    case "sibling":
      return byg("rel.brother", "rel.sister", "rel.sibling");

    case "pibling":
      if (s.up === 2) return byg("rel.uncle", "rel.aunt", "rel.pibling");
      if (s.up === 3) return byg("rel.granduncle", "rel.grandaunt", "rel.granduncle");
      return locale === "id"
        ? t("rel.piblingDeep")
        : greatEN(s.up - 3) + byg("rel.granduncle", "rel.grandaunt", "rel.granduncle");

    case "nibling":
      if (s.down === 2) return byg("rel.nephew", "rel.niece", "rel.nibling");
      if (s.down === 3) return byg("rel.grandnephew", "rel.grandniece", "rel.grandnephew");
      return locale === "id"
        ? t("rel.niblingDeep")
        : greatEN(s.down - 3) + byg("rel.grandnephew", "rel.grandniece", "rel.grandnephew");

    case "cousin": {
      const degree = Math.min(s.up, s.down) - 1;
      const removal = Math.abs(s.up - s.down);
      const base =
        degree === 1
          ? t("rel.cousin")
          : t("rel.cousinDeep", { ord: locale === "id" ? degree : ordinal(degree) });
      if (removal === 0) return base;
      const rem =
        removal === 1
          ? t("rel.removedOnce")
          : removal === 2
          ? t("rel.removedTwice")
          : t("rel.removedN", { n: removal });
      return `${base} ${rem}`;
    }

    default:
      return t("rel.unrelated");
  }
}

/** Full localized sentence, e.g. "X is Nadia's grandfather." */
export function kinSentence(
  locale: Locale,
  t: T,
  otherName: string,
  personName: string,
  s: RelStruct
): string {
  const label = kinLabel(locale, t, s);
  if (s.kind === "self")
    return t("rel.sentenceSelf", { other: otherName, person: personName });
  if (s.kind === "unrelated")
    return t("rel.sentenceUnrelated", { other: otherName, person: personName, label });
  return t("rel.sentence", { other: otherName, person: personName, label });
}

// --- Panggilan menurut daerah -------------------------------------------------
// What a family commonly *calls* a relative, by regional tradition. Shown
// beside the formal label as a guide; usage varies between families, and
// where a term depends on which parent's side or on age, both are given.

export type KinshipStyle = "umum" | "jawa" | "sunda" | "batak" | "minang" | "bugis";

type Terms = { M?: string; F?: string; N?: string };

const REGIONAL: Record<KinshipStyle, Record<string, Terms>> = {
  umum: {
    parent: { M: "Ayah / Bapak", F: "Ibu" },
    grandparent: { M: "Kakek", F: "Nenek" },
    greatGrandparent: { N: "Buyut" },
    pibling: { M: "Om / Paman", F: "Tante / Bibi" },
    grandchild: { N: "Cucu" },
    greatGrandchild: { N: "Cicit" },
  },
  jawa: {
    parent: { M: "Bapak / Rama", F: "Ibu / Simbok" },
    grandparent: { M: "Mbah Kakung / Eyang Kakung", F: "Mbah Putri / Eyang Putri" },
    greatGrandparent: { N: "Mbah Buyut" },
    pibling: { M: "Pakde (lebih tua dari orang tua) / Paklik (lebih muda)", F: "Bude / Bulik" },
    grandchild: { N: "Putu" },
    greatGrandchild: { N: "Buyut" },
  },
  sunda: {
    parent: { M: "Bapa", F: "Ema" },
    grandparent: { M: "Aki", F: "Nini" },
    greatGrandparent: { N: "Buyut" },
    pibling: { M: "Uwa (lebih tua dari orang tua) / Mamang (lebih muda)", F: "Uwa / Bibi" },
    grandchild: { N: "Incu" },
    greatGrandchild: { N: "Buyut" },
  },
  batak: {
    parent: { M: "Amang", F: "Inang" },
    grandparent: { M: "Ompung Doli", F: "Ompung Boru" },
    pibling: {
      M: "Amangtua / Amanguda (pihak ayah) · Tulang (pihak ibu)",
      F: "Namboru (pihak ayah) · Inangtua / Inanguda (pihak ibu)",
    },
    grandchild: { N: "Pahompu" },
  },
  minang: {
    parent: { M: "Abak / Apak", F: "Amak / Ande" },
    grandparent: { M: "Inyiak / Angku", F: "Nenek / Uci" },
    pibling: { M: "Mamak (pihak ibu) · Pak Tuo / Pak Etek (pihak ayah)", F: "Etek / Mak Tuo" },
    grandchild: { N: "Cucu" },
  },
  bugis: {
    parent: { M: "Ambo'", F: "Indo'" },
    grandparent: { M: "Lato'", F: "Nene'" },
    pibling: { N: "Amure" },
    grandchild: { N: "Eppo" },
  },
};

function slot(s: RelStruct): string | null {
  if (s.kind === "ancestor") return s.up === 1 ? "parent" : s.up === 2 ? "grandparent" : s.up === 3 ? "greatGrandparent" : null;
  if (s.kind === "descendant") return s.down === 2 ? "grandchild" : s.down === 3 ? "greatGrandchild" : null;
  if (s.kind === "pibling" && s.up === 2) return "pibling";
  return null;
}

/** "Eyang Kakung", "Tulang"… or null when the tradition has no set term. */
export function regionalTerm(style: KinshipStyle | undefined, s: RelStruct): string | null {
  if (!style) return null;
  const key = slot(s);
  if (!key) return null;
  const terms = REGIONAL[style]?.[key];
  if (!terms) return null;
  if (s.gender === "M") return terms.M ?? terms.N ?? null;
  if (s.gender === "F") return terms.F ?? terms.N ?? null;
  return terms.N ?? ([terms.M, terms.F].filter(Boolean).join(" · ") || null);
}
