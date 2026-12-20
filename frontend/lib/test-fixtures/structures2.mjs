// The second reviewer's 22 structures (n01-n20, n14b, n14c), from review-2.mjs;
// shared by review-2.mjs, scenarios.mjs and the tests.
import { Fam } from "./fam.mjs";

export const S = [];
const def = (id, title, build, extra = {}) => S.push({ id, title, build, ...extra });
const founders = (f, a = "Darmo", b = "Siti", y = 1930) => { const h = f.p(a, "male", { born: `${y}-01-01`, died: "2000-01-01" }); const w = f.p(b, "female", { born: `${y + 3}-01-01`, died: "2005-01-01" }); f.marry(h, w, { start: `${y + 22}-01-01` }); return [h, w]; };

def("n01-four-wives-three-earlier-husbands", "4 wives; wives 1, 2 and 3 each had an earlier husband with children (three secondary hubs in one block)", () => {
  const f = new Fam();
  const [h, w] = founders(f);
  const hub = f.kid([h, w], "Haji Rahmat", "male", { born: "1955-01-01" });
  f.kid([h, w], "Adik Rahmat", "female", { born: "1958-01-01" });
  for (let i = 1; i <= 4; i++) {
    const wf = f.p(`Istri ${i}`, "female", { born: `${1956 + i}-01-01` });
    if (i <= 3) {
      const ex = f.p(`Mantan suami ${i}`, "male", { born: `${1950 + i}-01-01` });
      f.marry(ex, wf, { start: `${1972 + i}-01-01`, end: `${1976 + i}-01-01`, reason: i === 2 ? "death" : "divorce" });
      f.kid([ex, wf], `Anak tiri ${i}`, "male", { born: `${1974 + i}-01-01` });
    }
    f.marry(hub, wf, { start: `${1978 + i * 3}-01-01` });
    f.kid([hub, wf], `Anak Istri ${i}`, i % 2 ? "female" : "male", { born: `${1980 + i * 3}-01-01` });
  }
  return f;
}, { pedigreeOf: "Anak tiri 2" });

def("n02-levirat-hub-two-brothers", "Siti married brother Ali (died), then his brother Badu, who already had a wife Ratna (polygamy); children from all three", () => {
  const f = new Fam();
  const [h, w] = founders(f, "Pak Karta", "Bu Karta");
  const ali = f.kid([h, w], "Ali", "male", { born: "1950-01-01", died: "1980-01-01" });
  const badu = f.kid([h, w], "Badu", "male", { born: "1953-01-01" });
  f.kid([h, w], "Cici", "female", { born: "1956-01-01" });
  const siti = f.p("Siti", "female", { born: "1952-01-01" });
  const ratna = f.p("Ratna", "female", { born: "1955-01-01" });
  f.marry(ali, siti, { start: "1972-01-01", end: "1980-01-01", reason: "death" });
  f.marry(badu, ratna, { start: "1975-01-01" });
  f.marry(badu, siti, { start: "1982-01-01" });
  f.kid([ali, siti], "Anak Ali 1", "male", { born: "1973-01-01" });
  f.kid([ali, siti], "Anak Ali 2", "female", { born: "1976-01-01" });
  f.kid([badu, ratna], "Anak Ratna", "male", { born: "1977-01-01" });
  f.kid([badu, siti], "Anak Siti-Badu", "female", { born: "1984-01-01" });
  return f;
}, { pedigreeOf: "Anak Siti-Badu" });

def("n03-widow-marries-husbands-nephew", "A widow (in-law) marries her late husband's nephew: one woman, husbands in two generations of the same family", () => {
  const f = new Fam();
  const [h, w] = founders(f);
  const paman = f.kid([h, w], "Paman Joko", "male", { born: "1950-01-01", died: "1985-01-01" });
  const ayah = f.kid([h, w], "Ayah Budi", "male", { born: "1945-01-01" });
  const ibu = f.p("Ibu Budi", "female", { born: "1947-01-01" });
  f.marry(ayah, ibu, { start: "1966-01-01" });
  const budi = f.kid([ayah, ibu], "Budi", "male", { born: "1967-01-01" });
  f.kid([ayah, ibu], "Kakak Budi", "female", { born: "1966-06-01" });
  const janda = f.p("Wati", "female", { born: "1962-01-01" });
  f.marry(paman, janda, { start: "1980-01-01", end: "1985-01-01", reason: "death" });
  f.kid([paman, janda], "Anak Joko-Wati", "male", { born: "1982-01-01" });
  f.marry(budi, janda, { start: "1990-01-01" });
  f.kid([budi, janda], "Anak Budi-Wati", "female", { born: "1992-01-01" });
  return f;
}, { pedigreeOf: "Anak Budi-Wati" });

