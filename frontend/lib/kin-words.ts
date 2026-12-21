// Every kinship word the app says in the browser (spec-share §1.8.3-§1.8.5, spec-kinship §3.4 "Labels", DECISIONS
// §11.15, §11.16): pure strings, so the landing can speak without the i18n runtime. `rel.*` and `kin.calledAs` moved
// here from lib/i18n.tsx and lib/i18n-collab.ts, which spread KIN_WORDS back into their dictionaries.
import { GATES } from "./gates.ts";
import type { Kin, KinHop } from "./kin-path.ts";
import type { Locale } from "./locale.ts";
import type { KinshipStyleCode } from "./types";

export const KIN_WORDS: Record<Locale, Record<string, string>> = {
  id: {
    "rel.self": "orang yang sama",
    "rel.unrelated": "tidak berhubungan darah langsung",
    "rel.sentence": "{other} adalah {label} {person}.",
    "rel.sentenceSelf": "{other} dan {person} adalah orang yang sama.",
    "rel.sentenceUnrelated": "{other} {label} dengan {person}.",
    "rel.husband": "suami",
    "rel.wife": "istri",
    "rel.spouse": "pasangan",
    "rel.son": "anak laki-laki",
    "rel.daughter": "anak perempuan",
    "rel.child": "anak",
    "rel.grandson": "cucu laki-laki",
    "rel.granddaughter": "cucu perempuan",
    "rel.grandchild": "cucu",
    "rel.greatGrandchild": "cicit",
    "rel.descendantN": "keturunan generasi ke-{n}",
    "rel.father": "ayah",
    "rel.mother": "ibu",
    "rel.parent": "orang tua",
    "rel.grandfather": "kakek",
    "rel.grandmother": "nenek",
    "rel.grandparent": "kakek-nenek",
    "rel.greatGrandparent": "buyut",
    "rel.ancestorN": "leluhur generasi ke-{n}",
    "rel.brother": "saudara laki-laki",
    "rel.sister": "saudara perempuan",
    "rel.sibling": "saudara",
    "rel.uncle": "paman",
    "rel.aunt": "bibi",
    "rel.pibling": "paman atau bibi",
    "rel.granduncle": "paman buyut",
    "rel.grandaunt": "bibi buyut",
    "rel.piblingDeep": "paman/bibi jauh",
    "rel.nephew": "keponakan laki-laki",
    "rel.niece": "keponakan perempuan",
    "rel.nibling": "keponakan",
    "rel.grandnephew": "keponakan buyut laki-laki",
    "rel.grandniece": "keponakan buyut perempuan",
    "rel.niblingDeep": "keponakan jauh",
    "rel.cousin": "sepupu",
    "rel.cousinDeep": "sepupu ke-{ord}",
    "rel.removedOnce": "beda satu generasi",
    "rel.removedTwice": "beda dua generasi",
    "rel.removedN": "beda {n} generasi",
    "kin.calledAs": "Biasa dipanggil: {term}",
    "kinterm.me": "Anda",
    "kinterm.parent.M": "ayah",
    "kinterm.parent.F": "ibu",
    "kinterm.parent.": "orang tua",
    "kinterm.grandparent.M": "kakek",
    "kinterm.grandparent.F": "nenek",
    "kinterm.grandparent.": "kakek atau nenek",
    "kinterm.great.M": "kakek buyut",
    "kinterm.great.F": "nenek buyut",
    "kinterm.great.": "buyut",
    "kinterm.ancestor": "leluhur",
    "kinterm.ancestorN": " ({n} generasi di atas Anda)",
    "kinterm.child.M": "anak laki-laki",
    "kinterm.child.F": "anak perempuan",
    "kinterm.child.": "anak",
    "kinterm.grandchild.M": "cucu laki-laki",
    "kinterm.grandchild.F": "cucu perempuan",
    "kinterm.grandchild.": "cucu",
    "kinterm.greatGrandchild": "cicit",
    "kinterm.descendant": "keturunan",
    "kinterm.descendantN": " ({n} generasi di bawah Anda)",
    "kinterm.older.M": "kakak laki-laki",
    "kinterm.older.F": "kakak perempuan",
    "kinterm.older.": "kakak",
    "kinterm.younger.M": "adik laki-laki",
    "kinterm.younger.F": "adik perempuan",
    "kinterm.younger.": "adik",
    "kinterm.sibling.M": "saudara laki-laki",
    "kinterm.sibling.F": "saudara perempuan",
    "kinterm.sibling.": "saudara kandung",
    "kinterm.siblingAny": "saudara",
    "kinterm.halfOlder.M": "",
    "kinterm.halfOlder.F": "",
    "kinterm.halfOlder.": "",
    "kinterm.halfYounger.M": "",
    "kinterm.halfYounger.F": "",
    "kinterm.halfYounger.": "",
    "kinterm.halfSibling.M": "",
    "kinterm.halfSibling.F": "",
    "kinterm.halfSibling.": "",
    "kinterm.half.paternal": " seayah",
    "kinterm.half.maternal": " seibu",
    "kinterm.half.unknown": " satu orang tua",
    "kinterm.twin": "saudara kembar",
    "kinterm.pibling.M": "paman",
    "kinterm.pibling.F": "bibi",
    "kinterm.pibling.": "paman atau bibi",
    "kinterm.nibling.M": "keponakan laki-laki",
    "kinterm.nibling.F": "keponakan perempuan",
    "kinterm.nibling.": "keponakan",
    "kinterm.cousin1": "sepupu",
    "kinterm.cousin2": "sepupu dua kali",
    "kinterm.cousin3": "sepupu tiga kali",
    "kinterm.cousin": "sepupu",
    "kinterm.grandPibling.M": "kakek",
    "kinterm.grandPibling.F": "nenek",
    "kinterm.grandPibling.": "kakek atau nenek",
    "kinterm.grandNibling.M": "cucu keponakan",
    "kinterm.grandNibling.F": "cucu keponakan",
    "kinterm.grandNibling.": "cucu keponakan",
    "kinterm.adoptive": "{term} angkat",
    "kinterm.adoptedChild": "anak angkat",
    "kinterm.adoptiveSibling": "saudara angkat",
    "kinterm.asuhParent": "{term} asuh",
    "kinterm.asuhChild": "anak asuh",
    "kinterm.asuhSibling": "saudara asuh",
    "kinterm.spouse.M": "suami",
    "kinterm.spouse.F": "istri",
    "kinterm.spouse.": "pasangan",
    "kinterm.former": "mantan {term}",
    "kinterm.parentInLaw.M": "ayah mertua",
    "kinterm.parentInLaw.F": "ibu mertua",
    "kinterm.parentInLaw.": "mertua",
    "kinterm.childInLaw.M": "menantu laki-laki",
    "kinterm.childInLaw.F": "menantu perempuan",
    "kinterm.childInLaw.": "menantu",
    "kinterm.stepParent.M": "ayah tiri",
    "kinterm.stepParent.F": "ibu tiri",
    "kinterm.stepParent.": "orang tua tiri",
    "kinterm.stepChild.M": "anak tiri",
    "kinterm.stepChild.F": "anak tiri",
    "kinterm.stepChild.": "anak tiri",
    "kinterm.stepSibling.M": "saudara tiri",
    "kinterm.stepSibling.F": "saudara tiri",
    "kinterm.stepSibling.": "saudara tiri",
    "kinterm.inLaw.older.M": "kakak ipar",
    "kinterm.inLaw.older.F": "kakak ipar",
    "kinterm.inLaw.older.": "kakak ipar",
    "kinterm.inLaw.younger.M": "adik ipar",
    "kinterm.inLaw.younger.F": "adik ipar",
    "kinterm.inLaw.younger.": "adik ipar",
    "kinterm.inLaw.M": "ipar",
    "kinterm.inLaw.F": "ipar",
    "kinterm.inLaw.": "ipar",
    "kinterm.coWife": "madu",
    "kinterm.biras": "biras",
    "kinterm.besan": "besan",
    "kinterm.coParent": "{term} dari anak",
    "kinterm.of": "{a} {b}",
    "kinterm.self": "Ini Anda sendiri.",
    "kinterm.answer": "{x} adalah {label} Anda{extra}.",
    "kinterm.none": "{x} belum terhubung dengan Anda di pohon ini. Mungkin ada hubungan yang belum dicatat.",
    "kinterm.byMarriage": "{x} terhubung dengan Anda lewat pernikahan.",
    "kinterm.sameAncestor": "{x} dan Anda sama-sama keturunan {name}.",
    "kinterm.double": "Sepupu dari dua pihak (ayah dan ibu).",
    "kinterm.detail": "{a} dari {b} Anda, {name}.",
    "kinterm.detailOf": "{a} dari {b} Anda, {name}.",
    "kinterm.detailPlain": "{a} {b} Anda, {name}.",
    "kinterm.detailCoParent": "{a} dari {name}.",
    "kinterm.detailCoWife": "Sama-sama istri {name}.",
    "kinterm.detailSharedSpouse": "Sama-sama pernah menikah dengan {name}.",
    "kinterm.grandchildOf": "cucu",
    "kinterm.path.first": "{word} Anda, {name}",
    "kinterm.path.next": "{word}, {name}",
    "kinterm.hop.U.M": "ayah",
    "kinterm.hop.U.F": "ibu",
    "kinterm.hop.U.": "orang tua",
    "kinterm.hop.D.M": "putra",
    "kinterm.hop.D.F": "putri",
    "kinterm.hop.D.": "anak",
    "kinterm.hop.S.M": "suami",
    "kinterm.hop.S.F": "istri",
    "kinterm.hop.S.": "pasangan",
  },
  en: {
    "rel.self": "the same person",
    "rel.unrelated": "not directly related by blood",
    "rel.sentence": "{other} is {person}'s {label}.",
    "rel.sentenceSelf": "{other} and {person} are the same person.",
    "rel.sentenceUnrelated": "{other} is {label} to {person}.",
    "rel.husband": "husband",
    "rel.wife": "wife",
    "rel.spouse": "spouse",
    "rel.son": "son",
    "rel.daughter": "daughter",
    "rel.child": "child",
    "rel.grandson": "grandson",
    "rel.granddaughter": "granddaughter",
    "rel.grandchild": "grandchild",
    "rel.greatGrandchild": "great-grandchild",
    "rel.descendantN": "descendant ({n} generations down)",
    "rel.father": "father",
    "rel.mother": "mother",
    "rel.parent": "parent",
    "rel.grandfather": "grandfather",
    "rel.grandmother": "grandmother",
    "rel.grandparent": "grandparent",
    "rel.greatGrandparent": "great-grandparent",
    "rel.ancestorN": "ancestor ({n} generations up)",
    "rel.brother": "brother",
    "rel.sister": "sister",
    "rel.sibling": "sibling",
    "rel.uncle": "uncle",
    "rel.aunt": "aunt",
    "rel.pibling": "aunt or uncle",
    "rel.granduncle": "granduncle",
    "rel.grandaunt": "grandaunt",
    "rel.piblingDeep": "great-granduncle/aunt",
    "rel.nephew": "nephew",
    "rel.niece": "niece",
    "rel.nibling": "niece or nephew",
    "rel.grandnephew": "grandnephew",
    "rel.grandniece": "grandniece",
    "rel.niblingDeep": "great-grandnephew/niece",
    "rel.cousin": "cousin",
    "rel.cousinDeep": "{ord} cousin",
    "rel.removedOnce": "once removed",
    "rel.removedTwice": "twice removed",
    "rel.removedN": "{n} times removed",
    "kin.calledAs": "Usually called: {term}",
    "kinterm.me": "you",
    "kinterm.parent.M": "father",
    "kinterm.parent.F": "mother",
    "kinterm.parent.": "parent",
    "kinterm.grandparent.M": "grandfather",
    "kinterm.grandparent.F": "grandmother",
    "kinterm.grandparent.": "grandparent",
    "kinterm.great.M": "great-grandfather",
    "kinterm.great.F": "great-grandmother",
    "kinterm.great.": "great-grandparent",
    "kinterm.ancestor": "ancestor",
    "kinterm.ancestorN": " ({n} generations up)",
    "kinterm.child.M": "son",
    "kinterm.child.F": "daughter",
    "kinterm.child.": "child",
    "kinterm.grandchild.M": "grandson",
    "kinterm.grandchild.F": "granddaughter",
    "kinterm.grandchild.": "grandchild",
    "kinterm.greatGrandchild": "great-grandchild",
    "kinterm.descendant": "descendant",
    "kinterm.descendantN": " ({n} generations down)",
    "kinterm.older.M": "older brother",
    "kinterm.older.F": "older sister",
    "kinterm.older.": "older sibling",
    "kinterm.younger.M": "younger brother",
    "kinterm.younger.F": "younger sister",
    "kinterm.younger.": "younger sibling",
    "kinterm.sibling.M": "brother",
    "kinterm.sibling.F": "sister",
    "kinterm.sibling.": "sibling",
    "kinterm.siblingAny": "sibling",
    "kinterm.halfOlder.M": "older half-brother",
    "kinterm.halfOlder.F": "older half-sister",
    "kinterm.halfOlder.": "older half-sibling",
    "kinterm.halfYounger.M": "younger half-brother",
    "kinterm.halfYounger.F": "younger half-sister",
    "kinterm.halfYounger.": "younger half-sibling",
    "kinterm.halfSibling.M": "half-brother",
    "kinterm.halfSibling.F": "half-sister",
    "kinterm.halfSibling.": "half-sibling",
    "kinterm.half.paternal": " (same father)",
    "kinterm.half.maternal": " (same mother)",
    "kinterm.half.unknown": " (one shared parent)",
    "kinterm.twin": "twin",
    "kinterm.pibling.M": "uncle",
    "kinterm.pibling.F": "aunt",
    "kinterm.pibling.": "aunt or uncle",
    "kinterm.nibling.M": "nephew",
    "kinterm.nibling.F": "niece",
    "kinterm.nibling.": "niece or nephew",
    "kinterm.cousin1": "first cousin",
    "kinterm.cousin2": "second cousin",
    "kinterm.cousin3": "third cousin",
    "kinterm.cousin": "cousin",
    "kinterm.grandPibling.M": "grand-uncle",
    "kinterm.grandPibling.F": "grand-aunt",
    "kinterm.grandPibling.": "grand-aunt or grand-uncle",
    "kinterm.grandNibling.M": "grandnephew",
    "kinterm.grandNibling.F": "grandniece",
    "kinterm.grandNibling.": "grandniece or grandnephew",
    "kinterm.adoptive": "adoptive {term}",
    "kinterm.adoptedChild": "adopted {term}",
    "kinterm.adoptiveSibling": "adoptive sibling",
    "kinterm.asuhParent": "foster {term}",
    "kinterm.asuhChild": "foster child",
    "kinterm.asuhSibling": "foster sibling",
    "kinterm.spouse.M": "husband",
    "kinterm.spouse.F": "wife",
    "kinterm.spouse.": "spouse",
    "kinterm.former": "former {term}",
    "kinterm.parentInLaw.M": "father-in-law",
    "kinterm.parentInLaw.F": "mother-in-law",
    "kinterm.parentInLaw.": "parent-in-law",
    "kinterm.childInLaw.M": "son-in-law",
    "kinterm.childInLaw.F": "daughter-in-law",
    "kinterm.childInLaw.": "child-in-law",
    "kinterm.stepParent.M": "stepfather",
    "kinterm.stepParent.F": "stepmother",
    "kinterm.stepParent.": "step-parent",
    "kinterm.stepChild.M": "stepson",
    "kinterm.stepChild.F": "stepdaughter",
    "kinterm.stepChild.": "stepchild",
    "kinterm.stepSibling.M": "stepbrother",
    "kinterm.stepSibling.F": "stepsister",
    "kinterm.stepSibling.": "stepsibling",
    "kinterm.inLaw.older.M": "older brother-in-law",
    "kinterm.inLaw.older.F": "older sister-in-law",
    "kinterm.inLaw.older.": "older sibling-in-law",
    "kinterm.inLaw.younger.M": "younger brother-in-law",
    "kinterm.inLaw.younger.F": "younger sister-in-law",
    "kinterm.inLaw.younger.": "younger sibling-in-law",
    "kinterm.inLaw.M": "brother-in-law",
    "kinterm.inLaw.F": "sister-in-law",
    "kinterm.inLaw.": "sibling-in-law",
    "kinterm.coWife": "co-wife",
    "kinterm.biras": "spouse's sibling's spouse",
    "kinterm.besan": "child's parent-in-law",
    "kinterm.coParent": "child's {term}",
    "kinterm.of": "{b}'s {a}",
    "kinterm.self": "This is you.",
    "kinterm.answer": "{x} is your {label}{extra}.",
    "kinterm.none": "{x} isn't connected to you in this tree yet. A link may be missing.",
    "kinterm.byMarriage": "{x} is related to you by marriage.",
    "kinterm.sameAncestor": "{x} and you both descend from {name}.",
    "kinterm.double": "A cousin on both your father's and your mother's side.",
    "kinterm.detail": "Your {b} {name}'s {a}.",
    "kinterm.detailOf": "Your {b}'s {a}, {name}.",
    "kinterm.detailPlain": "Your {b} {name}'s {a}.",
    "kinterm.detailCoParent": "{name}'s {a}.",
    "kinterm.detailCoWife": "Also married to {name}.",
    "kinterm.detailSharedSpouse": "Both were married to {name}.",
    "kinterm.grandchildOf": "grandchild",
    "kinterm.path.first": "your {word}, {name}",
    "kinterm.path.next": "their {word}, {name}",
    "kinterm.hop.U.M": "father",
    "kinterm.hop.U.F": "mother",
    "kinterm.hop.U.": "parent",
    "kinterm.hop.D.M": "son",
    "kinterm.hop.D.F": "daughter",
    "kinterm.hop.D.": "child",
    "kinterm.hop.S.M": "husband",
    "kinterm.hop.S.F": "wife",
    "kinterm.hop.S.": "spouse",
  },
};

