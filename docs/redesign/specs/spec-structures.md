# Silsilah: family structures, drawing rules and kinship labels (spec-structures)

> Binding order: DECISIONS.md (including §11) wins over this file. Headings marked [VOID → DECISIONS §x] are replaced.

Round 2 (decide). Owner of: what the tree draws for every family structure, the visual vocabulary of lines,
badges and node states, the layout rules the engine (`docs/redesign/reference/engine/`) implements, the Indonesian kinship
labels, and the structure test plan. The editor spec (`spec-editor.md`) owns the flows that create this
data; the share spec owns the share variant. §2 below binds only where DECISIONS.md §8 is silent (DECISIONS.md
§11.1 lists the voided parts).

Sources: `docs/redesign/audit/tree.md` §0, §3, §5; `docs/redesign/audit/model.md` §0, §2, §3, §4.3; `docs/redesign/audit/capture-structures.md`
§0, §4, §8; harness `S/harness/` (`lib.mjs` Fam DSL, `scenarios.mjs`, `threemar.mjs`, `converge.mjs`,
`big.mjs`); backend kinship code verified in `backend/people/relationship_utils.py`,
`backend/people/models.py:116-146`, `frontend/lib/kinship.ts`, `frontend/lib/share-family.ts:55-91`,
`frontend/lib/i18n.tsx:1019,1026,1206-1225`.

Conventions in this file
- Views: **G** = Garis keturunan (default; the main line, married-in families folded to "+N"), **S** =
  Semua (whole tree; also the print poster), **K** = Keturunan (descendants of one person), **L** = Leluhur
  (pedigree of one person). "G/S" = drawn the same in both.
- Geometry in world px at k = 1 (current card 184 x 64, `NODE_W`/`NODE_H`; if DECISIONS changes the card,
  every number below that is a multiple of a card stays proportional, gaps stay as written).
- Visual values are tokens (`--line-descent`, `--line-couple`, `--accent-fill`, `--dur-move`,
  `--ease-enter` ...); DECISIONS.md fixes their values. Token list in §2.3.
- Layout rule ids **L1-L42** are in §3, visual ids **V1-V26** in §2, kinship ids **K1-K40** in §4, test
  invariants **T1-T30** in §5. Catalogue rows cite them. Structure ids have two digits (**S01-S36**);
  schema flags have one digit (**S1-S5**).
- Schema flags reuse the model audit ids: **S1** marriage date precision, **S2** `nonbio_kind`
  ("" / adopted / raised), **S3** `Person.is_placeholder`, **S4** `Person.twin_group`, **S5**
  `Relationship.rank_a/rank_b` (optional), **D1** `GET /people/{id}/family/` (= editor BE-1, BE-2, BE-8,
  BE-7, BE-3). No `father`/`mother` fields, nothing derived is stored (CLAUDE.md).

## 0. The model the drawing is built on (read first)

1. **Union** = the thing children hang from. Three kinds, all derived on read, never stored:
   `marriage` (a spouse edge), `coparent` (two people who share >= 1 child and have no spouse edge),
   `single` (one recorded parent). Every union has one **union point** (UP): where its stem starts.
2. **Primary parents** of a child (L10): the union the child is drawn under. Biological edges by default;
   adoptive edges when the child is adopted (`nonbio_kind` adopted or legacy ""), together with a
   biological parent who is married to an adoptive parent (step-parent adoption); raised (`raised`)
   edges are never primary while a biological parent is recorded. At most 2 primary parents.
3. **Secondary parents** = every other parent edge. Never a second stem. Drawn as a **reference chip**
   (V15) on the child card and, in S, a reference stub at the secondary union.