def("n04-tukar-besan-and-double-cousins-marry", "Brother and sister of family A marry sister and brother of family B; their children (double first cousins) marry", () => {
  const f = new Fam();
  const [a1, a2] = founders(f, "Pak Amir", "Bu Amir", 1925);
  const [b1, b2] = founders(f, "Pak Basri", "Bu Basri", 1927);
  const an = f.kid([a1, a2], "Andi", "male", { born: "1950-01-01" });
  const ani = f.kid([a1, a2], "Ani", "female", { born: "1953-01-01" });
  f.kid([a1, a2], "Arif", "male", { born: "1956-01-01" });
  const bun = f.kid([b1, b2], "Bunga", "female", { born: "1951-01-01" });
  const ban = f.kid([b1, b2], "Bayu", "male", { born: "1952-01-01" });
  f.kid([b1, b2], "Beni", "male", { born: "1957-01-01" });
  f.marry(an, bun, { start: "1972-01-01" });
  f.marry(ban, ani, { start: "1974-01-01" });
  const c1 = f.kid([an, bun], "Cahya", "male", { born: "1973-01-01" });
  f.kid([an, bun], "Citra", "female", { born: "1976-01-01" });
  const d1 = f.kid([ban, ani], "Dewi", "female", { born: "1975-01-01" });
  f.kid([ban, ani], "Dimas", "male", { born: "1978-01-01" });
  f.marry(c1, d1, { start: "1998-01-01" });
  f.kid([c1, d1], "Eka", "female", { born: "2000-01-01" });
  return f;
}, { pedigreeOf: "Eka" });

def("n05-four-families-ring", "Four families in a ring of besan: A son x B daughter, B son x C daughter, C son x D daughter, D son x A daughter", () => {
  const f = new Fam();
  const F = ["A", "B", "C", "D"].map((k, i) => { const [p, q] = founders(f, `Pak ${k}`, `Bu ${k}`, 1925 + i); return { k, son: f.kid([p, q], `Putra ${k}`, "male", { born: `${1950 + i}-01-01` }), dau: f.kid([p, q], `Putri ${k}`, "female", { born: `${1952 + i}-01-01` }), p, q }; });
  for (let i = 0; i < 4; i++) {
    const s = F[i].son, d = F[(i + 1) % 4].dau;
    f.marry(s, d, { start: `${1975 + i}-01-01` });
    f.kid([s, d], `Cucu ${F[i].k}${F[(i + 1) % 4].k}`, i % 2 ? "male" : "female", { born: `${1977 + i}-01-01` });
  }
  return f;
}, { pedigreeOf: "Cucu DA" });

def("n06-two-sisters-sequential-plus-cowife", "Hub marries sister 1 (dies), keeps co-wife 2, then marries sister 3 (turun ranjang): wives 1 and 3 are sisters from a family in the tree", () => {
  const f = new Fam();
  const [h, w] = founders(f);
  const hub = f.kid([h, w], "Hasan", "male", { born: "1950-01-01" });
  f.kid([h, w], "Husin", "male", { born: "1953-01-01" });
  const [p, q] = founders(f, "Pak Salim", "Bu Salim", 1928);
  const s1 = f.kid([p, q], "Sari (alm.)", "female", { born: "1952-01-01", died: "1985-01-01" });
  const s3 = f.kid([p, q], "Sinta", "female", { born: "1958-01-01" });
  f.kid([p, q], "Salman", "male", { born: "1955-01-01" });
  const w2 = f.p("Wulan", "female", { born: "1956-01-01" });
  f.marry(hub, s1, { start: "1972-01-01", end: "1985-01-01", reason: "death" });
  f.marry(hub, w2, { start: "1978-01-01" });
  f.marry(hub, s3, { start: "1987-01-01" });
  f.kid([hub, s1], "Anak Sari", "male", { born: "1974-01-01" });
  f.kid([hub, w2], "Anak Wulan", "female", { born: "1980-01-01" });
  f.kid([hub, s3], "Anak Sinta", "male", { born: "1989-01-01" });
  return f;
}, { pedigreeOf: "Anak Sinta" });