type Gender = "M" | "F" | "";
export type KinPeople = Map<number, { name: string; gender: string }>;
/** `affinal`: say step, in-law and asuh words (default: the gate). `people`: names and genders along the path, for the
 * few words that depend on someone in between ("sepupu kakek Anda", "istri sepupu Anda"). */
export interface KinOptions {
  affinal?: boolean;
  people?: KinPeople;
}

const word = (locale: Locale, key: string, vars: Record<string, string | number> = {}) =>
  Object.entries(vars).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, String(v)), KIN_WORDS[locale][`kinterm.${key}`]);
const sexOf = (gender: string | null | undefined): Gender => {
  const v = (gender ?? "").toLowerCase();
  return v.startsWith("m") ? "M" : v.startsWith("f") ? "F" : "";
};
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const plain = (s: string) => s.replace(/ (laki-laki|perempuan)$/, "");

/** False for relations the app does not name yet (DECISIONS §10 #10): the answer is then "belum terhubung". */
export function kinShown(kin: Kin, opts: KinOptions = {}): boolean {
  if (kin.type === "none") return false;
  return kin.type === "affinal" || kin.type === "asuh" ? (opts.affinal ?? GATES.kinAffinal) : true;
}

function siblingTerm(locale: Locale, kin: Kin, sex: Gender): string {
  if (kin.twin) return word(locale, "twin");
  if (kin.adoptive) return word(locale, "adoptiveSibling");
  const side = kin.half ? word(locale, `half.${kin.half}`) : "";
  if (kin.half && locale === "en")
    return word(locale, `${kin.order === "older" ? "halfOlder" : kin.order === "younger" ? "halfYounger" : "halfSibling"}.${sex}`) + side;
  const base = word(locale, `${kin.order ?? "sibling"}.${sex}`);
  // "saudara kandung" only when nothing says otherwise
  return kin.order == null && !sex && (kin.half || kin.one_parent_known) ? word(locale, "siblingAny") + side : base + side;
}

