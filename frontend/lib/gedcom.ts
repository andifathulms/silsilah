// lib/gedcom.ts: what the "Impor & ekspor" dialog reads from a GEDCOM file before sending it (08 Task 5). Pure.

/** How many people a GEDCOM file holds (records "0 @I1@ INDI"). */
export function countGedcomPeople(text: string): number {
  return (text.match(/^\s*0 @[^@]+@ INDI\s*$/gm) ?? []).length;
}

/** "keluarga_rahman-2024.ged" -> "keluarga rahman 2024"; "" when nothing is left. */
export function treeNameFromFile(fileName: string): string {
  return fileName.replace(/\.[^.]*$/, "").replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 200);
}