def("n07-step-siblings-marry", "Step-siblings marry: Hadi's daughter (wife 1) marries wife 2's son from her earlier husband; they have children", () => {
  const f = new Fam();
  const [h, w] = founders(f);
  const hadi = f.kid([h, w], "Hadi", "male", { born: "1950-01-01" });
  const w1 = f.p("Ningsih", "female", { born: "1952-01-01", died: "1980-01-01" });
  const w2 = f.p("Yanti", "female", { born: "1953-01-01" });
  const ex = f.p("Joni", "male", { born: "1949-01-01" });
  f.marry(hadi, w1, { start: "1972-01-01", end: "1980-01-01", reason: "death" });
  f.marry(ex, w2, { start: "1971-01-01", end: "1979-01-01", reason: "divorce" });
  f.marry(hadi, w2, { start: "1982-01-01" });
  const d = f.kid([hadi, w1], "Dina", "female", { born: "1974-01-01" });
  f.kid([hadi, w1], "Dodi", "male", { born: "1977-01-01" });
  const c = f.kid([ex, w2], "Coki", "male", { born: "1973-01-01" });
  f.kid([hadi, w2], "Anak Hadi-Yanti", "male", { born: "1984-01-01" });
  f.marry(c, d, { start: "1996-01-01" });
  f.kid([c, d], "Cucu 1", "female", { born: "1998-01-01" });
  f.kid([c, d], "Cucu 2", "male", { born: "2001-01-01" });
  return f;
}, { pedigreeOf: "Cucu 1" });

def("n08-ended-marriage-no-start-date", "First marriage has only a divorce date (1990), no children, entered last; second marriage started 1992", () => {
  const f = new Fam();
  const [h, w] = founders(f);
  const a = f.kid([h, w], "Rudi", "male", { born: "1960-01-01" });
  f.kid([h, w], "Rina", "female", { born: "1963-01-01" });
  const w2 = f.p("Istri kedua", "female", { born: "1968-01-01" });
  f.marry(a, w2, { start: "1992-01-01" });
  f.kid([a, w2], "Anak 1993", "male", { born: "1993-01-01" });
  const w1 = f.p("Istri pertama", "female", { born: "1962-01-01" });
  f.marry(a, w1, { end: "1990-01-01", reason: "divorce" });
  return f;
});

def("n09-coparents-later-marry-each-other-then-others", "Anak born before her parents married; they marry, divorce, each remarries; father also has an unmarried co-parent", () => {
  const f = new Fam();
  const [h, w] = founders(f);
  const ayah = f.kid([h, w], "Teguh", "male", { born: "1960-01-01" });
  f.kid([h, w], "Tuti", "female", { born: "1962-01-01" });
  const ibu = f.p("Lestari", "female", { born: "1962-01-01" });
  const anak = f.kid([ayah, ibu], "Anak pertama", "female", { born: "1980-01-01" });
  void anak;
  f.marry(ayah, ibu, { start: "1982-01-01", end: "1990-01-01", reason: "divorce" });
  f.kid([ayah, ibu], "Anak kedua", "male", { born: "1984-01-01" });
  const cp = f.p("Mira", "female", { born: "1965-01-01" });
  f.kid([ayah, cp], "Anak Mira", "male", { born: "1991-01-01" });
  const w3 = f.p("Dewi", "female", { born: "1968-01-01" });
  f.marry(ayah, w3, { start: "1995-01-01" });
  f.kid([ayah, w3], "Anak Dewi", "female", { born: "1996-01-01" });
  const h2 = f.p("Suami baru Lestari", "male", { born: "1960-01-01" });
  f.marry(h2, ibu, { start: "1993-01-01" });
  f.kid([h2, ibu], "Anak Lestari 2", "male", { born: "1994-01-01" });
  return f;
}, { pedigreeOf: "Anak kedua" });