4. **Block** = people who must stand side by side in one row: a person and all their spouses (and those
   spouses' other spouses, transitively = a chain). Hubs (>= 2 spouses) use the hub order L4-L8.
5. **Generation** (row) comes from a solver (L20-L24), not from ids or input order.
6. **Dashed means one thing only: "not real yet"** (pending proposal ghost, empty placeholder slot,
   unknown-parent stub). Deceased, adopted, foster, ended marriages are never dashed (V-table).
7. Everything is deterministic: the same data in any input order gives the same pixels (T18).

## 1. Catalogue (36 structures)

Row format: **Contoh** (fictional seeded example) · **Data** (edges/fields; schema flag) · **G/S** · **K** ·
**L** · **Label** (panel + kinship, Indonesian) · **Salah kini** (what is wrong today, cited) · **Fixture**
(Fam DSL; existing scenario id or new code; DSL additions in 1.37) · **Inv** (invariants beyond the global
T1-T12, which apply to every fixture).

### S01 · Pasangan monogami dan anak · Monogamous couple with children
- Contoh: Darmo & Siti, anak Ahmad, Dewi, Bayu; Ahmad & Nur punya Rizki, Salsa.
- Data: 1 spouse edge; 2 parent_child edges per child (bio); optional `birth_order`. No schema change.
- G/S: one block [Darmo | Siti] (husband left, L2), couple line V2 in a 24 px gap (L1), stem from the
  gap middle (UP), bar over these children only, drops in birth order (L30). Couple centred over the
  children (tidy, L26).
- K: same block with the selected person's spouse; children below.
- L: father left, mother right; same sides as G (L2), so positions agree between views.
- Label: anak "anak ke-1 dari 3 bersaudara"; siblings "kakak"/"adik" (K3); spouses "suami"/"istri".
- Salah kini: sides follow alphabetical input order ("Bu Harjo | Pak Harjo", capture §4.1); both spouses
  carry a fold toggle; handles cover the bar (capture §4.1, `globals.css:2388`); panel lists children
  alphabetically (capture §4.13).
- Fixture: `01-monogamous`.
- Inv: husband x < wife x in G, S, K and L; one fold control per union (T21).

### S02 · Cerai lalu menikah lagi, keduanya punya anak · Divorce, both ex-spouses remarry (blended)
- Contoh: Ahmad & Nadia (1985-1995, cerai) punya Budi, Citra; Ahmad & Rina (1997-) punya Eka; Nadia &
  Surya (1996-) punya Fani, Gilang; Surya & Lestari (1988-1994, cerai) punya Hadi.
- Data: 4 spouse edges, `end_reason="divorce"` + `end_date` on two; children with their real 2 parents.
  S1 (precision) helps order. Backend must keep `end_reason` on create/revert (model B2).
- G/S: chain block; the path order is forced, only its orientation is chosen (L7: the line member
  Ahmad's first marriage on the left): `Lestari | Surya | Nadia | Ahmad | Rina`, order badges (V5) on
  every couple of a hub (Ahmad 1, 2; Nadia 1, 2; Surya 1, 2: each union shows the number from the hub
  it belongs to, see L8). Divorce couples drawn V3 ("//" break). Union gaps stretch (L9) so each
  union's stem sits over its own children: no stacked bars, no bar over a half-sibling.
- K (Ahmad): Nadia | Ahmad | Rina, Surya and Lestari hidden; Nadia gets "+3" badge (Fani, Gilang, Surya).
- L (Budi): Ahmad left, Nadia right; nothing about Rina/Surya.
- Label: Budi→Eka "adik seayah"; Budi→Fani "adik seibu"; Budi→Surya "ayah tiri"; Budi→Rina "ibu
  tiri"; Eka→Nadia "mantan istri ayah" (K15: divorced before Eka's birth), so Eka→Fani "tidak ada
  hubungan darah" (no step link); spouse rows "Nadia · istri ke-1 · 1985-1995 · bercerai".
- Salah kini: harness 03 "bars-stacked" x2 and "bar-over-unrelated" (Eka's bar over Citra) (tree.md §3.3);
  divorce drawn like a current marriage (capture §4.3); Ani's husbands reversed between S and K (capture
  §4.3); tree opens on the ex-wife's line because `pickRoot` counts spouses' descendants
  (`lineage.ts:58-80`); half-siblings labelled "tiri" (`i18n.tsx:1019,1026`).
- Fixture: `03-divorce-both-remarry`.
- Inv: 0 bars-stacked, 0 bar-over-unrelated; default root = Darmo (L35); couple Ahmad–Nadia has V3;
  Ahmad's badges read 1 (Nadia) and 2 (Rina).

### S03 · Menikah lagi setelah pasangan wafat · Remarriage after a spouse died (widower, widow)
- Contoh: Ahmad & Sri (wafat 1990) punya Budi, Citra; Ahmad & Wati (1992-) punya Eka, Fajar. Janda:
  Fatimah & Umar (wafat 1949) punya Yusuf; Fatimah & Abdullah punya Hasan.
- Data: spouse(Ahmad, Sri, end_reason="death", end_date=Sri.death_date); spouse(Ahmad, Wati). End
  reason may be derived (D4) when absent: spouse deceased and no divorce = ended by death.
- G/S: hub L4: Sri ① | Ahmad | Wati ② (earlier left). Couple Ahmad–Sri drawn V4 (ended by death); Sri's
  card V12 (deceased). Two stems, two bars, each under its own gap.
- K: same.
- L: each child shows only its own 2 parents.
- Label: Budi→Eka "adik seayah"; Budi→Wati "ibu tiri"; Eka→Sri "istri pertama ayah" (K15; not "ibu
  tiri" because Sri died before Eka was born); spouse row "Sri · istri ke-1 · 1984-1990 · ditinggal wafat".
- Salah kini: ended marriage identical to current (capture §4.2); on selecting Ahmad both bars turn green
  on one y and handles cover the gap, so two families read as one (capture §0.7); panel chip loses the
  name "U ke-1 · 1946-1949 · cerai mati" (capture §0.8); "Saran hubungan" offers Sri as parent of Wati's
  children (model §2.2 b); `end_reason` dropped on create (`proposals/services.py:372-380`).
- Fixture: `02-widower-remarries` + new widow variant:
  `const fa=f.p("Fatimah","female",{born:"1928-01-01"}); const um=f.p("Umar","male",{born:"1922-01-01",died:"1949-01-01"}); const ab=f.p("Abdullah","male",{born:"1920-01-01"}); f.marry(fa,um,{start:"1945-01-01",end:"1949-01-01",reason:"death"}); f.marry(fa,ab,{start:"1952-01-01"}); f.kid([um,fa],"Yusuf","male",{born:"1947-01-01"}); f.kid([ab,fa],"Hasan","male",{born:"1954-01-01"});`
- Inv: Umar left of Fatimah, Abdullah right; selection highlights only the selected union's connector
  (T23).

### S04 · Tiga pernikahan berurutan · Three sequential marriages
- Contoh: Pak Darmo & Sri (1955-1960, wafat), Tini (1962-1970, wafat), Yati (1972-).
- Data: 3 spouse edges, 2 ended by death. S1 for "sekitar 1960".
- G/S: hub L4-L6: Sri ① | Darmo | Tini ② | Yati ③. Darmo–Yati is not adjacent: drawn as an **over-arc**
  (L6) from Darmo's top edge through couple lane 1 above Tini, down the 48 px gap Tini|Yati to the union
  badge ③, short couple line to Yati; Yati's children's stem continues straight down from badge ③.
- K: same block.
- L: unchanged (2 parents per child).
- Label: "Yati · istri ke-3 · menikah 1972"; Anak Sri → Anak Yati 1 "adik seayah".
- Salah kini: harness 02b "Darmo–Yati runs behind Tini (alm.)"; "[Darmo + Yati]: stem drops from under
  Tini (alm.)" (tree.md §3.2; `orderMembers` `tree-layout.ts:173-195`, stem `:527-533`).
- Fixture: `threemar.mjs` (02b), copy into scenarios as `02b-three-sequential`.
- Inv: no couple segment intersects a card (T5); Yati's children's stem x is in gap Tini|Yati (T6).

### S05 · Poligami, 2 istri · Polygamy, two concurrent wives
- Contoh: Haji Umar & Aminah (1955-) punya Abdul, Aisyah; Haji Umar & Khadijah (1960-) punya Kamal, Kartini.
- Data: 2 open spouse edges; "concurrent" is derived (D4), never stored.
- G/S: Aminah ① | Umar | Khadijah ②, both couples adjacent, badges 1 and 2 (V5). No word "poligami"
  anywhere on the canvas.
- K: same. L: per child.
- Label: spouse rows "Aminah · istri ke-1 · menikah 1955", "Khadijah · istri ke-2 · menikah 1960";
  Abdul→Kamal "adik seayah"; Abdul→Khadijah "ibu tiri" (K14: father's other wife).
- Salah kini: renders right (harness 04b {}); editor pre-ticks both wives as co-parents
  (`AddRelativeForm.tsx:70`), producing 3-parent children (harness 04c); position "anak ke-4 dari 4"
  counts full siblings only (`share-family.ts:80-91`, B8).
- Fixture: `04b-polygamy-2-wives`; `04c` must now render the 3-parent child as union [Umar, Aminah]
  + a secondary chip for Khadijah (L11) and the editor must flag it.
- Inv: 04c: no family with > 2 parents (T7), Kamal under exactly one union.

### S06 · Poligami, 3 istri · Polygamy, three concurrent wives
- Contoh: Abdullah & Siti Aminah ①, Fatimah ②, Khadijah ③ (Uji 1); each wife has children.
- Data: 3 open spouse edges. Fatimah also has an ended earlier marriage (Umar, death) = secondary hub.
- G/S: secondary hub goes to the end slot on the side of her other marriage (L5): Umar | Fatimah ② |
  Abdullah | Siti Aminah ① | Khadijah ③; Abdullah–Khadijah over-arc lane 1 above Siti Aminah. Each
  wife's children under her own union point; Yusuf (Umar+Fatimah) under gap Umar|Fatimah.
- K (Abdullah): Fatimah ② | Abdullah | Siti Aminah ① | Khadijah ③; Umar hidden, Fatimah "+1".
- L: per child.
- Label: "Khadijah · istri ke-3"; Yusuf→Abdullah "ayah tiri"; Zainab→Ali "adik" (full); Zainab→Hasan
  "kakak/adik seayah".
- Salah kini: capture §0.1 FAIL: line Abdullah = Khadijah (410 px) runs behind Fatimah and Umar; the
  stem for Zainab, Ali, Ibrahim starts at the Fatimah–Umar junction (x 959.75), so they read as Umar's
  children (screenshot `02-garis-zoom-polygamy-row.png`).
- Fixture (new `04d-polygamy-3-wives`):
  `const ab=f.p("Abdullah","male",{born:"1920-01-01"}); const sa=f.p("Siti Aminah","female",{born:"1925-01-01"}); const fa=f.p("Fatimah","female",{born:"1928-01-01"}); const kh=f.p("Khadijah","female",{born:"1935-01-01"}); const um=f.p("Umar","male",{born:"1922-01-01",died:"1949-01-01"}); f.marry(ab,sa,{start:"1946-01-01"}); f.marry(ab,fa,{start:"1952-01-01"}); f.marry(ab,kh,{start:"1956-01-01"}); f.marry(um,fa,{start:"1945-01-01",end:"1949-01-01",reason:"death"}); f.kid([ab,sa],"Hasan","male",{born:"1947-01-01"}); f.kid([um,fa],"Yusuf","male",{born:"1947-06-01"}); f.kid([ab,fa],"Hafsah","female",{born:"1953-01-01"}); f.kid([ab,kh],"Zainab","female",{born:"1958-01-01"}); f.kid([ab,kh],"Ali","male",{born:"1960-01-01"}); f.kid([ab,kh],"Ibrahim","male",{born:"1963-01-01"});`
- Inv: Umar never between two co-wives (T8); 0 couple-line-behind-cards; Zainab's drop origin = badge ③.

### S07 · Poligami, 4 istri + suami terdahulu seorang istri · Polygamy, four wives + a wife's earlier husband
- Contoh: Haji Umar & Aminah ① (1955), Khadijah ② (1960), Fatimah ③ (1965), Zainab ④ (1970); Khadijah
  was married to Salim (1954-1958, wafat), son Rahmat. Umar's sister Halimah.
- Data: 4 open spouse edges + 1 ended. Optional S5 ranks when no dates.
- G/S: L5: Khadijah's other marriage is earlier → left end: Salim | Khadijah ② | Umar | Aminah ① |
  Fatimah ③ | Zainab ④. Over-arcs: Umar→Fatimah lane 1 (above Aminah), Umar→Zainab lane 2 (above
  Aminah, Fatimah); arcs nest, never cross (L6). Halimah stands right of Zainab (sibling order; the
  Ismail bar may pass over Umar's wives = child's spouses, allowed).
- K (Umar): Khadijah | Umar | Aminah | Fatimah | Zainab, Salim hidden, Khadijah "+2".
- L: per child; Rahmat: Salim left, Khadijah right.
- Label: Rahmat→Umar "ayah tiri"; Rahmat→Kamal "adik seibu"; Abdul→Zainab "ibu tiri".
- Salah kini: harness 04: "line Haji Umar–Fatimah runs behind Aminah", "Haji Umar–Zainab runs behind
  Aminah, Fatimah", "[Haji Umar + Fatimah]: stem drops from under Aminah", "children centred 440px away"
  (tree.md §3.4; screenshot `04-polygamy-4-wives-all.png`).
- Fixture: `04-polygamy-4-wives`; plus undated variant `04e` (same, all `start` removed) to test D4
  fallback order (earliest child's birth).
- Inv: 0 couple-line-behind-cards, 0 stem-from-nonparent, 0 children-far-from-parents; arcs per side
  <= 2 lanes; badge numbers = D4 order.

### S08 · Janda menikah lagi membawa anak (anak tiri) · Widow remarries with her children
- Contoh: Sari & Hendro (wafat 1998) punya Tika, Tegar; Sari menikah Bowo (2000) punya Umi.
- Data: spouse(Sari, Hendro, death), spouse(Sari, Bowo); Tika and Tegar have edges to Sari + Hendro
  only. Step relations derived (D1), never stored; no edge Bowo→Tika.
- G/S: Hendro ① | Sari | Bowo ②; Tika, Tegar under gap Hendro|Sari, Umi under Sari|Bowo.
- K (Bowo): Bowo's block shows Sari; Tika/Tegar appear only under Hendro+Sari (Bowo's K hides them:
  they are not his descendants) with a "+2" on Sari.
- L (Tika): Hendro left, Sari right.
- Label: Tika→Bowo "ayah tiri"; Bowo→Tika "anak tiri"; Tika→Umi "adik seibu"; panel section "Anak
  tiri" under Bowo (K16).
- Salah kini: step relations not derived ("tidak berhubungan darah langsung", model §2.12); "Saran
  hubungan" proposes "Tambahkan Bowo sebagai orang tua" (B10, capture §4.12).
- Fixture (new `12b-widow-with-children`):
  `const [h,w]=founders(f); const sari=f.kid([h,w],"Sari","female",{born:"1972-01-01"}); const he=f.p("Hendro","male",{born:"1968-01-01",died:"1998-01-01"}); const bo=f.p("Bowo","male",{born:"1970-01-01"}); f.marry(sari,he,{start:"1992-01-01",end:"1998-01-01",reason:"death"}); f.marry(sari,bo,{start:"2000-01-01"}); f.kid([he,sari],"Tika","female",{born:"1993-01-01"}); f.kid([he,sari],"Tegar","male",{born:"1996-01-01"}); f.kid([sari,bo],"Umi","female",{born:"2001-01-01"});`
- Inv: no line Bowo→Tika; suggestions never offer Bowo as Tika's parent (editor test).

### S09 · Anak tiri, orang tua lain tak tercatat · Step-child, other parent unrecorded
- Contoh: Ahmad & Rina (1995-); Gita (1988) anak Rina dari ayah yang tidak tercatat; Eka, Fani anak bersama.
- Data: Gita has 1 parent edge (Rina). No schema change; S3 placeholder optional ("Ayah Gita").
- G/S: Rina's `single` union: stem from Rina's card bottom, offset 40 px to her outer side (L13), with
  the unknown-parent stub V14; Eka and Fani from the Ahmad|Rina gap. Gita stands left of Eka (birth
  order, L30) but in her own family group (FAMILY_GAP 64 between groups).
- K (Ahmad): Gita not shown; Rina "+1".
- L (Gita): Rina right, "Ayah belum diisi" placeholder left (V13).
- Label: Gita→Ahmad "ayah tiri"; Gita→Eka "adik seibu"; Ahmad→Gita "anak tiri".
- Salah kini: no step derivation; a casual reader takes Gita as Ahmad's (two stems 99 px apart, tree.md
  §3.8/§3.12); no unknown-parent stub outside L (capture §4.8).
- Fixture: `12-step-child`.
- Inv: Gita's drop origin is on Rina's card bottom, x outside the couple gap by >= 24 px (T6).

### S10 · Turun ranjang (duda menikahi adik almarhumah) · Widower marries his late wife's sister
- Contoh: Karta & Sri (1972-1979, wafat) punya Agus, Bunga; Karta & Ani (adik Sri, 1981-) punya Cahya,
  Dimas. Sri, Tono, Ani anak Mbah Wiro & Mbah Sumi.
- Data: as S03 + both wives children of one union. No schema change.
- G (root Mbah Wiro): Sri ① | Karta | Ani ②; Karta's family "+N" badge. Sisters' order: Sri, Tono, Ani
  is impossible while Sri and Ani flank Karta; L31 junction exception: Tono stands left of Sri, the bar
  never passes over Karta's card centre except as "child's spouse" (allowed), the panel keeps true order.
- S: two founder families (Joyo, Wiro) joined by one block: per-component tidy + satellite (L27): Wiro
  family on the side of the wives, Joyo family on Karta's side; 0 drop-crosses-bar.
- K (Karta): Sri | Karta | Ani with 4 children.
- L (Cahya): Karta + Ani, Ani's parents Wiro + Sumi; (Agus): Karta + Sri, Sri's parents Wiro + Sumi
  (no collapse within one pedigree).
- Label: Agus→Ani "ibu tiri · juga bibi (adik ibu)" (K36 alternatives); Agus→Cahya "adik seayah · juga
  sepupu"; Karta→Ani "istri ke-2"; panel note "Sri dan Ani bersaudara" is not shown (follows from data).
- Salah kini: harness 05: "drop [Wiro+Sumi]→Ani crosses the sibling bar of [Joyo+Painem]", "Tono stands
  between these siblings", birth-order break (tree.md §3.5); panel "Tambahkan Sri sebagai orang tua"
  for Yanti born after Sri's death (capture §4.5); "Agung tiri, Wati tiri" (capture §4.5).
- Fixture: `05-turun-ranjang`.
- Inv: 0 drop-crosses-bar in S; birth-order violations only of kind "junction" (T16).

### S11 · Janda menikahi adik/kakak almarhum suami (levirat) · Widow marries her late husband's brother
- Contoh: Wulan & Joko (wafat 1985) punya Rani; Wulan menikah Slamet, kakak Joko (1987-), punya Sinta.
  Some regions call this "turun ranjang" too, or "ganti tikar" (wording to verify with native speakers;
  the app never names the custom on the canvas).
- Data: Joko and Slamet children of one union; spouse(Wulan, Joko, death), spouse(Wulan, Slamet).
- G/S: Wulan is the hub (married-in, two husbands who are brothers): Joko ① | Wulan | Slamet ②.
  Brothers' birth order (Slamet elder) is broken for the junction (L31). The father's bar spans
  Joko..Slamet passing over Wulan (child's spouse, allowed). One block, no arcs.
- K (Slamet): [Wulan | Slamet] and Sinta; Joko and Rani are not Slamet's descendants, so Wulan
  carries "+2".
- L (Rani): Joko + Wulan; Joko's parents. (Sinta): Slamet + Wulan; same grandparents.
- Label: Rani→Slamet "ayah tiri · juga paman (kakak ayah)", jawa "Pakde"; Rani→Sinta "adik seibu ·
  juga sepupu".
- Salah kini: not seeded; would hit the same alignment as S10 (tree.md §3.5).
- Fixture (new `05b-levirate`):
  `const [g1,g2]=founders(f,"Mbah Karso","Mbah Sarni"); const sl=f.kid([g1,g2],"Slamet","male",{born:"1955-01-01"}); const jo=f.kid([g1,g2],"Joko","male",{born:"1958-01-01",died:"1985-01-01"}); const wu=f.p("Wulan","female",{born:"1960-01-01"}); f.marry(wu,jo,{start:"1980-01-01",end:"1985-01-01",reason:"death"}); f.marry(wu,sl,{start:"1987-01-01"}); f.kid([jo,wu],"Rani","female",{born:"1982-01-01"}); f.kid([sl,wu],"Sinta","female",{born:"1989-01-01"});`
- Inv: 1 block [Joko, Wulan, Slamet]; 0 couple-line-behind-cards; Rani's label carries 2 relations.

### S12 · Kakak beradik menikahi kakak beradik · Two brothers marry two sisters
- Contoh: Andi & Dina, Bambang & Eva (anak Pak Hadi; anak Pak Rusli); Cahyo, Fitri tidak menikah.
- Data: 2 spouse edges between two founder families. No schema change.
- G (root Pak Hadi): Dina and Eva carry "+N" badges; clean.
- S: target row `Cahyo | Andi = Dina | Bambang = Eva | Fitri` (husband left, sisters' family on the
  right); inherent minimum 1 crossing (Hadi's drop to Bambang crosses Rusli's bar), drawn with a hop
  (V21); bars in separate lanes >= 20 px apart (L29); Cahyo's position breaks Hadi birth order (junction
  exception, L31).
- K (Andi): Andi = Dina and children.
- L (Gani): Andi + Dina, Hadi above Andi, Rusli above Dina.
- Label: Gani→Indra "sepupu (dari dua pihak)" (K36: two paths); Andi→Eva "adik ipar" (wife's younger
  sister, K22); Andi→Bambang "adik · juga biras" (K24); Pak Hadi→Pak Rusli "besan" (K25).
- Salah kini: harness 06: "stem of [Pak Hadi+Bu Hadi] crosses the sibling bar of [Pak Rusli+Bu Rusli]",
  drops of Dina and Eva cross Hadi's bar, Fitri placed first (tree.md §3.6); Uji 3: bars run 14 px apart
  for 500 px (capture §0.4, `04-semua-zoom-crossing-bars.png`); in-law terms return "unrelated" (model §2.6).
- Fixture: `06-brothers-marry-sisters`.
- Inv: crossings <= 1 and every crossing hopped (T14); no two bars of different families closer than 20 px.

### S13 · Pernikahan sepupu sekali · First-cousin marriage (all three views)
- Contoh: Ali (anak Slamet & Wulan) menikah Bunga (anak Sumarni & Harjo); Slamet dan Sumarni anak Mbah
  Kakung & Mbah Putri. Anak: Cinta, Dafa.
- Data: ordinary edges; must stay allowed (no rule against it). No schema change.
- G (root Mbah Kakung): both Ali and Bunga are in the line; L28 flips the couple so each faces their own
  family: `Arif | Ali = Bunga | Bayu` (Ali left keeps husband-left). Cinta, Dafa under the Ali|Bunga gap.
  Birth order of Slamet's children (Ali 1985, Arif 1987) breaks for the junction (L31).
- S: identical to G (no in-law family outside the line).
- K (Mbah Kakung): same as G.
- L (Cinta): Ali left, Bunga right; Slamet + Wulan above Ali; Sumarni + Harjo above Bunga; Mbah Kakung +
  Mbah Putri drawn **once**, above Slamet (first occurrence in father-side-first DFS, L37); above Sumarni
  a **reference card** (V16) "Mbah Kakung & Mbah Putri · sudah tampil di atas Slamet" with ↗; the stem
  from Sumarni goes up into the reference card, never into empty space.
- Label: Cinta→Mbah Kakung "buyut" (K27, up 3 by both paths; reported once, the two equal-length paths
  are not "alternatives"). Ali→Bunga "istri · juga sepupu" (K36: spouse never hides blood). Cinta→Sumarni
  "nenek · juga bibi ayah" (K36).
- Salah kini: harness 15 S: bars cross in an X, Bayu under Slamet (tree.md §3.15); L: "stem to Slamet at
  x=140 but its parents stand at x=1287-1669" (`computePedigreeLayout` `used`/`pos` overwrite
  `tree-layout.ts:800-833`), couple line Sastro = Sumi emitted twice (capture §4.15,
  `07-leluhur-fikri-zoom-collapse.png`); calculator returns "wife" and hides the cousin path
  (`relationship_utils.py` returns on `is_spouse` before the blood walk).
- Fixture: `15-cousin-marriage` (pedigreeOf Cinta).
- Inv: S: 0 crossings; L: every stem ends on a card or reference card (T25); no couple drawn twice (T26).

### S14 · Pernikahan beda generasi · Cross-generation marriage
- Contoh: Ali (cucu Mbah Kakung, generasi III) menikahi Cici (cicit, generasi IV), anak Dafa.
- Data: ordinary edges.
- G/S: solver (L21) unifies spouses to the lower row (IV); Ali's parent edge now spans 2 rows. The edge
  is routed through a **channel** (L23): a 24 px reserved slot in row III placed by barycenter between
  blocks, so the line passes the row in a gap, never behind a card; Arif's drop and Ali's long drop
  leave the same Slamet+Wulan bar. If no channel can be found without 2+ crossings, Ali shows a reference
  chip "anak Slamet & Wulan ↗" instead (L24).
- K (Slamet): Ali at row III+1 with the channel line, Cici beside him.
- L (Dafa): pedigree depth is generational, not row-based: Ali's parents at depth 2, Cici's at depth 2,
  Mbah Kakung reached at depth 3 (via Ali) and depth 4 (via Cici) → second occurrence = reference card.
- Label: Dafa→Slamet "kakek"; Dafa→Bunga "nenek"; Ali→Cici "istri · juga keponakan (anak sepupu)".
- Salah kini: harness 15b "[Slamet + Wulan] → Ali: children are 2 rows below their parents; the stem
  crosses 1 row(s)", "stem passes through Arif's card", Ali reads as Arif's son (tree.md §3.15b).
- Fixture: `15b-cross-generation-marriage` (pedigreeOf Dafa).
- Inv: no stem or drop intersects a card (T5); Ali and Cici on one row (T3).

### S15 · Orang tua tidak menikah (tidak tercatat menikah) · Unmarried co-parents
- Contoh: Rudi dan Maya punya Kevin (1994), tanpa pernikahan tercatat; Rudi kemudian menikah Lina (1998).
- Data: two parent_child edges, no spouse edge. Absence means "not recorded"; never store a "not
  married" flag (model §2.7).
- G/S: `coparent` union (L12): Maya stands next to Rudi in his block (Maya | Rudi | Lina, earlier union
  left); no couple line at mid-height; instead a **co-parent bracket** V6: from each parent's card bottom
  a 12 px stub down to a joining segment, Kevin's stem from its middle. Maya is pulled to Rudi's row by
  the solver (co-parents unify like spouses, L21).
- K (Rudi): Maya shown in the block, Kevin under the bracket.
- L (Kevin): Rudi left, Maya right; no couple line between them in L either, the bracket instead.
- Label: Kevin→Maya "ibu"; Kevin→Laras "adik seayah"; panel row for Maya under Rudi: "Maya · orang tua
  Kevin · tidak tercatat menikah" (never "pasangan").
- Salah kini: harness 07 "[Maya + Rudi]: parents stand on rows 0 and 1; Maya gets no line to Kevin"
  (tree.md §3.7); Uji 4: Tono and Sari stand alone, Putri's stem starts in empty space (capture §0.2);
  "Tambah orang tua" always marries the two (`AddRelativeForm.tsx:200`, B11); GEDCOM round trip marries
  them (B14).
- Fixture: `07-unmarried-parents`.
- Inv: no `spouses-different-rows` for co-parents; Kevin's stem origin = bracket middle (T6).

### S16 · Hanya ibu yang tercatat · Only the mother recorded
- Contoh: Ilham, anak Siti Rohmah; ayahnya tidak tercatat.
- Data: 1 parent_child edge. Optional S3 placeholder "Ayah Ilham" when the family knows two children
  share one unknown father.
- G/S: `single` union: stem from Siti's card bottom (L13); V14 unknown-parent stub on the side where the
  father would stand (left of a mother, right of a father, L13).
- K: same. L (Ilham): Siti right, "Ayah belum diisi" placeholder left with "Isi" (editor) / no action
  (share, viewers).
- Label: two children of Siti with no recorded father: "saudara" (K6 one_parent_known), never "tiri"
  or "seibu"; panel note "Ayah belum diisi".
- Salah kini: classified half-siblings and shown "Saudara tiri" (`models.py:139-142`,
  `share-family.ts:66-67`, `i18n.tsx:1026`, B6); the fold toggle sits on the start of the line (capture
  §4.8); `birthPosition` returns null (counts full siblings only).
- Fixture: `08-single-parent` (Tika) + new `08b-two-children-one-parent`:
  `const [h,w]=founders(f); const s=f.kid([h,w],"Siti Rohmah","female",{born:"1970-01-01"}); f.kid([s],"Ilham","male",{born:"1992-01-01"}); f.kid([s],"Indra","male",{born:"1995-01-01"});`
- Inv: Ilham→Indra label "adik" (K3) with class one_parent_known; stub present at LOD full.

### S17 · Hanya ayah yang tercatat · Only the father recorded
- Contoh: Rizal, anak Teguh; Teguh kemudian menikah Yuni dan punya Ade.
- Data: 1 parent_child edge.
- G/S: Rizal's stem from Teguh's card bottom offset 40 px to Teguh's outer side, away from the Teguh|Yuni
  gap (L13); stub V14 on the right of Teguh (where a mother would stand) only if that side is free, else
  on the left. Ade from the Teguh|Yuni gap.
- K/L: as S16 (L: "Ibu belum diisi").
- Label: Rizal→Yuni "ibu tiri" (K14: the Teguh–Yuni marriage lasts past Rizal's birth); had it ended
  before Rizal was born: "mantan istri ayah" (K15). Rizal→Ade "adik seayah".
- Salah kini: "Tambahkan Yuni sebagai orang tua" for Rizal, who was born before the marriage (capture
  §4.8); tie-break of stems 99 px apart is subtle (tree.md §3.8).
- Fixture (new `08c-father-only`):
  `const [h,w]=founders(f); const t=f.kid([h,w],"Teguh","male",{born:"1965-01-01"}); const y=f.p("Yuni","female",{born:"1968-01-01"}); f.marry(t,y,{start:"1995-01-01"}); f.kid([t],"Rizal","male",{born:"1990-01-01"}); f.kid([t,y],"Ade","",{born:"1997-01-01"});`
- Inv: Rizal's drop origin x differs from the Teguh|Yuni UP by >= 64 px.

### S18 · Menantu tanpa orang tua tercatat · Married-in spouse with no parents
- Contoh: Nur (menantu) menikah Ahmad; orang tua Nur tidak ada di pohon.
- Data: none extra.
- G/S/K: Nur beside Ahmad (husband left), solver puts her on Ahmad's row (L21). No stub above her (a
  stub would imply a missing record we do not ask for).
- L (Rizki): Nur's side shows "Ayah belum diisi / Ibu belum diisi" placeholders, collapsible (L39).
- Label: Rizki→Nur "ibu"; Darmo→Nur "menantu" (K19); Nur→Darmo "ayah mertua" (K18).
- Salah kini: PASS today (capture §4.9); in-law terms missing ("tidak berhubungan darah langsung").
- Fixture: `09-no-parents-and-unconnected`.
- Inv: Nur never in row 0 (founders' row) unless Ahmad is (T4).

### S19 · Menantu yang orang tuanya ada di pohon (besan) · Married-in spouse whose parents are in the tree
- Contoh: Nur (anak Pak Karim & Bu Karim, saudara Nadia, Nanda) menikah Ahmad (anak Darmo & Siti).
- Data: none extra.
- G (root Darmo): Karim family folded; Nur carries "+4" (parents and siblings), tap opens S-satellite or
  re-roots (editor spec). Root must not become Pak Karim on a tie (L35).
- S: Karim family is a **satellite** (L27): laid out tidily on Nur's outer side, its bar in its own lane;
  Nur at the end of her sibling row facing Ahmad (junction exception L31). In deep trees the besan
  couple is pulled down to Nur's row - 1, never the founders' row (L22).
- K (Ahmad): Nur with "+4".
- L (Rizki): Nur's parents Karim + Bu Karim as real cards.
- Label: Darmo→Pak Karim "besan" (K25); Ahmad→Nanda "adik ipar" (K22); Ahmad→Nadia "kakak ipar".
- Salah kini: harness 16 "drop [Bu Karim+Pak Karim]→Nur crosses the sibling bar of [Darmo+Siti]",
  opens on "Garis keturunan Pak Karim" (tree.md §3.16); harness 18: besan in the top row, "stem passes
  through G3 Istri's, G4 Putra's, G5 Putri's card", tree becomes a 2,525 px staircase (tree.md §3.16).
- Fixture: `16-married-in-with-family`, `18-deep-lineage`.
- Inv: 18: every besan couple on row(child) - 1 (T4); 0 stem-through-card; width of `18` <= 1.3x the
  width of the same tree without besan.

### S20 · Anak angkat, hanya orang tua angkat tercatat · Adopted child, adoptive parents only
- Contoh: Fajar, anak angkat Ahmad & Nur (orang tua kandung tidak diketahui); Gita, anak angkat Dewi
  (seorang diri).
- Data: parent_child edges with `is_biological=false`, `nonbio_kind="adopted"` (**S2**; "" on legacy
  rows means adopted).
- G/S/K: under the adoptive union like any child; the drop is **solid** with the adoption marker V9 (open
  ring 8 px where the drop meets the bar + chip "angkat" on the drop at LOD full). Birth order among
  siblings as usual.
- L (Fajar): Ahmad + Nur with chip "angkat" on the stem; no placeholders for the unknown birth parents
  (they would be dashed "belum diisi" only if the user opts in: L39).
- Label: Fajar→Ahmad "ayah angkat"; Rizki→Fajar "adik angkat" (K9 adoptive sibling, elder rule applies).
  Privacy: on share pages and for viewers the "angkat" qualifier follows the owner decision B15 (open
  question 1); default proposed: **hidden** for living children on share links.
- Salah kini: dashed 4-4 drop with no label, easy to miss at 1.5 px #c4bca9 (tree.md §3.11);
  `AddRelativeForm` cannot create a non-bio child (model §2.10); kinship ignores `is_biological`
  (`relationship_utils.py:71-75`).
- Fixture: `11-foster-raised` with `kind:"adopted"` on Fajar and Gita (DSL 1.37).
- Inv: adopted drop has no dash array (T13); chip text "angkat".

### S21 · Anak angkat yang orang tua kandungnya juga di pohon · Adopted child, birth parents also in the tree
- Contoh: Putri, anak kandung Tono & Sari (tidak menikah), diangkat Nur Fadilah & Rahmat Hidayat (Uji 4);
  Citra, anak kandung Dewi & Joko, diangkat pamannya Ahmad & Nur (harness 10); Raka, anak kandung Nur
  dan "Ayah kandung", diangkat suami Nur, Ahmad (harness 21, step-parent adoption).
- Data: 4 (or 3) parent edges; model validation V3 caps at 2 bio + 2 non-bio parents; S2 `nonbio_kind`.
- G/S: primary union = adoptive (L10): Putri under Nur Fadilah = Rahmat Hidayat with V9; Tono and Sari
  stand as a co-parent pair; their bracket ends in a **reference stub** (V15): 24 px stem then chip
  "Putri ↗ · diangkat" (tap pans to Putri). Putri's card carries chip "Kandung: Tono & Sari ↗". Raka:
  primary = Ahmad (adoptive) + Nur (bio, married to Ahmad) → union Ahmad = Nur; secondary chip "Ayah
  kandung: {nama} ↗".
- K (Dewi): Citra appears under Ahmad's family only if Ahmad is in K; else Dewi's bracket shows the stub
  "Citra ↗ · diangkat".
- L (Putri): primary parents with chip "angkat"; a segmented toggle on the focus card
  "Orang tua angkat | Orang tua kandung" (L38) switches the branch; never a silent drop of 2 parents.
- Label: Putri→Tono "ayah kandung"; Putri→Rahmat "ayah angkat"; Putri→Rudi (Nur Fadilah's own son)
  "saudara angkat"; Citra→Ahmad "ayah angkat · juga paman" (K36). Garis nasab (Islamic custom: an anak
  angkat keeps the birth father's nasab): the calculator offers "Hitung lewat garis kandung saja" (K35).
- Salah kini: one 4-parent family, stem from empty space at (499.5, 112), whole drop dashed (capture
  §0.2, `05-semua-zoom-four-parents.png`; `familyKey` `tree-layout.ts:216-219`); L drops 2 parents
  silently (`.slice(0, 2)` `:769`); siblings all "full", calculator says "father" for the adoptive
  father (model §2.10); `ChangeParentsForm` deletes the other two edges (B22).
- Fixture: `10-adopted-bio-in-tree`, `21-two-fathers`, + Uji 4 shape `10b`:
  `const t=f.p("Tono","male",{born:"1974-01-01"}); const s=f.p("Sari","female",{born:"1975-01-01"}); const r=f.p("Rahmat Hidayat","male",{born:"1965-01-01"}); const n=f.p("Nur Fadilah","female",{born:"1967-01-01"}); f.marry(r,n); f.kid([n,r],"Rudi","male",{born:"2001-01-01"}); const pu=f.kid([t,s],"Putri Rahmawati","female",{born:"1993-01-01"}); f.link(r,pu,false,{kind:"adopted"}); f.link(n,pu,false,{kind:"adopted"});`
- Inv: no family with > 2 parents (T7); every stem starts at a UP (T6); L of Putri shows 2 parents and
  the toggle; reference chips resolve to drawn cards (T24).

### S22 · Anak asuh (diasuh) vs anak angkat · Foster (raised) vs adopted
- Contoh: Rudi diasuh Bu Dewi (bibinya) sejak 2004, orang tua kandungnya Pak Bagus & Bu Ratna ada di
  pohon; Fajar anak angkat Ahmad & Nur.
- Data: **S2** `nonbio_kind="raised"` vs `"adopted"`. Placement D9: raised stays under birth parents.
- G/S: Rudi under Pak Bagus = Bu Ratna (normal solid drop); chip on Rudi's card "Diasuh: Bu Dewi ↗";
  at Bu Dewi a reference stub "Rudi ↗ · diasuh". If no birth parent is recorded, Rudi hangs under the
  raising union with marker V10 (open ring + chip "asuh").
- K: as G. L (Rudi): birth parents; toggle "Orang tua kandung | Yang mengasuh".
- Label: Rudi→Bu Dewi "ibu asuh · juga bibi" (K10, K36); Bu Dewi's children→Rudi "saudara asuh" (K9);
  never "ibu" for a raised edge (today the calculator says "ibu", model §2.11).
- Salah kini: foster and adopted look identical, note "Anak asuh, tinggal bersama keluarga sejak 2004"
  invisible (capture §4.11); only `is_biological` exists (model §2.11).
- Fixture (new `11b-raised-by-aunt`):
  `const [h,w]=founders(f); const de=f.kid([h,w],"Bu Dewi","female",{born:"1963-01-01"}); const ra=f.kid([h,w],"Bu Ratna","female",{born:"1966-01-01"}); const ba=f.p("Pak Bagus","male",{born:"1964-01-01"}); f.marry(ba,ra); const ru=f.kid([ba,ra],"Rudi","male",{born:"2001-01-01"}); f.link(de,ru,false,{kind:"raised"}); f.kid([de],"Wati","female",{born:"1990-01-01"});`
- Inv: Rudi drawn once, under Bagus = Ratna; chip text "Diasuh: Bu Dewi"; V9 and V10 differ by chip
  text, both solid.

### S23 · Saudara seayah vs seibu · Half siblings, paternal vs maternal
- Contoh: (S07) Abdul & Kamal saudara seayah (Umar); Rahmat & Kamal saudara seibu (Khadijah).
- Data: derived from shared parent's gender (D1). No schema change.
- G/S/K: drawn by S07 rules; the canvas never labels half siblings.
- L: n/a.
- Label: K5: "kakak seayah", "adik seibu"; shared parent with empty gender: "saudara satu orang tua";
  panel "Saudara" section groups: Sekandung · Seayah · Seibu · Tiri · Angkat/Asuh, each in birth order.
- Salah kini: one undifferentiated "half" list labelled "Saudara tiri"/"tiri" (`i18n.tsx:1019,1026`);
  calculator has no half qualifier (`relationship_utils.py` returns plain "sibling"); birth position
  inconsistent "anak ke-4 dari 4" vs "ke-3 dari 3" (B8).
- Fixture: `04-polygamy-4-wives` (Abdul, Kamal, Rahmat) and `03-divorce-both-remarry` (Budi, Eka, Fani).
- Inv (kinship unit tests): Abdul→Kamal `{class:"paternal_half", elder:false}` → "adik seayah"; Kamal→Rahmat
  → "kakak seibu".

### S24 · Kembar dan kembar tiga · Twins and triplets
- Contoh: Kembar B & C (5 Mei 1962); kembar tiga D, E, F (3 Maret 1965); Rama & Shinta, Aqila, Aqil,
  Aqsa (Uji 5).
- Data: derived (D5) when same parent set + same exact `birth_date`; **S4** `twin_group` for twins
  without dates (editor toggle "Kembar dengan atas"). Each twin keeps its own `birth_order` (ke-2, ke-3)
  but equal values are allowed.
- G/S/K: twins adjacent (L30); one drop from the bar splits in a **V fork** (V11) to each twin; triplets
  three prongs (middle straight). Chip "kembar"/"kembar tiga" on the fork at LOD full.
- L: n/a.
- Label: panel "Anak ke-2 dari 8 bersaudara · kembar dengan Kembar C"; kinship among twins "kakak
  kembar"/"adik kembar" by birth order, "kembaran" if order unknown (K4).
- Salah kini: equal `birth_order` splits twins: "Sulung (ke-1), Kembar X (ke-2), Bungsu (ke-3), Kembar
  Y (ke-2)" (tree.md §3.13, `inMarriage` `:279-293`); no twin cue (capture §4.13); panel lists
  alphabetically.
- Fixture: `13-twins-triplets`, `13b-birth-order-twins`.
- Inv: 13b order Sulung, X, Y, Bungsu (T15); twins' drops share one bar point (T17).

### S25 · Bayi yang wafat · A baby who died in infancy
- Contoh: Cahaya (2012-2012, hidup 5 hari), anak ke-7; "Bayi laki-laki" (1962).
- Data: `is_living=false`, `death_date` (+ precision). D6 derives "wafat saat bayi" (< 1 year, both
  dates exact). S3 placeholder lets an unnamed baby exist ("Bayi laki-laki") without a fake name.
- G/S/K: keeps its birth-order slot; deceased card V12; card may use the **compact** width (L33: 120 px,
  name + years only) when it is a childless, spouseless deceased child, to save width in big families.
- L: as any person.
- Label: panel life line "2012 - 2012 · wafat saat bayi · anak ke-7 dari 7 bersaudara" (never "usia 0";
  < 1 month: "{n} hari", < 1 year: "{n} bulan"); kinship terms unchanged (still "adik").
- Salah kini: "usia 0" (capture §4.14); full-width card (tree.md §3.14).
- Fixture: `14-infant-death`.
- Inv: compact card width 120, slot order kept.

### S26 · Orang tanpa hubungan · A person with no relationships
- Contoh: Pak Karyo (belum terhubung); pasangan Bu Inah & Pak Inah tanpa anak/orang tua.
- Data: none.
- G: not in the line; footer chip "{n} belum terhubung · lihat" opens the list (keep copy, model §2.16).
- S: placed in an **unconnected shelf** (L34): a row group to the right of all components, aligned to
  the row of its estimated generation (birth year vs the nearest row's median birth year; else the
  bottom row), with the label "Belum terhubung" above the shelf. Never in the founders' row by default.
- K/L: only as the focus person (a single card + "Tambah orang tua / pasangan / anak" handles).
- Label: none; panel prompt "Belum terhubung dengan siapa pun. Hubungkan ke keluarga?".
- Salah kini: placed in row 0 beside the founders regardless of age, no cue (tree.md §3.9).
- Fixture: `09-no-parents-and-unconnected`.
- Inv: shelf x > max x of every connected component + FAMILY_GAP.

### S27 · Beberapa keluarga pendiri tersambung pernikahan · Several founder families joined by marriage
- Contoh: Trah Kartodirjo, keluarga Hasan, keluarga Siregar; anak Karto menikah anak Hasan (gen II),
  cucu Hasan menikah cucu Siregar (gen III).
- Data: ordinary edges; `Tree.main_root` may pin the line.
- G (root = `main_root` or L35): the root family drawn; each married-in family = "+N" on the married-in
  spouse.
- S: each founder family is laid out tidily as a component; components joined by a marriage are packed
  so the junction couple sits between them (satellite rule L27 applied per marriage, outermost first);
  order of components left→right: main root's component first, then by first junction.
- K/L: unchanged.
- Label: across families "besan" (K25) at the junction generation, otherwise in-law composites (K26).
- Salah kini: a single in-law family turns off tidy layout everywhere (`isForest` `tree-layout.ts:448`);
  at 600 people S is 42,959 px wide with 505 stem-crosses-bar (tree.md §0.5).
- Fixture (new `22-three-founder-families`):
  `const [k1,k2]=founders(f,"Mbah Karto","Mbah Karti"); const [h1,h2]=founders(f,"Pak Hasan","Bu Hasan"); const [s1,s2]=founders(f,"Ompu Siregar","Nai Siregar"); const a=f.kid([k1,k2],"Bagus","male",{born:"1960-01-01"}); f.kid([k1,k2],"Wening","female",{born:"1962-01-01"}); const b=f.kid([h1,h2],"Laila","female",{born:"1962-06-01"}); const h3=f.kid([h1,h2],"Hamid","male",{born:"1964-01-01"}); f.marry(a,b,{start:"1985-01-01"}); const c=f.kid([a,b],"Damar","male",{born:"1987-01-01"}); const hw=f.p("Rosna","female",{born:"1966-01-01"}); f.marry(h3,hw); const sm=f.kid([s1,s2],"Martua","male",{born:"1963-01-01"}); const sw=f.p("Rumondang","female",{born:"1965-01-01"}); f.marry(sm,sw); const d=f.kid([sm,sw],"Tiur","female",{born:"1989-01-01"}); f.marry(c,d,{start:"2012-01-01"}); f.kid([c,d],"Arga","male",{born:"2014-01-01"});`
- Inv: 0 crossings; every family's sibling bar covers only its children and children's spouses (T11).

### S28 · Dua belas anak, semua menikah · Twelve children, each married
- Contoh: Darmo & Siti, 12 anak, masing-masing menikah dan punya 2-3 anak (Uji 8: Soekardi & Darmini).
- Data: ordinary.
- G/S/K: tidy; row width 12 x (2 x 184 + 24) + 11 x 34 + 2 x 48 ≈ 5,174 px. Folding (L36): on a 390 px
  phone level 1 may fold too (today only >= 2); each child's family folds into a pill "{n} anak" under
  its UP; compact sibling stacking (L33) for childless, spouseless siblings.
- L: n/a. Panel lists the 12 in birth order (never alphabetical).
- Label: "anak ke-7 dari 12 bersaudara"; sulung/bungsu (K7).
- Salah kini: 6,932 px, nothing folds at level 1 on phones (`TreeView.tsx:319`), opening frame shows
  founders + 1 child (tree.md §3.17); fit bottoms out at 15 % with ~2 px text (capture §4.17).
- Fixture: `17-very-wide`.
- Inv (T20-T22): at viewW 390 the auto-folded tree fits within 1.5 x viewW at k >= k_chip OR every
  remaining unfoldable family is the centred person's own; newly added child never folded (T22).

### S29 · Garis 10+ generasi, diisi dari bawah ke atas · A 10+ generation line entered bottom-up
- Contoh: Taufik (gen XII) adds his father, grandfather ... up to Ki Ageng (gen I), each with a wife,
  three wives with their own 3-6 generations of ancestors.
- Data: ordinary; generations limited by plan (Gratis 4, `people.graph.generation_count`; writes that
  exceed it fail with 402 `generations`; paid plans per `billing/plans.py`).
- G/S: generation solver L20-L22 (longest path + fixed-point spouse/co-parent merge + pull-down of
  parentless ancestors) converges for any input order; row labels I..XII on the generation rail (L40).
- K: from any ancestor. L (Taufik): 12 rows; placeholders collapse into "{n} orang tua belum diisi"
  per generation (L39).
- Label: K27-K29 ladder (buyut, canggah, wareng ... per `kinship_style`), fallback "leluhur generasi ke-{n}".
- Salah kini: 10-pass alignment fails: "N=12: child-not-below-parent edges=1" (model §2.18, `converge.mjs`,
  `tree-layout.ts:129-143`); no generation labels in the editor (capture §4.18).
- Fixture: `converge.mjs` (14 generations, names sorting bottom-first) + `18-deep-lineage` with
  `IDORDER=0` and reversed insertion (DSL `f.shuffle(seed)`).
- Inv: 0 child-not-below, 0 spouses-different-rows for 20 random input orders (T3, T18).

### S30 · Pohon 600 orang (dan 2.400) · A 600-person tree (and 2,400)
- Contoh: synthetic trah, 7 generations, 12 % spouses with own parents, 6 % remarriage, some polygamy,
  2 % adoption (`big.mjs` `bigFamily(600, 7, 7)`); stress `bigFamily(2400, 7, 9)`.
- Data: whole graph loaded (editor BE-4 `GET /trees/{id}/graph/`; today capped at 100 people / 100
  relationships, `settings.py:180-181`, `api.ts:139-142`).
- G: auto-fold; S: per-component tidy + satellites (L26-L27) instead of global barycenter; K/L: as usual.
- Label: n/a.
- Salah kini: 100-row truncation (model §0.1); S 42,959 x 1,494 px, 505 stem-crosses-bar, 591
  drop-crosses-bar (tree.md §3.20); adding one child moves 575-601 of 601 cards; drag 14.5 updates/s
  (capture §0.10).
- Fixture: `big.mjs`.
- Inv: budgets in §5.3; S width <= 4 x the G base width; crossings <= 1 % of families, all hopped.

### S31 · Orang yang diarsipkan · An archived person
- Contoh: "Budi (salah input)" diarsipkan; Gabungkan duplikat mengarsipkan salinan.
- Data: `Person.is_archived=true`; its edges stay in the DB.
- G/S/K/L: not drawn, not counted, not in kinship, not in folding counts, not a root candidate; edges
  touching it are ignored by the layout (a child keeps its other parent as a `single` union). Archived
  list "Diarsipkan" in the editor only.
- Label: none; the restore flow re-adds the person exactly where the edges say.
- Salah kini: calculator and sibling queries do not exclude archived people (model §4.4.7, B5;
  `relationship_utils.py` loads every parent_child edge of the tree).
- Fixture (new `23-archived`): `01-monogamous` + `f.p("Bayu (salah input)","male",{archived:true})` linked
  as a third child of Darmo & Siti, and Dewi's husband Joko archived.
- Inv: no node, line, chip or count refers to an archived id (T27); Tia keeps a `single` union under Dewi.

### S32 · Usulan yang menunggu (ghost) · Pending proposals (ghosts)
- Contoh: an editor in approval mode adds "Laras" as Rizki's child and marks Darmo deceased; the owner
  has not reviewed yet.
- Data: pending `ChangeRequest` ops; ghosts have negative ids (`lib/proposals.ts`). Never shadow rows.
- G/S/K/L: ghost person = card with V17 (dashed edge, hourglass icon, "Menunggu persetujuan"); ghost
  links dashed `--line-pending`; pending field edit = badge on the real card. Layout runs on data +
  ghost ops, so approval changes styling only and moves nothing (L25).
- Label: kinship never uses ghosts (server-side derived queries cannot see them, CLAUDE.md); panel of a
  ghost: "Usulan {author} · menunggu".
- Salah kini: ghosts drop `end_reason` (`lib/proposals.ts:66-76`); dashed is also used for deceased and
  adoption, so "pending" is not unique (`globals.css:709-710, 2197`).
- Fixture (new `24-pending`): `01-monogamous` + `f.ghost({person:["Laras","female",{born:"2015-01-01"}], parents:[rizkiId]})`
  + `f.ghostEdit(darmo,{is_living:false})`.
- Inv: applying the ghost ops as real data yields identical positions (T19).

### S33 · Orang yang diklaim ("Ini saya") · A claimed person
- Contoh: Rizki claimed by his own account; Salsa claimed by another member.
- Data: `claimed_by` (proposals/claims). Viewer's own claimed person is "Anda".
- G/S/K/L: the viewer's person: chip "Anda" (V19) on the card's top edge + the camera opens on them
  (editor spec); others' claimed people: small person-check icon (V20) for members only, hidden on share
  links. Kinship answers use "Anda" phrasing.
- Label: "Bagaimana saya bersaudara?" defaults the "saya" side to the claimed person.
- Salah kini: no cue (tree.md §3, cross-cutting table "Claimed: No").
- Fixture: `01-monogamous` + `{claimed:"me"}` on Rizki, `{claimed:"other"}` on Salsa (DSL 1.37).
- Inv: exactly one "Anda" chip per viewer.

### S34 · Mungkin orang yang sama · Likely duplicates
- Contoh: "Siti Aminah" entered twice, both as wife of Abdullah (same name + a shared relative,
  `lib/duplicates.ts`).
- Data: derived; merge via `merge_person` op.
- G/S/K: both cards drawn; members with edit rights see V22 (two-squares icon + "Mungkin sama" at LOD
  full) on both; tapping opens "Gabungkan duplikat". Not shown to viewers or on share links.
- L: if both appear in one pedigree, both are drawn (they are different records) with V22.
- Label: none (kinship treats them as different people until merged).
- Salah kini: panel only (tree.md §3 cross-cutting table).
- Fixture (new `25-duplicates`): `04b-polygamy-2-wives` + `f.p("Aminah","female",{born:"1935-01-01"})` married to Umar.
- Inv: V22 shown only when `likelyDuplicates` pairs exist; none for viewer role.

### S35 · Leluhur yang sama muncul dua kali di Leluhur · The same ancestor reached twice in Leluhur
- Contoh: S13 (sepupu sekali, collapse at depth 3); second-cousin marriage (collapse at depth 4);
  uncle-niece style S14 (depth 3 vs 4).
- Data: ordinary.
- L: rule L37: the first occurrence in father-side-first DFS is drawn as a full card with its ancestors;
  every later occurrence is a **reference card** (V16), 184 x 40, solid border, text "{nama} · sudah
  tampil" + ↗ icon; for a couple, one reference card "Mbah Kakung & Mbah Putri · sudah tampil". Its
  ancestors are not repeated. Tap = pan + select the first occurrence.
- G/S/K: not applicable (each person is drawn once by construction).
- Label: panel on the focus person: "Beberapa leluhur muncul lebih dari sekali (pernikahan sepupu)".
- Salah kini: dangling stem `M 140 80 V 148 / V 184`, duplicate couple line, empty slot above Anton
  (capture §4.15).
- Fixture: `15-cousin-marriage` (pedigreeOf Cinta) + new `15c-second-cousins` (founders → 2 children →
  each has 1 child → each has 1 child; those two marry; pedigreeOf their child).
- Inv: L person ids unique among full cards (T26); each reference card's target exists (T24).

### S36 · Jenis kelamin kosong · Unknown gender
- Contoh: Leluhur A & B, Anak C, Cucu F with empty gender.
- Data: `gender` "" (male, female or empty only, CLAUDE.md).
- G/S/K: neutral avatar; couple sides: the born-in partner (has parents in view) left, else lower id.
- L: unknown-gender parents fill the free side; two unknown: lower id left.
- Label: neutral terms (K-table "N" column): "saudara", "orang tua", "pasangan", "kakek-nenek" →
  "kakek/nenek" written as "kakek atau nenek"; never fall back to the male word.
- Salah kini: depth-3 neutral falls back to male: `byg("rel.granduncle","rel.grandaunt","rel.granduncle")`
  (`kinship.ts:54,57`) and grandnephew (`:61,64`) (B23); spouse auto-sets gender outside the op (B13).
- Fixture: `19-unknown-gender`.
- Inv: no gendered word for a person with empty gender (kinship unit test).

### 1.37 Fam DSL additions the fixtures above need (engine harness `lib.mjs`)
- `f.p(name, gender, {born, died, order, nick, archived, placeholder, twin, claimed})`: `archived` →
  `is_archived`; `placeholder` → `is_placeholder` (S3); `twin` → `twin_group` (S4); `claimed:"me"|"other"`
  → `claimed_by` / `my_person`.
- `f.marry(a, b, {start, end, reason, startPrec, endPrec, rankA, rankB})` (S1, S5).
- `f.link(parent, child, bio = true, {kind})` and `f.kid(parents, name, g, {bio, kind})`: `kind` →
  `nonbio_kind` ("adopted" | "raised" | "") (S2).
- `f.ghost({person:[name, g, opts], parents:[ids], spouse:id})` → negative-id ghost person + dashed
  edges, mirroring `lib/proposals.ts`; `f.ghostEdit(id, fields)` → pending-edit badge.
- `f.shuffle(seed)` → returns a copy with people and relationships in seeded random order (T18).
- `founders(f, a, b)` as in `scenarios.mjs`.

## 2. Visual semantics (one meaning per mark) [PARTLY VOID → DECISIONS §8.4, §8.6: LOD wording (read Baca/Ikhtisar)]

Rules: every mark below has exactly one meaning; every meaning is readable without colour (the "Tanpa
warna" column); **dashed = not real yet** and nothing else (V13, V14, V17 only); line widths are screen
px (`vector-effect: non-scaling-stroke`); every line and control border >= 3:1 against `--canvas`; chip
and badge text >= 14 px at k = 1 and hidden below LOD `full` (spec-editor §3.5) unless stated. The
legend ("Keterangan", spec-editor §2.3) shows one sample per row with the "Legend" label.

### 2.1 Lines and connectors [PARTLY VOID → DECISIONS §8.3, §8.9, §11.3, §11.4: V1 corners, V2-V7, V9-V11, V14, V15, V17L, legend labels]

| Id | Meaning | Drawing (world px at k = 1) | Tanpa warna | Legend label |
|---|---|---|---|---|
| V1 | Descent (parent union → child) | stem + bar + drops, solid, 2 px `--line-descent`, orthogonal, 8 px corner radius at bar/drop joints | orthogonal shape; only connector below cards | "Garis keturunan" |
| V2 | Current marriage | solid 2 px `--line-couple`, horizontal at card mid-height across the 24 px couple gap | sits at mid-height between two cards of one row | "Pasangan" |
| V3 | Marriage ended by divorce | as V2 with a 10 px break at its middle holding two parallel 8 px slashes at 60° ("//"); on select/hover chip "cerai {tahun}" | the break and slashes | "Bercerai" |
| V4 | Marriage ended by death | as V2, colour `--line-couple-ended` (redundant cue); the deceased partner's card carries V12; on select chip "s.d. {tahun}" | V12 on the partner card; no break (vs V3) | "Ditinggal wafat" |
| V5 | Marriage order | 22 px disc at the union point, solid 1.5 px border `--line-couple`, fill `--surface`, numeral 14 px semibold ("1", "2", ...); shown only when a block member has >= 2 unions; aria "Pernikahan ke-{n}: {a} dan {b}"; tooltip/panel "ke-{n} · {mulai}-{akhir}" | numeral | "Urutan pernikahan" |
| V6 | Co-parents, no marriage recorded | no mid-height line; from each parent's card bottom a 12 px vertical stub, joined by a horizontal segment (2 px `--line-descent`); the stem leaves its middle | bracket below the cards instead of a line between them | "Orang tua, tidak tercatat menikah" |
| V7 | Marriage to a spouse not standing next to the person (3rd+ union) | over-arc: orthogonal path up from the hub's card top into couple lane k (12 px per lane above the row), across, down the gap beside the spouse into the V5 badge, then a short V2 segment to the spouse | ends in a numbered badge; never passes behind a card | (same as "Pasangan") |
| V8 | Single recorded parent | stem from the parent's card bottom (offset per L13) | starts on a card edge, not in a gap | (same as V1) |
| V9 | Adopted child (`adopted`) | V1 drop, solid, with an 8 px open ring (2 px stroke) where the drop leaves the bar + chip "angkat" beside the drop | ring + word | "Anak angkat" |
| V10 | Raised / foster child drawn under the raising parents (`raised`, no birth parent recorded) | as V9, chip "asuh" | ring + word | "Anak asuh" |
| V11 | Twins / triplets | the twins' drops leave **one** bar point (midpoint of the twins) and run as straight diagonals to each twin's top centre; triplets: middle straight, outer two diagonal; chip "kembar" / "kembar tiga" on the fork | diagonals exist nowhere else | "Kembar" |
| V14 | Unknown other parent | from the single-parent stem start: 16 px dashed (6 4) horizontal toward the empty side ending in a 10 px dashed circle; editor tap → "Tambah ayah"/"Tambah ibu"; aria "Ayah tidak tercatat" / "Ibu tidak tercatat"; LOD full only | dashed = not filled in | "Belum diisi" |
| V15 | Secondary parents (reference) | on the child card's bottom edge a 28 px pill chip, 1 px solid `--line-descent` border, 14 px text "Kandung: Tono & Sari" / "Diasuh: Bu Dewi" + one-stroke arrow-up-right icon; at the secondary union a 24 px stem ending in a chip "{anak} ↗ · diangkat" / "· diasuh"; tap pans and selects | arrow icon + words | "Juga tercatat di tempat lain" |
| V21 | Crossing (inherent ones only) | the **bar** yields: a 6 px gap each side of the crossing drop or stem | gap in the horizontal line | (not in legend) |
| V-step | Step relation (ayah/ibu/anak/saudara tiri) | **no line**; panel label only (K14-K17) | text | (not in legend) |
| V17L | Pending link | dashed 1.5 px (6 4) `--line-pending` | dashes | "Menunggu persetujuan" |

### 2.2 Cards, badges and states [PARTLY VOID → DECISIONS §8.2, §8.4, §8.8, §11.3, §11.25: V12, V13, V16-V20, V23-V26]

| Id | Meaning | Drawing | Tanpa warna | Legend label |
|---|---|---|---|---|
| V12 | Deceased (respectful, not religious) | card fill `--surface-deceased`; **double keyline** border (outer 1 px + inner 1 px, 3 px apart) like a framed portrait; sublabel closed range "1928 - 2005", or "Wafat" when no year; avatar/photo `saturate(.35)`; at LOD `dot` the dot is a ring (stroke only). No dash, no †/✝/☪/flower, no "Alm."/"Almh." (see §6 C2) | double keyline; closed year range | "Sudah wafat" |
| V13 | Placeholder (empty pedigree slot / S3 placeholder person) | no fill, 1.5 px dashed (6 4) `--line-placeholder` border, text 14 px "Ayah belum diisi" / "Ibu belum diisi" + text button "Isi" (editor only); its links dashed | dashes + words | "Belum diisi" |
| V16 | Same person already drawn (pedigree collapse) | 184 x 40 card, solid 1 px border, text "{nama} · sudah tampil" (couple: "{a} & {b} · sudah tampil") + arrow-up-right icon; tap pans to the full card | arrow + words | "Sudah tampil di tempat lain" |
| V17 | Pending person (ghost) | `--pending-tint` fill, 1.5 px dashed `--pending-edge`, hourglass icon, sublabel "Menunggu persetujuan" on its own line; pending field edit on a real card: 20 px badge with count + hourglass at top-right | dashes + hourglass + words | "Menunggu persetujuan" |
| V18 | Highlight (selection / kinship path) | selected person's parent union and own unions: connectors 3 px `--line-highlight`; kinship path ("Bagaimana saya bersaudara?"): path connectors 3 px, path cards 2 px ring, everything else `opacity .35`; each union of a hub highlights separately (hub selected: all its unions 3 px, but the handles sit in screen space and never cover a bar, spec-editor §3.7) | width + fade | (not in legend) |
| V19 | "Anda" | pill "Anda" (14 px, `--chip-anda` fill, 1 px border) overlapping the card's top-left edge by 50 %; one per viewer | word | "Anda" |
| V20 | Claimed by another member | 16 px one-stroke person-check icon at the card's top-right; tooltip "Terhubung ke akun anggota"; members only, never on share links | icon | "Sudah diklaim anggota" |
| V22 | Likely duplicate | 16 px two-squares icon + "Mungkin sama" (LOD full) at the card's bottom-right; owner/editors only | icon + words | "Mungkin orang yang sama" |
| V23 | Folded family | one pill per union at the stem end: "{n} anak" + chevron-down, 32 px tall (44 px hit area); expanded families show a 28 px chevron-up toggle at the stem foot, never on a card or a line | word + chevron | "{n} anak (dilipat)" |
| V24 | Hidden in-law family (G, K) | "+{n}" pill on the married-in card's top edge; aria "Keluarga {nama}: {n} orang tidak ditampilkan" | text | "+N keluarga lain" |
| V25 | Compact card (L33) | 120 x 64, name (2 lines) + years, no avatar | narrower card | (not in legend) |
| V26 | Generation rail | screen-space labels "I", "II", ... (14 px) at the left edge aligned to rows; tooltip "Generasi ke-{n} · sekitar {dekade}" | text | (not in legend) |

### 2.3 Tokens this spec needs (values in DECISIONS.md) [VOID → DECISIONS §11.2, §11.20]
`--canvas`, `--surface`, `--surface-deceased`, `--line-descent`, `--line-couple`, `--line-couple-ended`,
`--line-highlight`, `--line-pending`, `--line-placeholder`, `--pending-tint`, `--pending-edge`,
`--chip-anda`, `--accent-fill`, `--stroke-line` (2), `--stroke-strong` (3), `--dur-move` (relayout,
proposed 320 ms), `--dur-state` (style change, proposed 160 ms), `--ease-move`, `--ease-enter`.
Constraints: `--line-descent`, `--line-couple`, `--line-couple-ended`, `--line-pending`,
`--line-placeholder` each >= 3:1 on `--canvas` and on `--surface` (check with `docs/redesign/reference/palette/palette.py`);
`--line-couple` and `--line-descent` must differ in hue (couple stays gold-family, descent green-grey) but
no meaning may rely on that difference.

### 2.4 Motion of these marks (CSS-first, reduced motion = final state at first paint) [VOID → DECISIONS §7.4, §11.11]
- Relayout (add, fold, view switch): cards move with FLIP `transform` over `--dur-move` `--ease-move`,
  stagger 12 ms by distance from the changed union, max 120 ms total stagger; connectors tween their
  layout numbers (stemX, stemY, barY, bar ends, drop x/y, arc lane y) in one rAF loop writing `d`
  (never CSS `d` transitions; Safari).
- New person: card scale .92 → 1 + opacity 0 → 1 over `--dur-move` `--ease-enter`, from the handle side;
  its drop draws after the card lands (opacity only).
- Fold: children fade + translate toward the pill origin (`--dur-move`); unfold reverses.
- Style changes (marriage ended, ghost → real, highlight): colour / opacity / dash over `--dur-state`.
- No loops except the skeleton of an unloaded tree; no count-ups on badges.

## 3. Layout rules (extend CLAUDE.md "Frontend notes")

### 3.1 Geometry and couples [PARTLY VOID → DECISIONS §8.1, §11.7: L1 numbers]
- **L1 Geometry** (world px): CARD 184 x 64; COUPLE_GAP 24 (was 14: room for V5 badges and V3 breaks);
  ARC_GAP 48 (a gap that hosts an over-arc union point); BLOCK_GAP 34 (siblings); FAMILY_GAP 64 (between
  families); ROW_GAP 72 + bar lanes x LANE_GAP 20 (was 14) + couple lanes x 12; BAR_CLEARANCE 24; PAD 48;
  badge 22; co-parent stub 12; reference chip 28 high.
- **L2 Couple sides**: a two-person block puts the husband left and the wife right in every view (G, S, K
  and L's father-left). Empty gender: the partner with parents in the view stands left, else the lower
  id. The only exception is L28.
- **L3 Blocks**: a block is the connected set of people linked by spouse edges and co-parent unions in
  one row. Shapes: pair, star (hub), path (chain), tree of hubs. A union cycle (A-B, B-C, C-A) is broken
  at its latest union, which is then drawn as V7.

### 3.2 Several spouses [PARTLY VOID → DECISIONS §8.7, §11.4: L4, L6, L8]
- **L4 Hub order**: a hub = block member with >= 2 unions (marriages and co-parent unions). Unions are
  ordered by D4: `start_date` (precision-aware: exact < year < about/before/after compared by year,
  then precision), else S5 rank, else the earliest child's `birth_order`/`birth_date`, else ended before
  ongoing, else relationship id. Slots: union 1 left of the hub; unions 2..n right of the hub in order
  (union 2 adjacent). Two unions = the familiar `W1 | H | W2`.
- **L5 Secondary hubs**: a spouse of the hub who has other unions of their own goes to an end slot: left
  end (adjacent left of the hub) if most of their other unions started earlier than the union with the
  hub, else the right end (after every other spouse). Their other partners stand outside them, ordered by
  L4 from that person's view. At most one secondary hub per end; any further secondary hub keeps its
  ordinary slot and shows its other marriages as a V15-style chip "Juga menikah dengan {nama} ↗" (never
  a line across the block). A previous husband never stands between two co-wives.
- **L6 Over-arcs (V7)**: the spouse in right slot k >= 2 is joined by an arc in couple lane k-1: start
  at (hub.right - 8 - 16 x lane, hub.top), up to y = hub.top - 12 x lane, across to x_u = spouse.left -
  20, down to the badge at mid-height, then V2 to the spouse. Outer lanes start further left and rise
  higher, so arcs nest and never cross. The gap left of an arc spouse is ARC_GAP 48. Max 4 lanes (6
  unions); beyond, the union is reached by a reference chip. Where an arc passes over a card that has its
  own drop from above, the arc yields (V21). The row gap above grows by 12 px per lane used.
- **L7 Chains** (path blocks, S02): the order along the path is forced; orientation puts the view's line
  member's (born-in person's) earliest union on the left; tie → the leftmost end's earlier union left.
- **L8 Badge numbers**: V5 appears on every union of a block member with >= 2 unions. A union between two
  hubs shows the number from the hub with more unions (tie: the line member); the other side's number is
  in the panel ("suami ke-2 bagi Nadia").
- **L9 Union gaps stretch**: each union's stem x must fall inside its own children's span [first child
  centre, last child centre] and no other union's stem in that row may fall inside that span. Gaps inside
  a block widen (never below COUPLE_GAP/ARC_GAP) until it holds; the couple line or arc simply gets
  longer. Children groups of one block are laid out left→right in the block's union order, FAMILY_GAP
  apart.

### 3.3 Which parents a child hangs from [PARTLY VOID → DECISIONS §8.7, §11.3: L17 reference chips, L18 canvas pills]
- **L10 Primary parents** (D9): (1) a child with `adopted` (or legacy "") non-bio edges hangs from its
  adoptive parents plus any birth parent married to an adoptive parent (step-parent adoption, S21 Raka);
  (2) otherwise from its biological parents; (3) `raised` edges are primary only when no birth parent is
  recorded. Max 2 primary parents. The union is the marriage between them if a spouse edge exists, else a
  co-parent union, else single.
- **L11 Too many parents** (data error, e.g. harness 04c, 3 bio parents): primary = the pair that has a
  spouse edge and the most shared children (tie: earliest marriage); the rest become V15 chips and the
  editor shows "Periksa orang tua {nama}: tercatat {n} orang tua kandung." (model validation V3 stops new
  ones).
- **L12 Co-parent union**: drawn V6; the two people are placed adjacent in a block like spouses (L4
  orders it among the person's unions by the first shared child's birth); the solver unifies their rows.
- **L13 Single union**: stem from the parent's card bottom at x = centre ± 40 toward the side away from
  the parent's nearest union gap (centre if the parent has no other union); V14 stub on the side where
  the missing parent would stand (a mother's missing husband: left; a father's missing wife: right), or
  the free side if that one is occupied.
- **L14 Stems and drops**: union point → vertical to the bar lane → bar over [min(children centres,
  stem x), max(...)] → one drop per child to the card's top centre. Nothing starts under a non-parent card
  or in empty space; a stem never passes through a card rectangle.
- **L15 Bars**: one bar per union family, covering only its children (and, for an S child, the stem
  x). Two bars in one row gap closer than BAR_CLEARANCE vertically, or overlapping in x, take separate
  lanes LANE_GAP 20 apart; lane order = stem x order (leftmost stem highest) to avoid stem-bar crossings.
- **L16 Twins**: same parents and (twin_group equal, or same exact birth date) → adjacent; V11 fork at
  their midpoint on the bar.
- **L17 Reference chips** (V15): the child carries "Kandung: ..." / "Diasuh: ..." / "Orang tua lain:
  ..." chips; in S and K the secondary union, if drawn, carries a reference stub. Chips never create
  layout edges (they do not pull positions).
- **L18 In-laws in G and K**: a married-in spouse's own parents/siblings are hidden and counted in V24;
  tapping V24 offers "Lihat keluarga {nama}" (re-root) and "Tampilkan di Semua".
- **L19 Excluded**: archived people (S31) and their edges are removed before layout; ghosts are included
  (L25).

### 3.4 Rows (generation solver; replaces the 10-pass loop `tree-layout.ts:129-143`)
- **L20 Layering**: gen = longest path from any parentless person along primary parent edges (secondary
  edges do not layer).
- **L21 Merge**: spouse pairs and co-parent pairs must share a row; unify to the max (lower row) and
  re-propagate to descendants in topological order until stable. Terminates because rows only increase
  and are bounded by the number of people.
- **L22 Pull-down**: a parentless person (or parentless couple) whose children are all at rows >= r+2 is
  moved down to min(child rows) - 1 (besan, co-parents, founders of married-in families never float in
  the founders' row).
- **L23 Channels**: a primary edge still spanning > 1 row (cross-generation marriage, S14) gets one
  channel slot (24 px wide, no card) in each crossed row, ordered by barycenter among that row's blocks;
  the drop runs straight down through the channels.
- **L24 Fallback**: if a channel would cause 2+ crossings, the long edge is not drawn; the child gets a
  V15 chip "anak {ayah} & {ibu} ↗" and the parents a stub. Dev assertion: no connector segment intersects
  any card rectangle (T5).
- **L25 Ghosts in layout**: pending ops are applied to a copy of the data before layout, so approving
  moves nothing and rejecting removes only the ghost (its siblings close the gap with `--dur-move`).

### 3.5 Horizontal placement [PARTLY VOID → DECISIONS §8.1: L33 card size]
- **L26 Per-component tidy**: split the drawn graph into blood components (people linked by primary
  parent edges plus their spouses). Each component is laid out bottom-up (Reingold-Tilford, as
  `tidyLayout` today): each union exactly over the middle of its children group, siblings BLOCK_GAP apart,
  families FAMILY_GAP apart. No global switch (`isForest`, `tree-layout.ts:448`).
- **L27 Satellites**: a component joined to another by a marriage is attached on the outer side of its
  married-in member (the side given by L2), with its bar in its own lane; several satellites are attached
  outermost-first in marriage order. Barycenter (seeded from the tidy result) is used only for real
  cycles (cousin marriage, brothers-marry-sisters) and only inside the affected rows.
- **L28 Facing flip**: in S only, when two couples join the same two families in opposite gender
  direction, the later couple flips so each partner faces their own family; this is the only case where
  a wife stands left of her husband.
- **L29 Cross-family bars**: target 0 crossings; when inherent (S12), at most one crossing per joined
  family pair, bars in separate lanes, crossing drawn V21.
- **L30 Sibling order**: (1) `birth_order` where set (scope: all children of the hub across marriages,
  as BirthOrderForm counts); (2) birth date (precision-aware); (3) creation order (id). Merge rule: sort
  unnumbered children by (date, id), undated last; then walk positions p = 1..n taking the next numbered
  child (sorted by birth_order, date, id) when its birth_order <= p, else the next unnumbered child; leftover
  numbered children append. Equal birth_order (twins) stay adjacent, tie by date then id. Across unions of
  one hub, groups follow union order (L9), not birth order.
- **L31 Junction exception**: a sibling who is the junction of a cross-family couple (S10, S12, S13, S19)
  moves to the end of their sibling row nearest the partner; no other birth-order break is allowed. The
  panel and "anak ke-N" keep the true order.
- **L32 Determinism**: every sort ends with the person or relationship id; no Map/Set iteration order,
  object key order, `Math.random` or input order may influence positions. People arrive sorted by name
  from the API; the layout must not care.
- **L33 Compact cards**: in G/S/K a childless, spouseless sibling who is deceased in childhood (S25), or
  any childless spouseless sibling on phones when the row is wider than 1.5 x viewW, uses V25 (120 px).
- **L34 Unconnected shelf** (S): people/couples in no component with >= 2 people go on a shelf right of
  everything, FAMILY_GAP after the widest row, at the row whose median birth year is nearest their birth
  year (else the bottom row), under a screen-space label "Belum terhubung".
- **L35 Root (G)**: `Tree.main_root` if set; else the founder (parentless, has descendants) with the most
  **blood** descendants (parent_child walk only, spouses' children from other unions excluded); tie:
  founder with a parentless spouse whose own family is not in the tree (blood founder) over a married-in
  founder; then earliest birth date; then lowest id (fixes `lineage.ts:58-80`).
- **L36 Folding** (extends CLAUDE.md): fold unit = one union family (V23), never one card; folding starts
  when the drawn width > 1.5 x viewW; fold order: deepest generation first, within a generation widest
  family first; never fold: the top two generations on desktop (on phones < 640 px the top one only), the
  centred/selected person's ancestors and own unions, people created in this session; in-laws fold with
  their partner; the auto-fold set is computed once per tree open and per viewport class change, never on
  data change (an add never re-folds); a viewer's own folds persist per tree in localStorage and switch
  auto-fold off (as today).

### 3.6 Leluhur [PARTLY VOID → DECISIONS §8.7: L38 drawing of secondary parents]
- **L37 Pedigree collapse**: DFS from the focus person, father side first; a person (or couple) already
  placed becomes V16 at every later position, its ancestors not repeated; `pos` for an existing key is
  never overwritten (fixes `tree-layout.ts:800-833`).
- **L38 Parent sets**: each person shows their primary parents (L10). A person with secondary parents
  shows chip "Orang tua kandung ↗" / "Orang tua angkat ↗" / "Yang mengasuh ↗"; tap toggles that person's
  branch (state in the URL, `?alt={personId}`); 3rd/4th parents are never silently dropped.
- **L39 Placeholders**: missing parents are V13 up to depth 3 above the focus person; deeper, missing
  parents of one generation collapse into one V13 "{n} orang tua belum diisi" per generation.
- **L40 Generation rail** (V26) in G, S, K and L (today only on share pages).

### 3.7 Stability and camera
- **L41 Stability**: adding a child or spouse moves only (a) the changed union's subtree, (b) siblings
  right of it in the same families, (c) ancestors re-centred above them. The camera keeps the anchor (the
  person the action started from) at the same screen point across the relayout (spec-editor §3.3).
- **L42 Performance shape**: one layout call per data/viewport change (folding computes widths from
  subtree contours, not by re-running the full layout per fold level); layout in a Web Worker above 400
  people; results cached by a hash of (people ids + edges + fold set + view + root).

## 4. Kinship labels (panel and "Bagaimana saya bersaudara?")

### 4.1 Engine (backend D1 + D2; the share page mirrors it in `share-family.ts`)
- Input graph: primary and secondary parent edges with `is_biological`/`nonbio_kind`, spouse edges with
  `start_date`, `end_date`, `end_reason` (+ S1 precision), people with `gender`, `birth_date` (+
  precision), `birth_order`, `twin_group` (S4), `is_living`, `death_date`; archived people removed.
- Walk: all shortest blood paths (BFS up both sides to common ancestors, as `relationship_utils.py`
  `_ancestor_depths`) **plus** paths with one spouse hop at either end (in-laws) **plus** one spouse hop
  between two parent hops (step). Default mode counts biological + adopted edges; raised edges only give
  "asuh" terms (K10); mode "garis kandung" (K35) counts biological edges only.
- Descriptor v2: `{kind, up, down, gender, side, elder, half, adoptive, raised, step, in_law,
  by_marriage, twin, alternatives[]}`; the frontend composes words (`kinship.ts`), never the backend.
- **K37 Elder rule (E)**: compare `birth_order` when both are set and come from the same numbering scope
  (same parent); else birth dates when both are known and their years differ (or exact dates differ);
  else `null` → neutral word ("saudara"). Twins: by `birth_order`, else `null` → "kembaran".
- **K38 Side**: `paternal` / `maternal` from the gender of the person's first parent on the path; empty
  gender → `null` (no "pihak" word).
- **K39 Gender**: M / F / "" give the male / female / neutral word; a neutral word never falls back to the
  male one.

### 4.2 Term set (Indonesian is the source; the English i18n keys mirror each row)

| Id | Term(s) | Rule | Data needed |
|---|---|---|---|
| K1 | suami / istri / pasangan; mantan suami / mantan istri; "suami (wafat {tahun})" | spouse edge; `end_reason="divorce"` → mantan; death → current word + "(wafat ...)" | spouse edge, end_reason |
| K2 | ayah / ibu / orang tua | primary parent edge (bio, or adopted when K8 does not apply in the sentence) | parent edge, gender |
| K3 | kakak / adik (+ laki-laki / perempuan when asked for); saudara (elder unknown) | full siblings: same 2 primary parents; E decides | parents, E |
| K4 | kakak kembar / adik kembar / kembaran; "kembar tiga" | same parents + (same `twin_group` or same exact birth date) | birth_date + precision, S4 |
| K5 | kakak seayah / adik seayah / kakak seibu / adik seibu; "saudara satu orang tua" (gender empty) | exactly one shared parent; seayah if that parent is male, seibu if female | parent gender, E |
| K6 | kakak / adik (no qualifier) + panel note "{ayah/ibu} belum diisi" | both have exactly one recorded parent, the same one | parents |
| K7 | sulung, bungsu, anak tunggal; "anak ke-{n} dari {m} bersaudara" | n = position among full siblings (+ self) in L30 order, m = their count; half siblings appended "· {k} saudara seayah/seibu"; anak tunggal = no sibling of any kind | parents, L30 inputs |
| K8 | ayah angkat / ibu angkat / anak angkat; ayah kandung / ibu kandung (only when the person also has adoptive parents) | edge `is_biological=false`, `nonbio_kind` adopted or "" | S2 |
| K9 | kakak angkat / adik angkat / saudara angkat; saudara asuh | share a parent where at least one of the two edges is adopted (angkat) or raised (asuh) | S2, E |
| K10 | ayah asuh / ibu asuh / anak asuh ("diasuh oleh") | edge `nonbio_kind="raised"`; never "ayah"/"ibu" alone | S2 |
| K11 | anak (laki-laki / perempuan) | child edge | - |
| K12 | kakek / nenek / kakek atau nenek (+ "dari pihak ayah/ibu" in the panel) | up 2 | K38 |
| K13 | cucu | down 2 | - |
| K14 | ayah tiri / ibu tiri | spouse of my parent who is not my parent, and that marriage did not end before my birth (a co-wife of my father counts) | spouse edge dates, end_reason, my birth |
| K15 | "mantan istri ayah" / "mantan suami ibu" / "istri pertama ayah" ... | spouse of my parent whose marriage ended (divorce / death) before my birth | as K14 |
| K16 | anak tiri | child of my spouse who is not my child, born before or during our marriage | as K14 |
| K17 | kakak tiri / adik tiri / saudara tiri | child of my step-parent (K14) sharing no parent with me | as K14, E |
| K18 | ayah mertua / ibu mertua / mertua; mantan mertua (divorced) | parent of my spouse | spouse edge |
| K19 | menantu (laki-laki / perempuan) | spouse of my child | - |
| K20 | paman / bibi / "paman atau bibi"; + "(suami bibi)" / "(istri paman)" by marriage; half: "paman (saudara seayah ayah)" | sibling of my parent (any class), or spouse of one | K38, E for regional |
| K21 | keponakan (laki-laki / perempuan) | child of my sibling, or of my spouse's sibling | - |
| K22 | kakak ipar / adik ipar / ipar | spouse's sibling: E between that sibling and my spouse; sibling's spouse: E between my sibling and me | E |
| K23 | sepupu (sekali); sepupu dua kali; sepupu tiga kali; removed: "anak sepupu", "cucu sepupu", "sepupu ayah/ibu", "sepupu kakek/nenek" | cousin degree d = min(up, down) - 1; removal r = |up - down|; r = 0 → "sepupu" / "sepupu {dua/tiga} kali"; r >= 1 → relational phrase; r >= 3 → "kerabat sepupu (beda {r} generasi)" | K38 |
| K24 | biras | spouse of my spouse's sibling (not me) | - |
| K25 | besan | parent of my child's spouse (mutual) | - |
| K26 | composites: "{label} {suami/istri/pasangan}" (blood relative of my spouse, e.g. "sepupu istri"), "{suami/istri} {label}" (spouse of my blood relative, e.g. "istri keponakan") | one spouse hop at the start or end of a blood path, when K18-K25 has no single word | in-law hop |
| K27 | buyut (up 3; umum panggilan "kakek buyut / nenek buyut"); cicit (down 3) | up/down 3 | - |
| K28 | up >= 4: umum "leluhur generasi ke-{n}"; jawa canggah (4), wareng (5), udheg-udheg (6), gantung siwur (7) | ladder per `kinship_style`, fallback umum | style |
| K29 | down >= 4: umum piut (4), anggas (5), then "keturunan generasi ke-{n}"; jawa canggah, wareng, udheg-udheg, gantung siwur | as K28 | style |
| K30 | "saudara kakek" / "saudara nenek" (panggilan "kakek"/"nenek", jawa "Mbah") | sibling of a grandparent (up 3, down 1); replaces "paman buyut" | K38 |
| K31 | "cucu keponakan" (= cucu dari kakak/adik) | grandchild of my sibling (up 1, down 3) | - |
| K32 | kakek tiri / nenek tiri | spouse of my grandparent who is not my grandparent (K14 rule one level up) | as K14 |
| K33 | "tidak ada hubungan darah" (+ K26 composite if one exists) | no blood path and no in-law/step path | - |
| K34 | "orang yang sama" | self | - |
| K35 | mode "garis kandung saja" | recompute with biological edges only; used for nasab questions; toggle "Hitung lewat garis kandung saja" | S2 |
| K36 | alternatives "· juga {label}" (max 2 shown, rest in "Lihat semua jalur") | every other relation found through a different path or class, e.g. spouse + sepupu, ibu tiri + bibi, sepupu dari dua pihak | all paths |
| K40 | deep fallback for any kind beyond the table | "kerabat jauh · {n} langkah" with the path shown | path |

Priority of the main label when several relations exist (K36 lists the rest): self > spouse > parent /
child (kandung, angkat, asuh) > sibling (full, half, twin, one-parent, angkat, asuh) > step parent /
child > step sibling > grandparent / grandchild > mertua / menantu > ipar > paman / bibi / keponakan >
besan > biras > cousin > deeper blood > in-law composites. Within a class, the shorter path wins; equal
paths are one relation (S13 buyut).

### 4.3 Panggilan by `Tree.kinship_style` (shown beside the formal word; to verify with native speakers) [PARTLY VOID → DECISIONS §11.16, §10 #17: slash form, regional rows before a native check]
Needs `side` (K38) and `elder` (K37 applied to the uncle vs the person's parent, or the sibling vs the
person). Unknown side/elder → show the formal word only (never the joined "Pakde / Paklik" string).

| Slot | umum | jawa | sunda | batak (Toba) | minang | bugis |
|---|---|---|---|---|---|---|
| parent's elder brother | Om / Paman | Pakde | Uwa | Amangtua (pihak ayah) · Tulang (pihak ibu) | Pak Tuo (pihak ayah) · Mamak (pihak ibu) | Amure |
| parent's younger brother | Om / Paman | Paklik | Mamang | Amanguda (pihak ayah) · Tulang (pihak ibu) | Pak Etek (pihak ayah) · Mamak (pihak ibu) | Amure |
| parent's elder sister | Tante / Bibi | Bude | Uwa | Namboru (pihak ayah) · Inangtua (pihak ibu) | Mak Tuo | Amure |
| parent's younger sister | Tante / Bibi | Bulik | Bibi | Namboru (pihak ayah) · Inanguda (pihak ibu) | Etek | Amure |
| elder brother / sister | Kakak / Abang | Mas / Mbak | Akang / Teteh | Abang / Kakak (verify ito for opposite sex) | Uda / Uni | (no set term) |
| younger sibling | Adik | Dik | Adi | Adik / Anggi | Adiak | (no set term) |
| grandparent | Kakek / Nenek | Mbah Kakung / Mbah Putri (Eyang) | Aki / Nini | Ompung Doli / Ompung Boru | Inyiak / Uci | Lato' / Nene' |
| great-grandparent | Buyut | Mbah Buyut | Buyut | - | - | - |
| 1st / 2nd / 3rd cousin | sepupu / sepupu dua kali / tiga kali | nak-sanak / misanan / mindoan | - | - | - | - |

Rules: an uncle/aunt by marriage takes the term of the blood sibling's age position (wife of the
father's elder brother = Bude); batak and minang pick the term by `side` first, then `elder`.

### 4.4 Sentences
- Calculator: "{other} adalah {label} Anda." / "{other} adalah {label} {person}." + line "Juga: {alt1},
  {alt2}." + path line "Lewat: Anda → ayah (Slamet) → kakek (Mbah Kakung) → bibi (Sumarni)".
- Unrelated: "{other} tidak punya hubungan darah dengan {person}." + composite if any ("{other} adalah
  sepupu istri Anda.").
- Panel chips put the name first and never truncate it before the qualifier: "{nama} · istri ke-2 ·
  1960-" (fixes "U ke-1 · 1946-1949 · cerai mati", capture §0.8).

### 4.5 Where the current code is wrong (verified)
1. `backend/people/relationship_utils.py:63-69`: the spouse check returns before the blood walk, so a
   cousin spouse is only "wife" (S13); fix = compute both and list the blood path in `alternatives`.
2. `relationship_utils.py:71-75`: `parent_map` takes every parent_child edge, ignoring `is_biological`
   (adoptive father = "father", aunt who raised = "ibu") and including archived people's edges (B5).
3. `relationship_utils.py:79-83`: one common ancestor by min (da + db); no `half`, `side`, `elder`, no
   second path (S10, S12, S13 lose their double relation).
4. No step and no in-law kinds anywhere: K14-K26 return "not directly related by blood" (`rel.unrelated`,
   `i18n.tsx:1183`).
5. `backend/people/models.py:139-142` and `frontend/lib/share-family.ts:66-67`: `shared >= 2 and
   len(my_parents) >= 2` makes two children of one recorded parent "half" (B6), and 4-parent children
   "full" with everyone (S21).
6. `frontend/lib/i18n.tsx:1019,1026`: half siblings are "tiri" / "Saudara tiri"; tiri means step (K17).
7. `frontend/lib/kinship.ts:54,57,61,64`: neutral great-uncle / grand-nephew fall back to the male word
   (B23); "paman buyut" itself is unusual (K30 replaces it).
8. `kinship.ts:20-86` + `i18n.tsx:1206-1225`: no kakak/adik (always "saudara laki-laki/perempuan"),
   "sepupu ke-2" instead of "sepupu dua kali", "beda satu generasi" instead of a relational phrase (K23);
   neutral grandparent "kakek-nenek" reads as a couple.
9. `kinship.ts:113-159` regional slots: only up 1-3, pibling up 2, down 2-3; pibling strings join both
   ages ("Pakde (lebih tua dari orang tua) / Paklik (lebih muda)") because `side`/`elder` are missing.
10. `share-family.ts:80-91` `birthPosition`: counts full siblings but uses the hub-wide `birth_order`, so
    "anak ke-4 dari 4" next to "ke-3 dari 3" (B8); K7 fixes the scope.
11. Panel lists (`PersonDetailPanel.tsx:180-193`) are alphabetical; spouses order by `start_date` with
    ties in name order (B21); K7/L30/L4 orders apply to every list.

## 5. Test plan

### 5.1 Global invariants (every fixture, views G, S, K-of-root, L-of-`pedigreeOf`; phone 390 and desktop 1440)
New checks extend `analyze()` in `docs/redesign/reference/engine/harness/lib.mjs`; existing check names in brackets.
- **T1** no card overlap; gaps >= COUPLE_GAP inside a block, >= BLOCK_GAP between blocks [node-overlap,
  tight-gap].
- **T2** every child's row > each primary parent's row [child-not-below, generation-skip only via L23
  channels].
- **T3** spouses and co-parents share a row [spouses-different-rows, parents-different-rows].
- **T4** a parentless person stands on its partner's row or min(children rows) - 1; never on row 0 unless
  a founder of the root component.
- **T5** no connector segment (couple, arc, stem, bar, drop, channel, stub) intersects any card rectangle
  inflated by 2 px, except at its own endpoints [couple-line-behind-cards, stem-through-card,
  drop-through-card + new `arc-through-card`].
- **T6** every child's stem starts at its primary union point: the couple gap / arc badge (marriage),
  the bracket middle (co-parents) or its own parent's card bottom (single) [stem-from-nonparent,
  parents-not-joined + new `stem-origin`].
- **T7** no union has > 2 parents [more-than-two-parents].
- **T8** hub order equals L4/L5 for every hub; a spouse's other partner never stands between two spouses
  of a hub.
- **T9** one bar per union; bar spans exactly [min(children centres, stem x), max(...)].
- **T10** bars in one row gap: x-overlapping bars are >= LANE_GAP 20 apart; bars of different unions never
  share a lane where they overlap [bars-merge, bars-stacked (allowed only with >= 20 px)].
- **T11** no bar passes over a card that is neither a child nor a child's spouse of that union
  [bar-over-unrelated]; children centred within 1.5 card widths of their stem [children-far-from-parents].
- **T12** each union's children are contiguous and in L30 order [siblings-split, birth-order], except T16.

### 5.2 Structure-specific invariants
- **T13** dash arrays appear only on V13, V14, V17 and pending links (`dash-misuse`: any dashed element
  with another class fails).
- **T14** crossings (stem-crosses-bar + drop-crosses-bar) = 0 for every fixture except S12 (<= 1) and
  S30 (<= 1 % of families); every crossing has a V21 gap [stem-crosses-bar, drop-crosses-bar].
- **T15** `13b`: order Sulung, Kembar X, Kembar Y, Bungsu.
- **T16** birth-order breaks only for junction siblings (reported as info `birth-order-junction`).
- **T17** twins: drops share one bar point; twins adjacent.
- **T18** determinism: for each fixture, 20 `f.shuffle(seed)` copies give deep-equal layout JSON
  (positions, paths, badges, folds).
- **T19** ghosts: layout(data + ghost ops) positions == layout(data with ops applied) positions.
- **T20** folding: at viewW 390 / 1440 after auto-fold, width <= 1.5 x viewW or every remaining wide family
  is unfoldable by L36 (top generations, the centred line).
- **T21** one fold control per union, rect not intersecting any line or card.
- **T22** add a child to any visible union (repeat for 16 random unions per fixture): the new child is
  visible (not folded) and the auto-fold set is unchanged (today hidden in 13 of 16 trials, tree.md §0.6).
- **T23** selecting a hub highlights each union separately; no two highlighted bars of different unions
  on one y within 20 px.
- **T24** every V15/V16 chip resolves to a drawn card (or, when the target is hidden by G/K, opens the
  view that shows it).
- **T25** Leluhur: every stem ends on a card, a V13 or a V16 [new `pedigree-dangling`].
- **T26** Leluhur: no person id is a full card twice; no couple line emitted twice.
- **T27** no node, line, chip, badge count or kinship result references an archived id.
- **T28** stability (S, G): add a leaf child → cards outside (changed subtree, right-hand siblings,
  re-centred ancestors) move 0 px; at 600 people <= 25 % of cards move (today 96-100 %), median moved
  distance <= 240 px; camera anchor drift <= 1 px.
- **T29** names >= 12 screen px at every k (spec-editor §3.5 script).
- **T30** kinship: every "Label" line in the catalogue is a unit test (backend descriptor in
  `people/tests.py`, frontend words in a `kinship` test): from→to → exact Indonesian string, including
  neutral gender (S36) and alternatives.

Expected harness result: `{}` for every fixture S01-S36, except S12 `{stem-crosses-bar|drop-crosses-bar: 1}`
(hopped) and info-only `birth-order-junction` on S10, S11, S12, S13, S19. Screenshot each fixture in G,
S, L at 1440 x 900 and 390 x 844 (`S/stack/tools/shot.cjs` pattern) for the canvas mockups.

### 5.3 Performance budgets
Fixtures `bigFamily(600, 7, 7)` and `bigFamily(2400, 7, 9)` (`big.mjs`). "Phone" = Chromium 4x CPU
throttle + Fast 4G as the mid-range Android proxy; production build.

| Metric | 600 | 2,400 | Today (600) |
|---|---|---|---|
| Layout, one call, G with auto-fold (Node, Apple silicon) | <= 12 ms | <= 60 ms | 18-50 ms x 6 calls |
| Layout, S full (Node) | <= 25 ms | <= 120 ms | 48-60 ms (2,404: 364 ms) |
| Layout on phone proxy (in a Worker above 400 people; main-thread task) | <= 60 ms (task <= 50 ms) | <= 300 ms (task <= 50 ms) | several 100 ms |
| Layout calls per data or viewport change | 1 | 1 | up to 2 + levels |
| First cards painted after navigation (phone proxy, whole graph via BE-4) | <= 1.0 s | <= 1.5 s | 0.46-0.57 s for 100 of 595 |
| Graph payload (gzip) | <= 60 KB | <= 220 KB | paginated, truncated |
| Drag updates/s, everything expanded (desktop / phone proxy) | >= 55 / >= 45 | >= 50 / >= 40 | 14.5 |
| DOM elements mounted (viewport + 1 screen margin culling above 200 nodes) | <= 1,500 | <= 1,500 | 6,996 |
| S width vs G base width | <= 4x | <= 4x | 42,959 px |
| Cards moved by one added child (S) | <= 25 % | <= 25 % | 96-100 % |
| `/people/{id}/family/` (D1) | <= 25 queries, <= 50 ms | <= 25 queries, <= 120 ms | n/a |
| `/relationship-to/` with alternatives | <= 60 ms | <= 150 ms | 8 ms (one path) |

## 6. Conflicts with the other round-2 specs, schema summary, open questions

### 6.1 Conflicts (this spec owns encodings; round 4 must update the others) [VOID → DECISIONS §11.1]
- **C1** spec-editor §2.3 legend rows "Garis angkat (dashed)", "Garis diasuh (dotted)", "Pernikahan
  berakhir (couple line with gap)", "Sudah wafat (card sample with 'Alm.')" → replace with the V-table
  legend labels: "Garis keturunan", "Pasangan", "Bercerai", "Ditinggal wafat", "Urutan pernikahan", "Orang
  tua, tidak tercatat menikah", "Anak angkat", "Anak asuh", "Kembar", "Sudah wafat", "Belum diisi",
  "Menunggu persetujuan", "Sudah tampil di tempat lain", "Juga tercatat di tempat lain", "{n} anak
  (dilipat)", "+N keluarga lain", "Anda".
- **C2** "Alm."/"Almh." prefix (spec-editor §3.5 LOD `name`, §2.3): almarhum/almarhumah is Arabic-derived
  and mostly Muslim usage (Christian families tend to say "mendiang"); the current code deliberately
  shows no symbol or religious phrase (`TreeView.tsx:1374-1376`). Decision here: V12 (double keyline,
  closed years, "Wafat") and no prefix by default; optional tree setting "Tulis Alm./Almh. di depan nama
  yang sudah wafat" (off) is open question Q2.
- **C3** spec-landing §fixture 2 says Fajar's drop is dashed (`--dash-adopted`) with copy "Garis
  putus-putus menandai anak angkat, dan ia tetap anak di keluarga ini." → V9; copy "Lingkaran kecil dan
  kata 'angkat' menandai anak angkat, dan ia tetap anak di keluarga ini." / "A small ring and the word
  'angkat' mark an adopted child, who is still a child of this family." Fixture 1's end mark = V3 + V5
  "1", "2".
- **C4** CLAUDE.md "Frontend notes" (round 4 edit): couple gap 24 (was 14), lane gap 20, unions/hubs/arcs
  (L4-L9), primary parents (L10), per-component tidy (L26-L27), folding additions (L36), pedigree collapse
  (L37). Keep "34 px apart; 64 px between families".

### 6.2 Schema (all backward compatible; nothing derived is stored)
| Flag | Change | Needed for | Editor id |
|---|---|---|---|
| S1 | `Relationship.start_date_precision`, `end_date_precision`; keep `end_reason` on create/revert | L4 order, V3/V4, K14-K16 | BE-1 |
| S2 | `Relationship.nonbio_kind` ("", adopted, raised) + model validations V3/V4 (<= 2 bio + <= 2 non-bio parents) | L10, V9/V10, K8-K10, K35 | BE-2, BE-11 |
| S3 | `Person.is_placeholder` (optional) | S16 shared unknown father, S25 unnamed baby, V13 persons | BE-8 |
| S4 | `Person.twin_group` (optional) | S24 twins without dates | BE-7 |
| S5 | `Relationship.rank_a`, `rank_b` (optional, only if D4 proves insufficient) | L4 order without dates | - |
| D1/D2 | `GET /people/{id}/family/`, descriptor v2 on `/relationship-to/` | §4 | BE-3 |
| BE-4 | unpaginated compact graph | S30, every view | BE-4 |

### 6.3 Open questions for the owner [PARTLY VOID → DECISIONS §10: answered]
- **Q1 (B15)** Share links and viewers: show "angkat"/"asuh" (V9, V10, K8-K10) and divorce (V3) for
  living people? Proposed default: hidden for living people on share links and for Viewers (drawn as V1 /
  V2; panel says "anak"/"istri"), shown to owner and editors.
- **Q2** Optional "Alm./Almh." setting (C2), off by default?
- **Q3** Regional words in §4.3 and K28/K29 ladders need a native-speaker check per style before launch
  (flagged "verify"); until then show only the umum and jawa columns.
- **Q4** Should S3 placeholders count toward the Gratis 50-person limit? Proposed: no (model §3.4).
- **Q5** Unknown-parent stubs (V14) on share links: proposed shown without an action.