/** The blood word for `up` generations up and `down` down, or "" when Indonesian has no plain word for it. */
function bloodTerm(locale: Locale, kin: Kin, sex: Gender, opts: KinOptions): string {
  const { up, down } = kin;
  if (down === 0) {
    const base = up === 1 ? word(locale, `parent.${sex}`) : up === 2 ? word(locale, `grandparent.${sex}`) : up === 3 ? word(locale, `great.${sex}`) : word(locale, "ancestor");
    return kin.adoptive && up === 1 ? word(locale, "adoptive", { term: base }) : base;
  }
  if (up === 0) {
    if (down === 1) return kin.adoptive ? word(locale, "adoptedChild", { term: word(locale, `child.${sex}`) }) : word(locale, `child.${sex}`);
    return down === 2 ? word(locale, `grandchild.${sex}`) : word(locale, down === 3 ? "greatGrandchild" : "descendant");
  }
  if (up === 1 && down === 1) return siblingTerm(locale, kin, sex);
  if (up === 2 && down === 1) return word(locale, `pibling.${sex}`);
  if (up === 1 && down === 2) return word(locale, `nibling.${sex}`);
  if (up === 3 && down === 1) return word(locale, `grandPibling.${sex}`);
  if (up === 1 && down === 3) return word(locale, `grandNibling.${sex}`);
  if (up === down) return up <= 4 ? word(locale, `cousin${up - 1}`) : "";
  const gap = up - down;
  if (Math.min(up, down) < 2 || Math.abs(gap) > 2) return "";
  const cousin = word(locale, "cousin");
  if (gap > 0) {
    const mid = gap === 1 && kin.side ? ({ father: "M", mother: "F", parent: "" } as const)[kin.side] : sexOf(opts.people?.get(kin.path[gap])?.gender);
    return word(locale, "of", { a: cousin, b: word(locale, `${gap === 1 ? "parent" : "grandparent"}.${mid}`) });
  }
  return word(locale, "of", { a: word(locale, `${gap === -1 ? "child" : "grandchild"}.${locale === "id" ? "" : sex}`), b: cousin });
}