def("n10-triplets-one-bridge-one-adopted-out", "9 children with triplets in the middle; one triplet marries a son of a besan family, another is adopted by an aunt (bio kept)", () => {
  const f = new Fam();
  const [h, w] = founders(f);
  const bibi = f.kid([h, w], "Bibi Ratih", "female", { born: "1952-01-01" });
  const ayah = f.kid([h, w], "Pak Wahyu", "male", { born: "1950-01-01" });
  const ibu = f.p("Bu Wahyu", "female", { born: "1952-01-01" });
  f.marry(ayah, ibu, { start: "1972-01-01" });
  const om = f.p("Om Bibi", "male", { born: "1950-01-01" });
  f.marry(om, bibi, { start: "1975-01-01" });
  const kids = [];
  const dates = ["1973-03-01", "1975-05-01", null, "1979-08-08", "1979-08-08", "1979-08-08", null, "1984-01-01", "1987-01-01"];
  dates.forEach((d, i) => kids.push(f.kid([ayah, ibu], i >= 3 && i <= 5 ? `Kembar ${"ABC"[i - 3]}` : `Anak ${i + 1}`, i % 2 ? "male" : "female", { born: d ?? undefined, order: i === 6 ? 7 : null })));
  // triplet B adopted by the aunt + uncle (bio parents stay recorded)
  f.link(bibi, kids[4], false);
  f.link(om, kids[4], false);
  // triplet A (female) marries a son of the Pak Hamid family
  const [p, q] = founders(f, "Pak Hamid", "Bu Hamid", 1950);
  const s = f.kid([p, q], "Hamdan", "male", { born: "1977-01-01" });
  f.kid([p, q], "Hamidah", "female", { born: "1980-01-01" });
  f.marry(s, kids[3], { start: "2000-01-01" });
  f.kid([s, kids[3]], "Cucu Hamdan", "male", { born: "2002-01-01" });
  return f;
}, { pedigreeOf: "Kembar B" });

def("n11-unknown-gender-bridges", "Two couples join two families, every in-law with empty gender", () => {
  const f = new Fam();
  const [a1, a2] = founders(f, "Pak A", "Bu A", 1925);
  const [b1, b2] = founders(f, "Pak B", "Bu B", 1926);
  const x = f.kid([a1, a2], "Anak A1", "", { born: "1950-01-01" });
  f.kid([a1, a2], "Anak A2", "", { born: "1952-01-01" });
  const z = f.kid([a1, a2], "Anak A3", "", { born: "1955-01-01" });
  const y = f.kid([b1, b2], "Anak B1", "", { born: "1951-01-01" });
  f.kid([b1, b2], "Anak B2", "", { born: "1953-01-01" });
  const v = f.kid([b1, b2], "Anak B3", "", { born: "1956-01-01" });
  f.marry(x, y, { start: "1975-01-01" });
  f.marry(z, v, { start: "1980-01-01" });
  f.kid([x, y], "Cucu XY", "", { born: "1977-01-01" });
  f.kid([z, v], "Cucu ZV", "", { born: "1982-01-01" });
  return f;
});

def("n12-star-three-children-three-founders", "One family's three children marry into three other founder families (son, daughter, son)", () => {
  const f = new Fam();
  const [h, w] = founders(f, "Pak Pusat", "Bu Pusat", 1925);
  const kids = [["Putra 1", "male"], ["Putri 2", "female"], ["Putra 3", "male"], ["Putri 4", "female"]].map(([n, g], i) => f.kid([h, w], n, g, { born: `${1950 + i * 2}-01-01` }));
  ["X", "Y", "Z"].forEach((k, i) => {
    const [p, q] = founders(f, `Pak ${k}`, `Bu ${k}`, 1926 + i);
    const g = i === 1 ? "male" : "female";
    const sp = f.kid([p, q], `${g === "male" ? "Putra" : "Putri"} ${k}`, g, { born: `${1951 + i * 2}-01-01` });
    f.kid([p, q], `Saudara ${k}`, "male", { born: `${1954 + i * 2}-01-01` });
    f.marry(kids[i], sp, { start: `${1975 + i}-01-01` });
    f.kid([kids[i], sp], `Cucu ${k}`, "female", { born: `${1977 + i}-01-01` });
  });
  return f;
}, { pedigreeOf: "Cucu Y" });

