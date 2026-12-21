export type QuickGender = "" | "male" | "female";

export interface QuickName {
  /** The name as typed, a typed "Alm."/"Almh." kept (DECISIONS §11.18); gender markers and "†" taken out. */
  name: string;
  /** The name without the typed word that says "wafat". */
  bare: string;
  /** What was typed before or after the name that says "wafat" ("Alm.", "Almh.", "Almarhum", "(almh)"); "" when none. */
  prefix: string;
  gender: QuickGender;
  deceased: boolean;
}

const MALE = new Set(["l", "lk", "laki", "lakilaki", "pria", "cowok"]);
const FEMALE = new Set(["p", "pr", "pere", "perempuan", "wanita", "cewek"]);
const WOMAN = /^(almarhumah|almh)$/i;

/**
 * One typed line of "Tambah anak", with the shorthand families use:
 *   "Ahmad L", "Siti (P)", "Budi - laki-laki"  → gender
 *   "Alm. Ahmad", "Almh. Siti", "Ahmad †"      → sudah wafat (Almh. is a woman)
 * Only a marker set apart at the end (or Alm./† at the start) counts, so a
 * name that merely contains these letters is left alone. The app never adds
 * or removes "Alm.": a typed one stays in `name`; `bare` is the name without it.
 */
export function parseQuickName(line: string): QuickName {
  let s = line.trim();
  let lead = "";
  let trail = "";
  let prefix = "";
  let almGender: QuickGender = "";
  let deceased = false;

  // Alm. / Almh. / Almarhum(ah) / † at the start.
  const alm = s.match(/^(?:(\(?\s*(almarhumah|almarhum|almh|alm)\s*\.?\s*\)?)\s+|†\s*)/i);
  if (alm) {
    deceased = true;
    if (alm[2]) {
      prefix = alm[1];
      lead = alm[0];
      almGender = WOMAN.test(alm[2]) ? "female" : "male";
    }
    s = s.slice(alm[0].length).trim();
  }
  // † or (alm) at the end.
  const almEnd = s.match(/\s*(?:†|(\(\s*(almarhumah|almarhum|almh|alm)\.?\s*\)))$/i);
  if (almEnd && almEnd.index! > 0) {
    deceased = true;
    if (almEnd[2]) {
      if (!prefix) prefix = almEnd[1];
      trail = almEnd[0];
      if (!almGender) almGender = WOMAN.test(almEnd[2]) ? "female" : "male";
    }
    s = s.slice(0, almEnd.index).trim();
  }
  // Gender marker at the end: "(L)", "- P", ", laki-laki", " L". An explicit marker wins over Alm./Almh.
  let gender: QuickGender = "";
  const end = s.match(/(?:\s*[-,/]\s*|\s*\(\s*|\s+)([a-z-]+)\s*\)?$/i);
  if (end && end.index! > 0) {
    const word = end[1].toLowerCase().replace(/-/g, "");
    if (MALE.has(word)) gender = "male";
    else if (FEMALE.has(word)) gender = "female";
    if (MALE.has(word) || FEMALE.has(word)) s = s.slice(0, end.index).trim();
  }
  const bare = s.replace(/[\s,-]+$/, "").trim();
  const name = bare ? `${lead}${bare}${trail}` : bare;
  return { name, bare, prefix, gender: gender || almGender, deceased };
}