/** A stretch of a longer path as a blood relation of its own (order known only between the two branches). */
const stretch = (kin: Kin, from: number, up: number, down: number): Kin =>
  ({ ...kin, type: "blood", path: kin.path.slice(from, from + up + down + 1), up, down, order: kin.line_order, side: null, half: null, one_parent_known: true, twin: false, adoptive: false });

function affinalTerm(locale: Locale, kin: Kin, sex: Gender, opts: KinOptions): string {
  const at = (i: number) => sexOf(opts.people?.get(kin.path[i])?.gender);
  const side = kin.side ? ({ father: "M", mother: "F", parent: "" } as const)[kin.side] : "";
  switch (kin.signature) {
    case "S U1": return word(locale, `parentInLaw.${sex}`);
    case "D1 S": return word(locale, `childInLaw.${sex}`);
    case "U1 S": {
      if (kin.step) return word(locale, `stepParent.${sex}`);
      const spouse = word(locale, `spouse.${sex}`);
      const past = kin.spouse_status === "divorced" || kin.spouse_status === "ended";
      return word(locale, "of", { a: past ? word(locale, "former", { term: spouse }) : spouse, b: word(locale, `parent.${side}`) });
    }
    case "S D1": return kin.step ? word(locale, `stepChild.${sex}`) : word(locale, "of", { a: word(locale, `child.${locale === "id" ? "" : sex}`), b: word(locale, `spouse.${at(1)}`) });
    case "U1 S D1": return kin.step ? word(locale, `stepSibling.${sex}`) : "";
    case "S S": return kin.overlap_known ? word(locale, "coWife") : "";
    case "U1 D1 S":
    case "S U1 D1": return word(locale, kin.line_order ? `inLaw.${kin.line_order}.${sex}` : `inLaw.${sex}`);
    case "S U1 D1 S": return word(locale, "biras");
    case "D1 S U1": return word(locale, "besan");
    case "D1 U1": return word(locale, "coParent", { term: word(locale, `parent.${sex}`) });
    case "U2 D1 S": return word(locale, `pibling.${sex}`);
  }
  if (kin.hops.filter((h) => h === "S").length !== 1) return "";
  if (kin.hops[0] === "S" && /^U*D*$/.test(kin.hops.slice(1).join(""))) {
    const blood = bloodTerm(locale, stretch(kin, 1, kin.up, kin.down), sex, opts);
    return blood && word(locale, "of", { a: blood, b: word(locale, `spouse.${at(1)}`) });
  }
  if (kin.hops[kin.hops.length - 1] === "S" && /^U*D*$/.test(kin.hops.slice(0, -1).join(""))) {
    const blood = bloodTerm(locale, stretch(kin, 0, kin.up, kin.down), at(kin.path.length - 2), opts);
    return blood && word(locale, "of", { a: word(locale, `spouse.${sex}`), b: blood });
  }
  return "";
}