def("n13-grandparents-adopt-stepfather-too", "Data error: child with bio parents (divorced), adopted by grandparents AND by the mother's new husband (5 parent edges)", () => {
  const f = new Fam();
  const [h, w] = founders(f);
  const m = f.kid([h, w], "Mila", "female", { born: "1965-01-01" });
  f.kid([h, w], "Paman Mila", "male", { born: "1962-01-01" });
  const fa = f.p("Ferdi", "male", { born: "1963-01-01" });
  f.marry(fa, m, { start: "1985-01-01", end: "1988-01-01", reason: "divorce" });
  const s = f.p("Sutan", "male", { born: "1960-01-01" });
  f.marry(s, m, { start: "1990-01-01" });
  const c = f.kid([fa, m], "Raka", "male", { born: "1986-01-01" });
  f.link(h, c, false); f.link(w, c, false); f.link(s, c, false);
  f.kid([s, m], "Adik Raka", "female", { born: "1992-01-01" });
  return f;
}, { pedigreeOf: "Raka" });

def("n14-hub-wife2-is-cousin", "Polygamy: wife 1 an outsider, wife 2 his first cousin (same-tree bridge inside a hub)", () => {
  const f = new Fam();
  const [h, w] = founders(f, "Mbah Kakung", "Mbah Putri", 1920);
  const a = f.kid([h, w], "Pakde", "male", { born: "1945-01-01" });
  const b = f.kid([h, w], "Bulik", "female", { born: "1948-01-01" });
  const aw = f.p("Bude", "female", { born: "1946-01-01" });
  const bh = f.p("Paklik", "male", { born: "1946-01-01" });
  f.marry(a, aw, { start: "1966-01-01" });
  f.marry(bh, b, { start: "1968-01-01" });
  const hub = f.kid([a, aw], "Gatot", "male", { born: "1967-01-01" });
  f.kid([a, aw], "Gita", "female", { born: "1970-01-01" });
  f.kid([bh, b], "Galih", "male", { born: "1969-01-01" });
  const cous = f.kid([bh, b], "Gendis", "female", { born: "1972-01-01" });
  f.kid([bh, b], "Ganis", "female", { born: "1975-01-01" });
  const w1 = f.p("Nur", "female", { born: "1968-01-01" });
  f.marry(hub, w1, { start: "1990-01-01" });
  f.marry(hub, cous, { start: "1996-01-01" });
  f.kid([hub, w1], "Anak Nur", "male", { born: "1991-01-01" });
  f.kid([hub, cous], "Anak Gendis", "female", { born: "1998-01-01" });
  return f;
}, { pedigreeOf: "Anak Gendis" });

def("n15-same-couple-married-twice", "Divorced, he married someone else, then remarried his first wife (two spouse rows for one pair); children from each period", () => {
  const f = new Fam();
  const [h, w] = founders(f);
  const a = f.kid([h, w], "Bambang", "male", { born: "1955-01-01" });
  f.kid([h, w], "Bunga", "female", { born: "1958-01-01" });
  const w1 = f.p("Endang", "female", { born: "1957-01-01" });
  const w2 = f.p("Fitri", "female", { born: "1960-01-01" });
  f.marry(a, w1, { start: "1978-01-01", end: "1985-01-01", reason: "divorce" });
  f.marry(a, w2, { start: "1986-01-01", end: "1990-01-01", reason: "divorce" });
  f.marry(a, w1, { start: "1992-01-01" });
  f.kid([a, w1], "Anak 1979", "male", { born: "1979-01-01" });
  f.kid([a, w2], "Anak 1987", "female", { born: "1987-01-01" });
  f.kid([a, w1], "Anak 1993", "male", { born: "1993-01-01" });
  return f;
});

