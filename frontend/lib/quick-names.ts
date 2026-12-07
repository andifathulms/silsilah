export type QuickGender = "" | "male" | "female";

export interface QuickName {
  name: string;
  gender: QuickGender;
  deceased: boolean;
}

const MALE = new Set(["l", "lk", "laki", "lakilaki", "pria", "cowok"]);
const FEMALE = new Set(["p", "pr", "pere", "perempuan", "wanita", "cewek"]);

/**
 * One typed line of "Tambah anak", with the shorthand families use:
 *   "Ahmad L", "Siti (P)", "Budi - laki-laki"  → gender
 *   "Alm. Ahmad", "Almh. Siti", "Ahmad †"      → sudah wafat (Almh. is a woman)
 * Only a marker set apart at the end (or Alm./† at the start) counts, so a
 * name that merely contains these letters is left alone.
 */
export function parseQuickName(line: string): QuickName {
  let s = line.trim();
  let gender: QuickGender = "";
  let deceased = false;

  // Alm. / Almh. / Almarhum(ah) / † at the start.
  const alm = s.match(/^(?:\(?\s*(almarhumah|almarhum|almh|alm)\s*\.?\s*\)?\s+|†\s*)/i);
  if (alm) {
    deceased = true;
    if (alm[1] && /^(almarhumah|almh)$/i.test(alm[1])) gender = "female";
    s = s.slice(alm[0].length).trim();
  }
  // † or (alm) at the end.
  const almEnd = s.match(/\s*(?:†|\(\s*(almarhumah|almarhum|almh|alm)\.?\s*\))$/i);
  if (almEnd && almEnd.index! > 0) {
    deceased = true;
    if (almEnd[1] && /^(almarhumah|almh)$/i.test(almEnd[1])) gender = "female";
    s = s.slice(0, almEnd.index).trim();
  }
  // Gender marker at the end: "(L)", "- P", ", laki-laki", " L".
  const end = s.match(/(?:\s*[-,/]\s*|\s*\(\s*|\s+)([a-z-]+)\s*\)?$/i);
  if (end && end.index! > 0) {
    const word = end[1].toLowerCase().replace(/-/g, "");
    if (MALE.has(word)) gender = "male";
    else if (FEMALE.has(word)) gender = "female";
    if (MALE.has(word) || FEMALE.has(word)) s = s.slice(0, end.index).trim();
  }
  return { name: s.replace(/[\s,-]+$/, "").trim(), gender, deceased };
}