/** "bibi", "adik perempuan seayah", "istri sepupu": the word that goes before "Anda". "" = there is none to say. */
export function kinTerm(kin: Kin, other: { gender: string }, locale: Locale, opts: KinOptions = {}): string {
  const sex = sexOf(other.gender) || kin.gender;
  if (kin.type === "self" || !kinShown(kin, opts)) return "";
  if (kin.type === "spouse") {
    const spouse = word(locale, `spouse.${sex}`);
    return kin.spouse_status === "divorced" || kin.spouse_status === "ended" ? word(locale, "former", { term: spouse }) : spouse;
  }
  if (kin.type === "asuh") {
    if (kin.asuh === "parent") return word(locale, "asuhParent", { term: word(locale, `parent.${sex}`) });
    return word(locale, kin.asuh === "child" ? "asuhChild" : "asuhSibling");
  }
  return kin.type === "blood" ? bloodTerm(locale, kin, sex, opts) : affinalTerm(locale, kin, sex, opts);
}

/** The short form on a tree card: "Bibi Anda", "Kakak Anda", "Adik Anda" (the sheet says "seayah"); "" when there is
 * nothing to say. */
export function kinCardWord(kin: Kin, other: { gender: string }, locale: Locale, opts: KinOptions = {}): string {
  const term = kinTerm(kin, other, locale, opts);
  if (!term) return "";
  return locale === "id" ? `${capital(term.replace(/ (laki-laki|perempuan|kandung)(?= |$)/, "").replace(/ (seayah|seibu|satu orang tua)$/, ""))} Anda` : `Your ${term.replace(/ \(.*\)$/, "")}`;
}

