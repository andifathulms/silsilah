/** Data gates of DECISIONS §11.3 item 7: a mark draws, and its legend row shows, only after its K commit ships.
 * Phase 08 sets each to true (asuh after K4, kembar after K14 + K15, placeholderPerson after K17). The divorce
 * mark has no gate (K2 shipped in phase 01). Phase 05 adds `kinAffinal`. */
export const GATES = {
  asuh: false,
  kembar: false,
  placeholderPerson: false,
  kinAffinal: false, // in-law, step and asuh words on share and landing (phase 08, K16)
};