def("n16-woman-married-to-two-brothers-sister-to-third", "Sisters from family B: Rini marries brother 1 (died) then brother 2; her sister Rika marries brother 3", () => {
  const f = new Fam();
  const [a1, a2] = founders(f, "Pak Darto", "Bu Darto", 1925);
  const [b1, b2] = founders(f, "Pak Sarmin", "Bu Sarmin", 1927);
  const br1 = f.kid([a1, a2], "Dodo (alm.)", "male", { born: "1950-01-01", died: "1978-01-01" });
  const br2 = f.kid([a1, a2], "Dedi", "male", { born: "1952-01-01" });
  const br3 = f.kid([a1, a2], "Dimas", "male", { born: "1955-01-01" });
  const rini = f.kid([b1, b2], "Rini", "female", { born: "1953-01-01" });
  const rika = f.kid([b1, b2], "Rika", "female", { born: "1957-01-01" });
  f.kid([b1, b2], "Rudi", "male", { born: "1959-01-01" });
  f.marry(br1, rini, { start: "1973-01-01", end: "1978-01-01", reason: "death" });
  f.marry(br2, rini, { start: "1980-01-01" });
  f.marry(br3, rika, { start: "1979-01-01" });
  f.kid([br1, rini], "Anak Dodo", "male", { born: "1975-01-01" });
  f.kid([br2, rini], "Anak Dedi", "female", { born: "1982-01-01" });
  f.kid([br3, rika], "Anak Dimas", "male", { born: "1981-01-01" });
  return f;
}, { pedigreeOf: "Anak Dedi" });

def("n17-woman-four-husbands-children-each", "Born-in woman married four times (divorce, death, divorce, current), children from each, husband 3 has another wife", () => {
  const f = new Fam();
  const [h, w] = founders(f);
  const hub = f.kid([h, w], "Lastri", "female", { born: "1950-01-01" });
  f.kid([h, w], "Kakak Lastri", "male", { born: "1947-01-01" });
  f.kid([h, w], "Adik Lastri", "female", { born: "1954-01-01" });
  const ends = [["1975-01-01", "divorce"], ["1980-01-01", "death"], ["1988-01-01", "divorce"], [null, ""]];
  for (let i = 0; i < 4; i++) {
    const s = f.p(`Suami ${i + 1}`, "male", { born: `${1946 + i * 2}-01-01` });
    f.marry(s, hub, { start: `${1970 + i * 6}-01-01`, end: ends[i][0], reason: ends[i][1] });
    f.kid([s, hub], `Anak S${i + 1}`, i % 2 ? "female" : "male", { born: `${1971 + i * 6}-01-01` });
    if (i === 2) { const o = f.p("Istri lain Suami 3", "female", { born: "1955-01-01" }); f.marry(s, o, { start: "1979-01-01" }); f.kid([s, o], "Anak istri lain", "male", { born: "1980-01-01" }); }
  }
  return f;
}, { pedigreeOf: "Anak S3" });

def("n18-inlaw-chain-and-back", "In-laws of in-laws, and the far family's daughter marries back into the founders' grandson (family cycle of three)", () => {
  const f = new Fam();
  const [a1, a2] = founders(f, "Pak Utama", "Bu Utama", 1920);
  const [b1, b2] = founders(f, "Pak Besan", "Bu Besan", 1922);
  const [c1, c2] = founders(f, "Pak Jauh", "Bu Jauh", 1924);
  const a = f.kid([a1, a2], "Anak Utama", "male", { born: "1948-01-01" });
  f.kid([a1, a2], "Adik Utama", "female", { born: "1951-01-01" });
  const b = f.kid([b1, b2], "Putri Besan", "female", { born: "1950-01-01" });
  const bs = f.kid([b1, b2], "Putra Besan", "male", { born: "1947-01-01" });
  const c = f.kid([c1, c2], "Putri Jauh", "female", { born: "1949-01-01" });
  f.kid([c1, c2], "Putra Jauh", "male", { born: "1952-01-01" });
  f.marry(a, b, { start: "1970-01-01" });
  f.marry(bs, c, { start: "1971-01-01" });
  const g = f.kid([a, b], "Cucu Utama", "male", { born: "1972-01-01" });
  f.kid([a, b], "Cucu Utama 2", "female", { born: "1975-01-01" });
  const h = f.kid([bs, c], "Cucu Besan", "female", { born: "1973-01-01" });
  void h;
  const c3 = f.kid([c1, c2], "Putri Jauh Bungsu", "female", { born: "1956-01-01" });
  const c3h = f.p("Suami Bungsu", "male", { born: "1954-01-01" });
  f.marry(c3h, c3, { start: "1975-01-01" });
  const back = f.kid([c3h, c3], "Cicit Jauh", "female", { born: "1976-01-01" });
  f.marry(g, back, { start: "1998-01-01" });
  f.kid([g, back], "Buyut", "male", { born: "2000-01-01" });
  return f;
}, { pedigreeOf: "Buyut" });