/** The whole sentence. `otherName` is the name shown for `other`. Never empty. */
export function kinAnswer(kin: Kin, otherName: string, locale: Locale, opts: KinOptions = {}): string {
  if (kin.type === "self") return word(locale, "self");
  if (!kinShown(kin, opts)) return word(locale, "none", { x: otherName });
  const label = kinTerm(kin, { gender: kin.gender }, locale, opts);
  if (label) {
    const far = kin.type === "blood" && (kin.up > 3 || kin.down > 3) && (!kin.up || !kin.down);
    const extra = far ? word(locale, kin.up ? "ancestorN" : "descendantN", { n: kin.up || kin.down }) : "";
    return word(locale, "answer", { x: otherName, label, extra });
  }
  if (kin.type === "blood") return word(locale, "sameAncestor", { x: otherName, name: opts.people?.get(kin.path[kin.up])?.name ?? "…" });
  return word(locale, "byMarriage", { x: otherName });
}

/** The line under the answer: "Adik perempuan dari ayah Anda, Ahmad Rahman.", or null when the path line says enough. */
export function kinDetailLine(kin: Kin, people: KinPeople, locale: Locale, opts: KinOptions = {}): string | null {
  if (!kinShown(kin, opts) || kin.type === "self" || kin.type === "spouse" || kin.type === "asuh") return null;
  const name = (i: number) => people.get(kin.path[i])?.name ?? "";
  const sex = (i: number) => sexOf(people.get(kin.path[i])?.gender);
  const say = (key: string, a: string, b: string, at: number) => capital(word(locale, key, { a, b, name: name(at) }));
  /** kakak / adik / saudara, with "laki-laki"/"perempuan" only when asked; English always says brother or sister. */
  const sibling = (order: Kin["order"], s: Gender, full: boolean) => {
    if (locale === "en") return word(locale, full && order ? `${order}.${s}` : `sibling.${s}`);
    const base = word(locale, order ? `${order}.${s}` : s ? `sibling.${s}` : "siblingAny");
    return full ? base : plain(base);
  };
  const last = kin.path.length - 1;
  if (kin.type === "blood") {
    if (kin.double) return word(locale, "double");
    const { up, down } = kin;
    if (up === 2 && down === 1) return say("detailOf", sibling(kin.line_order, sex(last), true), word(locale, `parent.${sex(1)}`), 1);
    if (up === 3 && down === 1) return say("detailOf", sibling(kin.line_order, sex(last), false), word(locale, `grandparent.${sex(2)}`), 2);
    if (up === 1 && down === 2) return say("detail", word(locale, `child.${sex(last)}`), sibling(kin.line_order, sex(2), false), 2);
    if (up === 1 && down === 3) return say("detail", word(locale, "grandchildOf"), sibling(kin.line_order, sex(2), false), 2);
    if (up === 2 && down === 2) return say("detail", word(locale, `child.${sex(last)}`), word(locale, `pibling.${sex(3)}`), 3);
    return null;
  }
  const spouse = (i: number) => word(locale, `spouse.${sex(i)}`);
  switch (kin.signature) {
    case "U1 S": return kin.step ? say("detailPlain", spouse(2), word(locale, `parent.${sex(1)}`), 1) : null;
    case "U1 D1 S": return say("detailPlain", spouse(3), sibling(kin.line_order, sex(2), false), 2);
    case "S U1 D1": return say("detailOf", sibling(kin.line_order, sex(3), true), spouse(1), 1);
    case "U2 D1 S": return say("detailPlain", spouse(4), word(locale, `pibling.${sex(3)}`), 3);
    case "D1 S": return say("detailPlain", spouse(2), word(locale, "child."), 1);
    case "D1 U1": return capital(word(locale, "detailCoParent", { a: word(locale, `parent.${sex(2)}`), name: name(1) }));
    case "D1 S U1": return say("detailOf", word(locale, `parent.${sex(3)}`), word(locale, `childInLaw.${locale === "id" ? "" : sex(2)}`), 2);
    case "S S": return word(locale, kin.overlap_known && sex(1) === "M" ? "detailCoWife" : "detailSharedSpouse", { name: name(1) });
  }
  return null;
}

const CALL: Record<string, string[]> = {
  "parent.M": ["Ayah", "Bapak"], "parent.F": ["Ibu"], "grandparent.M": ["Kakek"], "grandparent.F": ["Nenek"],
  "great.M": ["Buyut"], "great.F": ["Buyut"], "great.": ["Buyut"], "pibling.M": ["Om", "Paman"], "pibling.F": ["Tante", "Bibi"],
  "older.M": ["Kak", "Abang"], "older.F": ["Kak"], "younger.M": ["Dik"], "younger.F": ["Dik"], "younger.": ["Dik"],
  "grandchild.M": ["Cucu"], "grandchild.F": ["Cucu"], "grandchild.": ["Cucu"],
  "greatGrandchild.M": ["Cicit"], "greatGrandchild.F": ["Cicit"], "greatGrandchild.": ["Cicit"],
};
/** What the family usually says ("Tante, Bibi" once joined). Only the general Indonesian set ships (DECISIONS §10
 * #17): trees in a regional style get nothing until a native speaker has checked their words. Also nothing when the
 * label already says it. */
export function kinCallTerms(kin: Kin, other: { gender: string }, style: KinshipStyleCode, locale: Locale, opts: KinOptions = {}): string[] {
  if (style !== "umum" || !kinShown(kin, opts)) return [];
  const sex = sexOf(other.gender) || kin.gender;
  const { up, down } = kin;
  const slot =
    kin.signature === "U2 D1 S" ? "pibling"
    : kin.type !== "blood" ? null
    : down === 0 ? [null, "parent", "grandparent", "great"][up] ?? null
    : up === 0 ? [null, null, "grandchild", "greatGrandchild"][down] ?? null
    : up === 2 && down === 1 ? "pibling"
    : up === 1 && down === 1 ? kin.order
    : null;
  const terms = (slot && CALL[`${slot}.${sex}`]) || [];
  const said = new Set(kinTerm(kin, other, "id", opts).split(" "));
  return locale === "id" && terms.every((t) => said.has(t.toLowerCase())) ? [] : terms;
}

/** "ayah Anda, Ahmad Rahman" → "ayahnya, H. Bapak Rahman" → …: one step per person after "Anda". Over seven steps the
 * middle is one step with id null and text "…". */
export function kinPathSteps(kin: Kin, people: KinPeople, locale: Locale): { id: number | null; text: string }[] {
  const steps = kin.hops.map((hop: KinHop, i) => {
    const id = kin.path[i + 1];
    const base = word(locale, `hop.${hop.replace("R", "")}.${sexOf(people.get(id)?.gender)}`);
    const said = locale === "id" ? (i ? `${base}nya` : base.replace(/^putr[ai]$/, "anak")) : base;
    return { id: id as number | null, text: word(locale, i ? "path.next" : "path.first", { word: said, name: people.get(id)?.name ?? "" }) };
  });
  return steps.length <= 7 ? steps : [...steps.slice(0, 3), { id: null, text: "…" }, ...steps.slice(-3)];
}