def("n19-twins-split-by-birth-order-data", "Siblings with the same birth_order but different exact dates (a data-entry slip, not twins), plus real twins with no order", () => {
  const f = new Fam();
  const [h, w] = founders(f);
  f.kid([h, w], "Sulung", "male", { born: "1955-01-01", order: 1 });
  f.kid([h, w], "Dua A", "female", { born: "1957-04-01", order: 2 });
  f.kid([h, w], "Dua B", "male", { born: "1962-09-01", order: 2 });
  f.kid([h, w], "Kembar X", "male", { born: "1959-05-05" });
  f.kid([h, w], "Kembar Y", "male", { born: "1959-05-05" });
  f.kid([h, w], "Bungsu", "female", { born: "1965-01-01" });
  return f;
});

def("n20-child-first-no-dates-remarriages", "Entered child-first with no dates at all: a man's second marriage was entered before his first (reverse ids)", () => {
  const f = new Fam();
  const kid2 = f.p("Anak dari istri kedua", "female");
  const kid1 = f.p("Anak dari istri pertama", "male");
  const man = f.p("Pak Yusuf", "male");
  const w2 = f.p("Istri kedua (sekarang)", "female");
  const w1 = f.p("Istri pertama (cerai)", "female");
  f.marry(man, w2, {});
  f.link(man, kid2); f.link(w2, kid2);
  f.marry(man, w1, { end: "1980-01-01", reason: "divorce" });
  f.link(man, kid1); f.link(w1, kid1);
  const gp = f.p("Kakek", "male"); const gm = f.p("Nenek", "female");
  f.marry(gp, gm, {}); f.link(gp, man); f.link(gm, man);
  return f;
});

const cousinRemarriage = (hubGender) => () => {
  const f = new Fam();
  const [h, w] = founders(f, "Mbah Kakung", "Mbah Putri", 1920);
  const a = f.kid([h, w], "Pakde", "male", { born: "1945-01-01" });
  const b = f.kid([h, w], "Bulik", "female", { born: "1948-01-01" });
  const aw = f.p("Bude", "female", { born: "1946-01-01" });
  const bh = f.p("Paklik", "male", { born: "1946-01-01" });
  f.marry(a, aw, { start: "1966-01-01" });
  f.marry(bh, b, { start: "1968-01-01" });
  const hub = f.kid([a, aw], hubGender === "male" ? "Gatot" : "Gita", hubGender, { born: "1967-01-01" });
  f.kid([a, aw], "Saudara hub", "female", { born: "1970-01-01" });
  f.kid([bh, b], "Galih", "male", { born: "1969-01-01" });
  const cous = f.kid([bh, b], hubGender === "male" ? "Gendis" : "Gilang", hubGender === "male" ? "female" : "male", { born: "1968-06-01" });
  f.kid([bh, b], "Ganis", "female", { born: "1975-01-01" });
  const first = f.p(hubGender === "male" ? "Nur (cerai)" : "Nono (cerai)", hubGender === "male" ? "female" : "male", { born: "1966-01-01" });
  f.marry(hub, first, { start: "1988-01-01", end: "1993-01-01", reason: "divorce" });
  f.marry(hub, cous, { start: "1996-01-01" });
  f.kid([hub, first], "Anak pertama", "male", { born: "1990-01-01" });
  f.kid([hub, cous], "Anak dari sepupu", "female", { born: "1998-01-01" });
  return f;
};
def("n14b-man-divorces-then-marries-cousin", "Sequential: a man divorces, then marries his first cousin (no polygamy)", cousinRemarriage("male"));
def("n14c-woman-divorces-then-marries-cousin", "Sequential: a woman divorces, then marries her first cousin", cousinRemarriage("female"));

// ------------------------------------------------------------ structures runner
