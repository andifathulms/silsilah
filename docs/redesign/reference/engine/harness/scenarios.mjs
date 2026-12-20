// The 20 family structures from the audit brief (+ a few variants), as data.
import { Fam, bigFamily } from "./fam.mjs";
import { S as REVIEW2 } from "./structures2.mjs";

export const scenarios = [];
const def = (id, title, build, extra = {}) => scenarios.push({ id, title, build, ...extra });

// Founders helper: a couple at the top so lineage mode has a root.
function founders(f, a = "Darmo", b = "Siti") {
  const h = f.p(a, "male", { born: "1935-01-01", died: "2001-01-01" });
  const w = f.p(b, "female", { born: "1938-01-01", died: "2010-01-01" });
  f.marry(h, w, { start: "1958-01-01" });
  return [h, w];
}

def("01-monogamous", "1 Monogamous couple with children", () => {
  const f = new Fam();
  const [h, w] = founders(f);
  const a = f.kid([h, w], "Ahmad", "male", { born: "1960-02-01" });
  const d = f.kid([h, w], "Dewi", "female", { born: "1963-05-01" });
  f.kid([h, w], "Bayu", "male", { born: "1966-08-01" });
  const n = f.p("Nur", "female", { born: "1962-01-01" });
  f.marry(a, n, { start: "1985-01-01" });
  f.kid([a, n], "Rizki", "male", { born: "1987-01-01" });
  f.kid([a, n], "Salsa", "female", { born: "1990-01-01" });
  const j = f.p("Joko", "male", { born: "1960-01-01" });
  f.marry(d, j);
  f.kid([d, j], "Tia", "female", { born: "1992-01-01" });
  return f;
});

def("02-widower-remarries", "2 Remarriage after a spouse died (widower and widow)", () => {
  const f = new Fam();
  const [h, w] = founders(f);
  const a = f.kid([h, w], "Ahmad", "male", { born: "1960-02-01" });
  f.kid([h, w], "Dewi", "female", { born: "1963-05-01" });
  const w1 = f.p("Sri (alm.)", "female", { born: "1962-01-01", died: "1990-01-01" });
  const w2 = f.p("Wati", "female", { born: "1965-01-01" });
  f.marry(a, w1, { start: "1984-01-01", end: "1990-01-01", reason: "death" });
  f.marry(a, w2, { start: "1992-01-01" });
  f.kid([a, w1], "Budi", "male", { born: "1985-01-01" });
  f.kid([a, w1], "Citra", "female", { born: "1988-01-01" });
  f.kid([a, w2], "Eka", "female", { born: "1993-01-01" });
  f.kid([a, w2], "Fajar", "male", { born: "1996-01-01" });
  return f;
});

def("03-divorce-both-remarry", "3 Divorce; both ex-spouses remarry and have more children (blended)", () => {
  const f = new Fam();
  const [h, w] = founders(f);
  const a = f.kid([h, w], "Ahmad", "male", { born: "1960-02-01" });
  f.kid([h, w], "Dewi", "female", { born: "1963-05-01" });
  const nadia = f.p("Nadia", "female", { born: "1964-01-01" });
  const rina = f.p("Rina", "female", { born: "1970-01-01" });
  const surya = f.p("Surya", "male", { born: "1961-01-01" });
  const lestari = f.p("Lestari", "female", { born: "1963-01-01" });
  f.marry(a, nadia, { start: "1985-01-01", end: "1995-01-01", reason: "divorce" });
  f.marry(a, rina, { start: "1997-01-01" });
  f.marry(nadia, surya, { start: "1996-01-01" });
  f.marry(surya, lestari, { start: "1988-01-01", end: "1994-01-01", reason: "divorce" });
  f.kid([a, nadia], "Budi", "male", { born: "1986-01-01" });
  f.kid([a, nadia], "Citra", "female", { born: "1989-01-01" });
  f.kid([a, rina], "Eka", "female", { born: "1998-01-01" });
  f.kid([nadia, surya], "Fani", "female", { born: "1997-06-01" });
  f.kid([nadia, surya], "Gilang", "male", { born: "2000-01-01" });
  f.kid([surya, lestari], "Hadi", "male", { born: "1990-01-01" });
  return f;
});

def("04-polygamy-4-wives", "4 Polygamy: husband with 4 concurrent wives + a wife's child from an earlier husband", () => {
  const f = new Fam();
  const [h, w] = founders(f, "Haji Ismail", "Hajjah Rukmini");
  const umar = f.kid([h, w], "Haji Umar", "male", { born: "1930-01-01", died: "2000-01-01" });
  f.kid([h, w], "Halimah", "female", { born: "1933-01-01" });
  const aminah = f.p("Aminah", "female", { born: "1935-01-01" });
  const khadijah = f.p("Khadijah", "female", { born: "1937-01-01" });
  const fatimah = f.p("Fatimah", "female", { born: "1940-01-01" });
  const zainab = f.p("Zainab", "female", { born: "1945-01-01" });
  const salim = f.p("Salim (alm.)", "male", { born: "1930-01-01", died: "1958-01-01" });
  f.marry(umar, aminah, { start: "1955-01-01" });
  f.marry(umar, khadijah, { start: "1960-01-01" });
  f.marry(umar, fatimah, { start: "1965-01-01" });
  f.marry(umar, zainab, { start: "1970-01-01" });
  f.marry(khadijah, salim, { start: "1954-01-01", end: "1958-01-01", reason: "death" });
  f.kid([salim, khadijah], "Rahmat", "male", { born: "1956-01-01" });
  f.kid([umar, aminah], "Abdul", "male", { born: "1956-06-01" });
  f.kid([umar, aminah], "Aisyah", "female", { born: "1958-01-01" });
  f.kid([umar, khadijah], "Kamal", "male", { born: "1961-01-01" });
  f.kid([umar, khadijah], "Kartini", "female", { born: "1963-01-01" });
  f.kid([umar, fatimah], "Faisal", "male", { born: "1966-01-01" });
  f.kid([umar, zainab], "Zaki", "male", { born: "1971-01-01" });
  f.kid([umar, zainab], "Zahra", "female", { born: "1973-01-01" });
  return f;
});

def("04b-polygamy-2-wives", "4b Polygamy: two concurrent wives, children per wife", () => {
  const f = new Fam();
  const [h, w] = founders(f, "Haji Ismail", "Hajjah Rukmini");
  const umar = f.kid([h, w], "Haji Umar", "male", { born: "1930-01-01" });
  const aminah = f.p("Aminah", "female", { born: "1935-01-01" });
  const khadijah = f.p("Khadijah", "female", { born: "1937-01-01" });
  f.marry(umar, aminah, { start: "1955-01-01" });
  f.marry(umar, khadijah, { start: "1960-01-01" });
  f.kid([umar, aminah], "Abdul", "male", { born: "1956-06-01" });
  f.kid([umar, aminah], "Aisyah", "female", { born: "1958-01-01" });
  f.kid([umar, khadijah], "Kamal", "male", { born: "1961-01-01" });
  f.kid([umar, khadijah], "Kartini", "female", { born: "1963-01-01" });
  return f;
});

def("04c-polygamy-3parents-default", "4c Polygamy + editor default: child linked to husband and BOTH wives (AddRelativeForm pre-checks every spouse)", () => {
  const f = new Fam();
  const [h, w] = founders(f, "Haji Ismail", "Hajjah Rukmini");
  const umar = f.kid([h, w], "Haji Umar", "male", { born: "1930-01-01" });
  const aminah = f.p("Aminah", "female", { born: "1935-01-01" });
  const khadijah = f.p("Khadijah", "female", { born: "1937-01-01" });
  f.marry(umar, aminah, { start: "1955-01-01" });
  f.marry(umar, khadijah, { start: "1960-01-01" });
  f.kid([umar, aminah], "Abdul", "male", { born: "1956-06-01" });
  f.kid([umar, aminah, khadijah], "Kamal (3 ortu)", "male", { born: "1961-01-01" });
  return f;
});

def("05-turun-ranjang", "5 Turun ranjang: widower marries his late wife's sister", () => {
  const f = new Fam();
  const [h, w] = founders(f, "Mbah Joyo", "Mbah Painem");
  const karta = f.kid([h, w], "Karta", "male", { born: "1950-01-01" });
  f.kid([h, w], "Karti", "female", { born: "1953-01-01" });
  const wiro = f.p("Mbah Wiro", "male", { born: "1928-01-01", died: "1990-01-01" });
  const sumi = f.p("Mbah Sumi", "female", { born: "1930-01-01", died: "1995-01-01" });
  f.marry(wiro, sumi);
  const sri = f.kid([wiro, sumi], "Sri (alm.)", "female", { born: "1952-01-01", died: "1979-01-01" });
  f.kid([wiro, sumi], "Tono", "male", { born: "1954-01-01" });
  const ani = f.kid([wiro, sumi], "Ani", "female", { born: "1956-01-01" });
  f.marry(karta, sri, { start: "1972-01-01", end: "1979-01-01", reason: "death" });
  f.marry(karta, ani, { start: "1981-01-01" });
  f.kid([karta, sri], "Agus", "male", { born: "1973-01-01" });
  f.kid([karta, sri], "Bunga", "female", { born: "1976-01-01" });
  f.kid([karta, ani], "Cahya", "female", { born: "1982-01-01" });
  f.kid([karta, ani], "Dimas", "male", { born: "1985-01-01" });
  return f;
});

def("06-brothers-marry-sisters", "6 Two brothers marry two sisters (double in-laws)", () => {
  const f = new Fam();
  const [h, w] = founders(f, "Pak Hadi", "Bu Hadi");
  const andi = f.kid([h, w], "Andi", "male", { born: "1960-01-01" });
  const bambang = f.kid([h, w], "Bambang", "male", { born: "1962-01-01" });
  f.kid([h, w], "Cahyo", "male", { born: "1965-01-01" });
  const rus = f.p("Pak Rusli", "male", { born: "1934-01-01" });
  const rusw = f.p("Bu Rusli", "female", { born: "1936-01-01" });
  f.marry(rus, rusw);
  const dina = f.kid([rus, rusw], "Dina", "female", { born: "1961-01-01" });
  const eva = f.kid([rus, rusw], "Eva", "female", { born: "1963-01-01" });
  f.kid([rus, rusw], "Fitri", "female", { born: "1966-01-01" });
  f.marry(andi, dina);
  f.marry(bambang, eva);
  f.kid([andi, dina], "Gani", "male", { born: "1985-01-01" });
  f.kid([andi, dina], "Hesti", "female", { born: "1987-01-01" });
  f.kid([bambang, eva], "Indra", "male", { born: "1986-01-01" });
  f.kid([bambang, eva], "Juwita", "female", { born: "1989-01-01" });
  return f;
});

def("07-unmarried-parents", "7 Unmarried parents (two parents, no spouse edge); father later marries someone else", () => {
  const f = new Fam();
  const [h, w] = founders(f);
  const rudi = f.kid([h, w], "Rudi", "male", { born: "1970-01-01" });
  f.kid([h, w], "Sari", "female", { born: "1972-01-01" });
  const maya = f.p("Maya", "female", { born: "1972-01-01" });
  const lina = f.p("Lina", "female", { born: "1975-01-01" });
  f.marry(rudi, lina, { start: "1998-01-01" });
  f.kid([rudi, maya], "Kevin", "male", { born: "1994-01-01" });
  f.kid([rudi, lina], "Laras", "female", { born: "1999-01-01" });
  f.kid([rudi, lina], "Mira", "female", { born: "2002-01-01" });
  return f;
});

def("08-single-parent", "8 A single known parent (father unknown); she later marries", () => {
  const f = new Fam();
  const [h, w] = founders(f);
  const sari = f.kid([h, w], "Sari", "female", { born: "1972-01-01" });
  f.kid([h, w], "Rudi", "male", { born: "1970-01-01" });
  const bowo = f.p("Bowo", "male", { born: "1970-01-01" });
  f.marry(sari, bowo, { start: "2000-01-01" });
  f.kid([sari], "Tika", "female", { born: "1995-01-01" });
  f.kid([sari, bowo], "Umi", "female", { born: "2001-01-01" });
  f.kid([sari, bowo], "Vino", "male", { born: "2004-01-01" });
  return f;
});

def("09-no-parents-and-unconnected", "9 People with no parents: married-in spouse, a lone unconnected person, an unconnected couple", () => {
  const f = new Fam();
  const [h, w] = founders(f);
  const a = f.kid([h, w], "Ahmad", "male", { born: "1960-02-01" });
  const n = f.p("Nur (menantu)", "female", { born: "1962-01-01" });
  f.marry(a, n);
  f.kid([a, n], "Rizki", "male", { born: "1987-01-01" });
  f.p("Pak Karyo (belum terhubung)", "male", { born: "1940-01-01" });
  const x = f.p("Bu Inah", "female");
  const y = f.p("Pak Inah", "male");
  f.marry(x, y);
  return f;
});

def("10-adopted-bio-in-tree", "10 Adopted child whose biological parents are also in the tree (4 parent edges)", () => {
  const f = new Fam();
  const [h, w] = founders(f);
  const a = f.kid([h, w], "Ahmad", "male", { born: "1960-02-01" });
  const d = f.kid([h, w], "Dewi", "female", { born: "1963-05-01" });
  const n = f.p("Nur", "female", { born: "1962-01-01" });
  const j = f.p("Joko", "male", { born: "1960-01-01" });
  f.marry(a, n);
  f.marry(d, j);
  f.kid([a, n], "Rizki", "male", { born: "1987-01-01" });
  const citra = f.kid([d, j], "Citra (diangkat Ahmad)", "female", { born: "1990-01-01" });
  f.link(a, citra, false);
  f.link(n, citra, false);
  f.kid([d, j], "Tia", "female", { born: "1993-01-01" });
  return f;
});

def("11-foster-raised", "11 Foster / raised child (non-biological, bio parents unknown); a single foster mother", () => {
  const f = new Fam();
  const [h, w] = founders(f);
  const a = f.kid([h, w], "Ahmad", "male", { born: "1960-02-01" });
  const d = f.kid([h, w], "Dewi", "female", { born: "1963-05-01" });
  const n = f.p("Nur", "female", { born: "1962-01-01" });
  f.marry(a, n);
  f.kid([a, n], "Rizki", "male", { born: "1987-01-01" });
  f.kid([a, n], "Fajar (anak asuh)", "male", { born: "1989-01-01", bio: false });
  f.kid([d], "Gita (anak angkat)", "female", { born: "1995-01-01", bio: false });
  return f;
});

def("12-step-child", "12 Step-child: wife's child from an earlier, unrecorded father (no edge to the husband)", () => {
  const f = new Fam();
  const [h, w] = founders(f);
  const a = f.kid([h, w], "Ahmad", "male", { born: "1960-02-01" });
  f.kid([h, w], "Dewi", "female", { born: "1963-05-01" });
  const rina = f.p("Rina", "female", { born: "1965-01-01" });
  f.marry(a, rina, { start: "1995-01-01" });
  f.kid([rina], "Gita (anak tiri)", "female", { born: "1988-01-01" });
  f.kid([a, rina], "Eka", "female", { born: "1996-01-01" });
  f.kid([a, rina], "Fani", "female", { born: "1999-01-01" });
  return f;
});

def("13-twins-triplets", "13 Twins and triplets (same birth date) mixed with birth_order", () => {
  const f = new Fam();
  const [h, w] = founders(f);
  f.kid([h, w], "Anak A", "male", { born: "1960-01-01" });
  f.kid([h, w], "Kembar B", "female", { born: "1962-05-05" });
  f.kid([h, w], "Kembar C", "female", { born: "1962-05-05" });
  f.kid([h, w], "Kembar3 D", "male", { born: "1965-03-03" });
  f.kid([h, w], "Kembar3 E", "male", { born: "1965-03-03" });
  f.kid([h, w], "Kembar3 F", "female", { born: "1965-03-03" });
  f.kid([h, w], "Bungsu G (anak ke-7)", "male", { order: 7 });
  f.kid([h, w], "Tanpa tanggal H", "female", {});
  return f;
});

def("13b-birth-order-twins", "13b Twins both marked anak ke-2 (same birth_order)", () => {
  const f = new Fam();
  const [h, w] = founders(f);
  f.kid([h, w], "Sulung (ke-1)", "male", { order: 1 });
  f.kid([h, w], "Kembar X (ke-2)", "female", { order: 2 });
  f.kid([h, w], "Kembar Y (ke-2)", "female", { order: 2 });
  f.kid([h, w], "Bungsu (ke-3)", "male", { order: 3 });
  return f;
});

def("14-infant-death", "14 A child who died in infancy", () => {
  const f = new Fam();
  const [h, w] = founders(f);
  f.kid([h, w], "Ahmad", "male", { born: "1960-02-01" });
  f.kid([h, w], "Bayi Laki-laki", "male", { born: "1962-03-01", died: "1962-04-01" });
  f.kid([h, w], "Dewi", "female", { born: "1964-05-01" });
  return f;
});

def("15-cousin-marriage", "15 First-cousin marriage (pedigree collapse)", () => {
  const f = new Fam();
  const [g1, g2] = founders(f, "Mbah Kakung", "Mbah Putri");
  const s1 = f.kid([g1, g2], "Slamet", "male", { born: "1960-01-01" });
  const s2 = f.kid([g1, g2], "Sumarni", "female", { born: "1962-01-01" });
  const w1 = f.p("Wulan", "female", { born: "1961-01-01" });
  const h2 = f.p("Harjo", "male", { born: "1959-01-01" });
  f.marry(s1, w1);
  f.marry(s2, h2);
  const ali = f.kid([s1, w1], "Ali", "male", { born: "1985-01-01" });
  f.kid([s1, w1], "Arif", "male", { born: "1987-01-01" });
  const bunga = f.kid([s2, h2], "Bunga", "female", { born: "1986-01-01" });
  f.kid([s2, h2], "Bayu", "male", { born: "1988-01-01" });
  f.marry(ali, bunga, { start: "2010-01-01" });
  f.kid([ali, bunga], "Cinta", "female", { born: "2012-01-01" });
  f.kid([ali, bunga], "Dafa", "male", { born: "2015-01-01" });
  return f;
}, { pedigreeOf: "Cinta" });

def("15b-cross-generation-marriage", "15b Marriage across generations (a man marries his cousin's daughter)", () => {
  const f = new Fam();
  const [g1, g2] = founders(f, "Mbah Kakung", "Mbah Putri");
  const s1 = f.kid([g1, g2], "Slamet", "male", { born: "1940-01-01" });
  const s2 = f.kid([g1, g2], "Sumarni", "female", { born: "1942-01-01" });
  f.kid([g1, g2], "Sutrisno", "male", { born: "1945-01-01" });
  const w1 = f.p("Wulan", "female", { born: "1941-01-01" });
  const h2 = f.p("Harjo", "male", { born: "1939-01-01" });
  f.marry(s1, w1);
  f.marry(s2, h2);
  const ali = f.kid([s1, w1], "Ali", "male", { born: "1962-01-01" });
  f.kid([s1, w1], "Arif", "male", { born: "1965-01-01" });
  const bunga = f.kid([s2, h2], "Bunga", "female", { born: "1963-01-01" });
  const bh = f.p("Budi", "male", { born: "1960-01-01" });
  f.marry(bunga, bh);
  const cici = f.kid([bunga, bh], "Cici", "female", { born: "1984-01-01" });
  f.marry(ali, cici, { start: "2005-01-01" });
  f.kid([ali, cici], "Dafa", "male", { born: "2006-01-01" });
  return f;
}, { pedigreeOf: "Dafa" });

def("16-married-in-with-family", "16 Married-in spouse whose own parents and siblings are in the tree", () => {
  const f = new Fam();
  const [h, w] = founders(f);
  const a = f.kid([h, w], "Ahmad", "male", { born: "1960-02-01" });
  f.kid([h, w], "Dewi", "female", { born: "1963-05-01" });
  f.kid([h, w], "Bayu", "male", { born: "1966-08-01" });
  const k = f.p("Pak Karim", "male", { born: "1934-01-01" });
  const kw = f.p("Bu Karim", "female", { born: "1937-01-01" });
  f.marry(k, kw);
  f.kid([k, kw], "Nadia", "female", { born: "1958-01-01" });
  const nur = f.kid([k, kw], "Nur", "female", { born: "1962-01-01" });
  f.kid([k, kw], "Nanda", "male", { born: "1965-01-01" });
  f.marry(a, nur);
  f.kid([a, nur], "Rizki", "male", { born: "1987-01-01" });
  f.kid([a, nur], "Salsa", "female", { born: "1990-01-01" });
  return f;
});

def("17-very-wide", "17 Very wide family: 12 children, each with a spouse and 2-3 children", () => {
  const f = new Fam();
  const [h, w] = founders(f);
  for (let i = 0; i < 12; i++) {
    const c = f.kid([h, w], `Anak ${i + 1}`, i % 2 ? "female" : "male", { born: `${1958 + i * 2}-01-01` });
    const s = f.p(`Pasangan ${i + 1}`, i % 2 ? "male" : "female", { born: `${1958 + i * 2}-06-01` });
    f.marry(c, s);
    const n = 2 + (i % 2);
    for (let j = 0; j < n; j++) f.kid([c, s], `Cucu ${i + 1}.${j + 1}`, j % 2 ? "female" : "male", { born: `${1985 + i + j}-01-01` });
  }
  return f;
});

def("18-deep-lineage", "18 Deep lineage: 9 generations, 2 children per couple on the main line, married-in spouses (some with parents)", () => {
  const f = new Fam();
  let [h, w] = founders(f, "Ki Ageng", "Nyai Ageng");
  for (let g = 1; g <= 8; g++) {
    const a = f.kid([h, w], `G${g} Putra`, "male", { born: `${1800 + g * 25}-01-01` });
    const b = f.kid([h, w], `G${g} Putri`, "female", { born: `${1802 + g * 25}-01-01` });
    const sa = f.p(`G${g} Istri`, "female", { born: `${1801 + g * 25}-01-01` });
    f.marry(a, sa);
    if (g % 3 === 0) {
      // the married-in wife's parents are in the tree too
      const pa = f.p(`G${g} Besan`, "male");
      const pb = f.p(`G${g} Besan Ibu`, "female");
      f.marry(pa, pb);
      f.link(pa, sa);
      f.link(pb, sa);
    }
    const sb = f.p(`G${g} Suami`, "male");
    f.marry(b, sb);
    f.kid([b, sb], `G${g + 1} Cucu dari Putri`, "male", { born: `${1826 + g * 25}-01-01` });
    h = a;
    w = sa;
  }
  return f;
});

def("19-unknown-gender", "19 Unknown gender (empty) parents and children", () => {
  const f = new Fam();
  const a = f.p("Leluhur A", "");
  const b = f.p("Leluhur B", "");
  f.marry(a, b);
  const c = f.kid([a, b], "Anak C", "", { born: "1960-01-01" });
  f.kid([a, b], "Anak D", "male", { born: "1962-01-01" });
  const e = f.p("Pasangan E", "");
  f.marry(c, e);
  f.kid([c, e], "Cucu F", "", { born: "1990-01-01" });
  return f;
}, { pedigreeOf: "Cucu F" });

def("21-two-fathers", "21 Biological father + adoptive father, both male (pedigree sides)", () => {
  const f = new Fam();
  const [h, w] = founders(f);
  const a = f.kid([h, w], "Ahmad", "male", { born: "1960-02-01" });
  const n = f.p("Nur", "female", { born: "1962-01-01" });
  f.marry(a, n);
  const bio = f.p("Ayah kandung", "male", { born: "1958-01-01" });
  const kid = f.kid([n, bio], "Raka", "male", { born: "1984-01-01" });
  f.link(a, kid, false);
  return f;
}, { pedigreeOf: "Raka" });

// ---- round 2 additions -------------------------------------------------

def("02b-three-sequential-marriages", "2b Widower married three times in sequence (wives died)", () => {
  const f = new Fam();
  const [h0, w0] = founders(f);
  const h = f.kid([h0, w0], "Darmono", "male", { born: "1960-01-01" });
  f.kid([h0, w0], "Darmini", "female", { born: "1963-01-01" });
  const w1 = f.p("Sri (alm.)", "female", { born: "1962-01-01", died: "1985-01-01" });
  const w2 = f.p("Tini (alm.)", "female", { born: "1964-01-01", died: "1995-01-01" });
  const w3 = f.p("Yati", "female", { born: "1970-01-01" });
  f.marry(h, w1, { start: "1980-01-01", end: "1985-01-01", reason: "death" });
  f.marry(h, w2, { start: "1987-01-01", end: "1995-01-01", reason: "death" });
  f.marry(h, w3, { start: "1997-01-01" });
  f.kid([h, w1], "Anak Sri", "male", { born: "1981-01-01" });
  f.kid([h, w2], "Anak Tini 1", "female", { born: "1988-01-01" });
  f.kid([h, w2], "Anak Tini 2", "male", { born: "1990-01-01" });
  f.kid([h, w3], "Anak Yati", "female", { born: "1998-01-01" });
  return f;
});

def("02c-widow-remarries-with-children", "2c A widow (born into the family) remarries; children of both husbands", () => {
  const f = new Fam();
  const [h, w] = founders(f);
  f.kid([h, w], "Bayu", "male", { born: "1958-01-01" });
  const ratna = f.kid([h, w], "Ratna", "female", { born: "1960-01-01" });
  f.kid([h, w], "Wulan", "female", { born: "1964-01-01" });
  const h1 = f.p("Hasan (alm.)", "male", { born: "1955-01-01", died: "1990-01-01" });
  const h2 = f.p("Yusuf", "male", { born: "1957-01-01" });
  f.marry(ratna, h1, { start: "1980-01-01", end: "1990-01-01", reason: "death" });
  f.marry(ratna, h2, { start: "1993-01-01" });
  f.kid([ratna, h1], "Anak Hasan 1", "male", { born: "1981-01-01" });
  f.kid([ratna, h1], "Anak Hasan 2", "female", { born: "1984-01-01" });
  f.kid([ratna, h1], "Anak Hasan 3", "male", { born: "1988-01-01" });
  f.kid([ratna, h2], "Anak Yusuf", "female", { born: "1995-01-01" });
  return f;
});

def("04d-polygamy-4-wives-with-parents", "4d Polygamy: 4 wives, two of them with their parents in the tree", () => {
  const f = new Fam();
  const [h, w] = founders(f, "Haji Ismail", "Hajjah Rukmini");
  const umar = f.kid([h, w], "Haji Umar", "male", { born: "1930-01-01" });
  f.kid([h, w], "Halimah", "female", { born: "1933-01-01" });
  const wives = [];
  for (const [i, nm] of ["Aminah", "Khadijah", "Fatimah", "Zainab"].entries()) {
    let wf;
    if (i === 0 || i === 3) {
      const p1 = f.p(`Ayah ${nm}`, "male", { born: "1905-01-01" });
      const p2 = f.p(`Ibu ${nm}`, "female", { born: "1908-01-01" });
      f.marry(p1, p2);
      wf = f.kid([p1, p2], nm, "female", { born: `${1935 + i * 3}-01-01` });
      f.kid([p1, p2], `Adik ${nm}`, "male", { born: `${1937 + i * 3}-01-01` });
    } else wf = f.p(nm, "female", { born: `${1935 + i * 3}-01-01` });
    f.marry(umar, wf, { start: `${1955 + i * 5}-01-01` });
    wives.push(wf);
  }
  wives.forEach((wf, i) => {
    f.kid([umar, wf], `Anak ${i + 1}a`, "male", { born: `${1956 + i * 5}-01-01` });
    if (i % 2 === 0) f.kid([umar, wf], `Anak ${i + 1}b`, "female", { born: `${1958 + i * 5}-01-01` });
  });
  return f;
}, { pedigreeOf: "Anak 4a" });

def("07b-coparents-in-main-line", "7b Unmarried co-parents, neither married to anyone, inside the main line", () => {
  const f = new Fam();
  const [h, w] = founders(f);
  const a = f.kid([h, w], "Dodi", "male", { born: "1970-01-01" });
  f.kid([h, w], "Dina", "female", { born: "1973-01-01" });
  const m = f.p("Mira", "female", { born: "1972-01-01" });
  f.kid([a, m], "Raka", "male", { born: "1995-01-01" });
  f.kid([a, m], "Rani", "female", { born: "1997-01-01" });
  return f;
}, { pedigreeOf: "Rani" });

def("10b-raised-by-grandparents", "10b Grandparents adopt a grandchild (adoptive parents two rows up)", () => {
  const f = new Fam();
  const [h, w] = founders(f);
  const a = f.kid([h, w], "Ahmad", "male", { born: "1960-01-01" });
  const n = f.p("Nur", "female", { born: "1962-01-01" });
  f.marry(a, n);
  const c = f.kid([a, n], "Citra", "female", { born: "1985-01-01" });
  f.link(h, c, false);
  f.link(w, c, false);
  f.kid([a, n], "Dimas", "male", { born: "1988-01-01" });
  return f;
}, { pedigreeOf: "Citra" });

def("13c-triplets-distinct-orders", "13c Triplets with distinct birth orders 2,3,4 and one date; twins sharing anak ke-5", () => {
  const f = new Fam();
  const [h, w] = founders(f);
  f.kid([h, w], "Sulung", "male", { order: 1, born: "1960-01-01" });
  f.kid([h, w], "Kembar3 A (ke-2)", "female", { order: 2, born: "1962-02-02" });
  f.kid([h, w], "Kembar3 B (ke-3)", "male", { order: 3, born: "1962-02-02" });
  f.kid([h, w], "Kembar3 C (ke-4)", "female", { order: 4, born: "1962-02-02" });
  f.kid([h, w], "Kembar D (ke-5)", "male", { order: 5 });
  f.kid([h, w], "Kembar E (ke-5)", "male", { order: 5 });
  f.kid([h, w], "Bungsu", "female", { born: "1970-01-01" });
  return f;
});

def("18b-twelve-generations-bottom-up", "18b 12-generation chain entered bottom-up (youngest first, names sort youngest first)", () => {
  const f = new Fam();
  // Create the youngest first, then each parent couple above.
  let child = f.p("A gen12", "male", { born: "2010-01-01" });
  let sib = f.p("A gen12 adik", "female", { born: "2012-01-01" });
  for (let g = 11; g >= 1; g--) {
    const letter = String.fromCharCode(65 + (12 - g));
    const dad = f.p(`${letter} gen${g}`, "male", { born: `${1735 + g * 25}-01-01` });
    const mom = f.p(`${letter} gen${g} istri`, "female", { born: `${1737 + g * 25}-01-01` });
    f.marry(dad, mom);
    f.link(dad, child);
    f.link(mom, child);
    f.link(dad, sib);
    f.link(mom, sib);
    child = dad;
    sib = f.p(`${letter} gen${g} saudari`, "female", { born: `${1738 + g * 25}-01-01` });
  }
  // the top couple: gen0
  const t1 = f.p("Z gen0", "male", { born: "1700-01-01" });
  const t2 = f.p("Z gen0 istri", "female", { born: "1702-01-01" });
  f.marry(t1, t2);
  f.link(t1, child);
  f.link(t2, child);
  f.link(t1, sib);
  f.link(t2, sib);
  return f;
}, { pedigreeOf: "A gen12" });

def("20-two-founder-families", "20 Two founder families joined by one marriage", () => {
  const f = new Fam();
  const [a1, a2] = founders(f, "Pak Darmo", "Bu Darmo");
  const b1 = f.p("Pak Lubis", "male", { born: "1933-01-01" });
  const b2 = f.p("Bu Lubis", "female", { born: "1936-01-01" });
  f.marry(b1, b2, { start: "1956-01-01" });
  f.kid([a1, a2], "Agus", "male", { born: "1959-01-01" });
  const budi = f.kid([a1, a2], "Budi", "male", { born: "1961-01-01" });
  f.kid([a1, a2], "Cici", "female", { born: "1964-01-01" });
  f.kid([b1, b2], "Rahmat", "male", { born: "1957-01-01" });
  const sari = f.kid([b1, b2], "Sari", "female", { born: "1962-01-01" });
  f.kid([b1, b2], "Tuti", "female", { born: "1966-01-01" });
  f.marry(budi, sari, { start: "1986-01-01" });
  f.kid([budi, sari], "Bima", "male", { born: "1988-01-01" });
  f.kid([budi, sari], "Bunga", "female", { born: "1991-01-01" });
  return f;
}, { pedigreeOf: "Bima" });

def("22-isolated-person", "22 A tree with one person only, and a tree of a person plus an unconnected couple", () => {
  const f = new Fam();
  f.p("Satu-satunya", "female", { born: "1990-01-01" });
  return f;
});

def("23-adopted-by-aunt-bio-present", "23 Adopted by an aunt (single, non-biological) while the bio parents are present", () => {
  const f = new Fam();
  const [h, w] = founders(f);
  const a = f.kid([h, w], "Ahmad", "male", { born: "1960-01-01" });
  const aunt = f.kid([h, w], "Bibi Sari", "female", { born: "1962-01-01" });
  f.kid([h, w], "Bayu", "male", { born: "1965-01-01" });
  const n = f.p("Nur", "female", { born: "1961-01-01" });
  f.marry(a, n);
  const k = f.kid([a, n], "Kiki (diasuh Bibi Sari)", "female", { born: "1990-01-01" });
  f.link(aunt, k, false);
  f.kid([a, n], "Rio", "male", { born: "1992-01-01" });
  return f;
}, { pedigreeOf: "Kiki (diasuh Bibi Sari)" });

// ---- Structures from the adversarial review (REVIEW-1, harness/review-1.mjs).
const foundersR = (f, a = "Darmo", b = "Siti", y = 1935) => {
  const h = f.p(a, "male", { born: `${y}-03-01`, died: "2001-01-01" });
  const w = f.p(b, "female", { born: `${y + 3}-05-01`, died: "2010-01-01" });
  f.marry(h, w, { start: `${y + 22}-01-01` });
  return [h, w];
};

def("r01-polygamy-wives-with-prior-husbands", "4 wives; wives 2 and 3 had earlier husbands with children", () => {
  const f = new Fam();
  const [h, w] = foundersR(f);
  const umar = f.kid([h, w], "Umar", "male", { born: "1958-01-01" });
  f.kid([h, w], "Halimah", "female", { born: "1960-01-01" });
  f.kid([h, w], "Hasan", "male", { born: "1963-01-01" });
  const w1 = f.p("Aisyah", "female", { born: "1960-01-01" });
  const w2 = f.p("Fatimah", "female", { born: "1959-01-01" });
  const w3 = f.p("Khadijah", "female", { born: "1962-01-01" });
  const w4 = f.p("Zainab", "female", { born: "1970-01-01" });
  const x2 = f.p("Rahmat (alm.)", "male", { born: "1955-01-01", died: "1985-01-01" });
  const x3 = f.p("Slamet", "male", { born: "1957-01-01" });
  f.marry(x2, w2, { start: "1978-01-01", end: "1985-01-01", reason: "death" });
  f.marry(x3, w3, { start: "1980-01-01", end: "1987-01-01", reason: "divorce" });
  f.marry(umar, w1, { start: "1980-01-01" });
  f.marry(umar, w2, { start: "1988-01-01" });
  f.marry(umar, w3, { start: "1990-01-01" });
  f.marry(umar, w4, { start: "1995-01-01" });
  f.kid([x2, w2], "Rini (Rahmat)", "female", { born: "1979-01-01" });
  f.kid([x2, w2], "Rudi (Rahmat)", "male", { born: "1982-01-01" });
  f.kid([x3, w3], "Sinta (Slamet)", "female", { born: "1981-01-01" });
  f.kid([x3, w3], "Seno (Slamet)", "male", { born: "1984-01-01" });
  f.kid([umar, w1], "A1", "male", { born: "1981-01-01" });
  f.kid([umar, w1], "A2", "female", { born: "1983-01-01" });
  f.kid([umar, w2], "F1", "male", { born: "1989-01-01" });
  f.kid([umar, w3], "K1", "female", { born: "1991-01-01" });
  f.kid([umar, w3], "K2", "male", { born: "1993-01-01" });
  f.kid([umar, w4], "Z1", "female", { born: "1996-01-01" });
  return f;
});

def("r02-woman-three-husbands", "Born-in daughter married three times, children from each (divorce, death, current)", () => {
  const f = new Fam();
  const [h, w] = foundersR(f);
  f.kid([h, w], "Agus", "male", { born: "1957-01-01" });
  const ratna = f.kid([h, w], "Ratna", "female", { born: "1960-01-01" });
  f.kid([h, w], "Bambang", "male", { born: "1963-01-01" });
  const m1 = f.p("Hendra", "male", { born: "1958-01-01" });
  const m2 = f.p("Iwan (alm.)", "male", { born: "1957-01-01", died: "1992-01-01" });
  const m3 = f.p("Joko", "male", { born: "1955-01-01" });
  f.marry(ratna, m1, { start: "1980-01-01", end: "1984-01-01", reason: "divorce" });
  f.marry(ratna, m2, { start: "1985-01-01", end: "1992-01-01", reason: "death" });
  f.marry(ratna, m3, { start: "1994-01-01" });
  f.kid([ratna, m1], "H-kid1", "male", { born: "1981-01-01" });
  f.kid([ratna, m1], "H-kid2", "female", { born: "1983-01-01" });
  f.kid([ratna, m2], "I-kid1", "female", { born: "1986-01-01" });
  f.kid([ratna, m2], "I-kid2", "male", { born: "1989-01-01" });
  f.kid([ratna, m3], "J-kid1", "male", { born: "1995-01-01" });
  return f;
});

def("r03-adoption-in-polygamy", "Polygamy: wife 2 adopts wife 1's child (3 parents); couple H+W3 adopts an outsider", () => {
  const f = new Fam();
  const [h, w] = foundersR(f);
  const hub = f.kid([h, w], "Karim", "male", { born: "1958-01-01" });
  f.kid([h, w], "Sari", "female", { born: "1961-01-01" });
  const w1 = f.p("Wulan", "female", { born: "1960-01-01" });
  const w2 = f.p("Yanti", "female", { born: "1963-01-01" });
  const w3 = f.p("Rosa", "female", { born: "1966-01-01" });
  f.marry(hub, w1, { start: "1982-01-01", end: "1990-01-01", reason: "death" });
  f.marry(hub, w2, { start: "1991-01-01" });
  f.marry(hub, w3, { start: "1995-01-01" });
  const a = f.kid([hub, w1], "Anak Wulan 1", "male", { born: "1983-01-01" });
  f.kid([hub, w1], "Anak Wulan 2", "female", { born: "1986-01-01" });
  f.link(w2, a, false); // stepmother adopts
  f.kid([hub, w2], "Anak Yanti", "female", { born: "1992-01-01" });
  f.kid([hub, w3], "Anak angkat Rosa", "male", { born: "1990-01-01", bio: false });
  f.kid([hub, w3], "Anak Rosa", "female", { born: "1997-01-01" });
  return f;
}, { pedigreeOf: "Anak Wulan 1" });

def("r04-double-cousin-turun-ranjang", "Cousin marriage two generations deep plus turun ranjang", () => {
  const f = new Fam();
  const [h, w] = foundersR(f);
  const a = f.kid([h, w], "Ahmad", "male", { born: "1958-01-01" });
  const b = f.kid([h, w], "Badriah", "female", { born: "1960-01-01" });
  const sa = f.p("Nur", "female", { born: "1959-01-01" });
  const sb = f.p("Yusuf", "male", { born: "1957-01-01" });
  f.marry(a, sa, { start: "1980-01-01" });
  f.marry(sb, b, { start: "1981-01-01" });
  const a1 = f.kid([a, sa], "Arif", "male", { born: "1982-01-01" });
  const a2 = f.kid([a, sa], "Ani", "female", { born: "1985-01-01" });
  const b1 = f.kid([sb, b], "Bunga (alm.)", "female", { born: "1983-01-01", died: "2008-01-01" });
  const b2 = f.kid([sb, b], "Bintang", "female", { born: "1986-01-01" });
  const b3 = f.kid([sb, b], "Bayu", "male", { born: "1988-01-01" });
  f.marry(a1, b1, { start: "2004-01-01", end: "2008-01-01", reason: "death" }); // first cousins
  f.marry(a1, b2, { start: "2010-01-01" }); // turun ranjang (wife's sister, also a cousin)
  f.marry(b3, a2, { start: "2009-01-01" }); // cousins again
  const c1 = f.kid([a1, b1], "Cahya", "female", { born: "2005-01-01" });
  const c2 = f.kid([a1, b2], "Candra", "male", { born: "2011-01-01" });
  f.kid([a1, b2], "Citra", "female", { born: "2013-01-01" });
  const d1 = f.kid([b3, a2], "Dimas", "male", { born: "2010-01-01" });
  f.kid([b3, a2], "Dina", "female", { born: "2012-01-01" });
  f.marry(d1, c1, { start: "2030-01-01" }); // second-generation cousin marriage (double cousins)
  f.kid([d1, c1], "Elang", "male", { born: "2032-01-01" });
  void c2;
  return f;
}, { pedigreeOf: "Elang" });

def("r05-unmarried-then-married-others", "Child of unmarried parents; each parent later marries someone else and has children", () => {
  const f = new Fam();
  const [h, w] = foundersR(f);
  const a = f.kid([h, w], "Andi", "male", { born: "1960-01-01" });
  f.kid([h, w], "Lia", "female", { born: "1962-01-01" });
  const b = f.p("Bella", "female", { born: "1962-01-01" });
  f.kid([a, b], "Kiki", "female", { born: "1980-01-01" });
  const c = f.p("Cici", "female", { born: "1963-01-01" });
  const d = f.p("Dodi", "male", { born: "1960-01-01" });
  f.marry(a, c, { start: "1985-01-01" });
  f.marry(d, b, { start: "1984-01-01" });
  f.kid([a, c], "Andi+Cici 1", "male", { born: "1986-01-01" });
  f.kid([a, c], "Andi+Cici 2", "female", { born: "1988-01-01" });
  f.kid([d, b], "Dodi+Bella 1", "male", { born: "1985-01-01" });
  f.kid([d, b], "Dodi+Bella 2", "male", { born: "1987-01-01" });
  return f;
}, { pedigreeOf: "Kiki" });

def("r06-twelve-kids-twins-mixed", "12 children: twins in the middle, some orders, some dates, some nothing; year-only dates", () => {
  const f = new Fam();
  const [h, w] = foundersR(f);
  const spec = [
    ["K01", { born: "1958-02-01" }], ["K02", { order: 2 }], ["K03", { born: "1961-01-01" }], ["K04", {}],
    ["K05", { order: 5 }], ["K06a twin", { born: "1966-07-07" }], ["K06b twin", { born: "1966-07-07" }], ["K08", { order: 8 }],
    ["K09", { born: "1970-01-01", prec: "year" }], ["K10 (same yr as K09)", { born: "1970-01-01", prec: "year" }], ["K11", {}], ["K12", { order: 12 }],
  ];
  for (const [n, o] of spec) f.kid([h, w], n, n.endsWith("a twin") || n.includes("K0") ? "male" : "female", o);
  return f;
});

def("r07-inlaws-of-inlaws", "In-laws of in-laws: three chained families of besan", () => {
  const f = new Fam();
  const [h, w] = foundersR(f);
  const a = f.kid([h, w], "Adi", "male", { born: "1960-01-01" });
  f.kid([h, w], "Ayu", "female", { born: "1962-01-01" });
  const [p1, q1] = foundersR(f, "Besan1 Pak", "Besan1 Bu", 1937);
  const x = f.kid([p1, q1], "Xena", "female", { born: "1962-06-01" });
  const xs = f.kid([p1, q1], "Xaver", "male", { born: "1964-01-01" });
  f.marry(a, x, { start: "1985-01-01" });
  const [p2, q2] = foundersR(f, "Besan2 Pak", "Besan2 Bu", 1939);
  const y = f.kid([p2, q2], "Yuni", "female", { born: "1966-01-01" });
  const ys = f.kid([p2, q2], "Yoga", "male", { born: "1963-01-01" });
  f.marry(xs, y, { start: "1988-01-01" });
  const [p3, q3] = foundersR(f, "Besan3 Pak", "Besan3 Bu", 1936);
  const z = f.kid([p3, q3], "Zahra", "female", { born: "1965-01-01" });
  f.kid([p3, q3], "Zaki", "male", { born: "1968-01-01" });
  f.marry(ys, z, { start: "1990-01-01" });
  f.kid([a, x], "Adi+Xena 1", "male", { born: "1986-01-01" });
  f.kid([a, x], "Adi+Xena 2", "female", { born: "1989-01-01" });
  f.kid([xs, y], "Xaver+Yuni", "male", { born: "1990-01-01" });
  f.kid([ys, z], "Yoga+Zahra", "female", { born: "1992-01-01" });
  return f;
});

def("r08-15-generations-crossgen-top", "15-generation chain with a cross-generation marriage near the top", () => {
  const f = new Fam();
  const [h, w] = foundersR(f, "Mbah Buyut", "Nyai Buyut", 1800);
  const g1a = f.kid([h, w], "G1 Kakak", "male", { born: "1822-01-01" });
  const g1b = f.kid([h, w], "G1 Adik", "female", { born: "1826-01-01" });
  const s1 = f.p("G1 Istri", "female", { born: "1824-01-01" });
  f.marry(g1a, s1, { start: "1845-01-01" });
  const g2 = f.kid([g1a, s1], "G2 Putri", "female", { born: "1846-01-01" });
  // G1 Adik's husband is from outside; their son marries... no: G1 Adik herself later marries a G2-row person? use uncle-niece-ish cross gen:
  const sp = f.p("G1 Adik suami", "male", { born: "1820-01-01" });
  f.marry(sp, g1b, { start: "1844-01-01" });
  const g2b = f.kid([sp, g1b], "G2 Putra", "male", { born: "1845-01-01" });
  // cross-generation: G2 Putra marries G3 (daughter of G2 Putri)
  const g2c = f.p("G2 Putri suami", "male", { born: "1840-01-01" });
  f.marry(g2c, g2, { start: "1864-01-01" });
  const g3 = f.kid([g2c, g2], "G3 Putri", "female", { born: "1866-01-01" });
  f.marry(g2b, g3, { start: "1886-01-01" });
  let cur = [g2b, g3];
  let y = 1888;
  for (let g = 4; g <= 15; g++) {
    const k = f.kid(cur, `G${g} anak`, g % 2 ? "male" : "female", { born: `${y}-01-01` });
    f.kid(cur, `G${g} adik`, "female", { born: `${y + 3}-01-01` });
    const s = f.p(`G${g} pasangan`, g % 2 ? "female" : "male", { born: `${y}-01-01` });
    f.marry(k, s, { start: `${y + 22}-01-01` });
    cur = [k, s];
    y += 25;
  }
  return f;
}, { pedigreeOf: "G15 anak" });

def("r09-entered-child-first", "Entered child-first (youngest ids first), grandparents last, no dates", () => {
  const f = new Fam();
  const c1 = f.p("Cucu Satu", "female");
  const c2 = f.p("Cucu Dua", "male");
  const c3 = f.p("Cucu Tiga", "female");
  const p1 = f.p("Bapak", "male");
  const p2 = f.p("Ibu", "female");
  f.marry(p1, p2);
  for (const c of [c1, c2, c3]) { f.link(p1, c); f.link(p2, c); }
  const u1 = f.p("Paman", "male");
  const u1w = f.p("Bibi (istri Paman)", "female");
  f.marry(u1, u1w);
  const cc = f.p("Sepupu", "male");
  f.link(u1, cc); f.link(u1w, cc);
  const g1 = f.p("Kakek", "male");
  const g2 = f.p("Nenek", "female");
  f.marry(g1, g2);
  for (const c of [p1, u1]) { f.link(g1, c); f.link(g2, c); }
  const ig1 = f.p("Kakek dari Ibu", "male");
  const ig2 = f.p("Nenek dari Ibu", "female");
  f.marry(ig1, ig2);
  f.link(ig1, p2); f.link(ig2, p2);
  return f;
}, { pedigreeOf: "Cucu Dua" });

def("r10-three-founders-two-marriages", "Three founder families joined by two marriages", () => {
  const f = new Fam();
  const [a1, a2] = foundersR(f, "Pak Ali", "Bu Ali", 1935);
  const [b1, b2] = foundersR(f, "Pak Budi", "Bu Budi", 1936);
  const [c1, c2] = foundersR(f, "Pak Chandra", "Bu Chandra", 1937);
  const ak = [f.kid([a1, a2], "Ali-1", "male", { born: "1960-01-01" }), f.kid([a1, a2], "Ali-2", "female", { born: "1962-01-01" }), f.kid([a1, a2], "Ali-3", "male", { born: "1965-01-01" })];
  const bk = [f.kid([b1, b2], "Budi-1", "female", { born: "1961-01-01" }), f.kid([b1, b2], "Budi-2", "male", { born: "1963-01-01" }), f.kid([b1, b2], "Budi-3", "female", { born: "1966-01-01" })];
  const ck = [f.kid([c1, c2], "Chandra-1", "male", { born: "1962-01-01" }), f.kid([c1, c2], "Chandra-2", "female", { born: "1964-01-01" })];
  f.marry(ak[1], bk[1], { start: "1985-01-01" });
  f.marry(bk[2], ck[0], { start: "1988-01-01" });
  f.kid([bk[1], ak[1]], "AB-1", "male", { born: "1986-01-01" });
  f.kid([bk[1], ak[1]], "AB-2", "female", { born: "1988-01-01" });
  f.kid([ck[0], bk[2]], "BC-1", "female", { born: "1990-01-01" });
  const sp = f.p("Istri Ali-1", "female", { born: "1961-01-01" });
  f.marry(ak[0], sp, { start: "1984-01-01" });
  f.kid([ak[0], sp], "A1-kid", "male", { born: "1985-01-01" });
  return f;
}, { pedigreeOf: "AB-1" });

def("r11-bracket-wife-single-child", "Polygamy: wife 3 (bracketed) also has a child with an unrecorded father", () => {
  const f = new Fam();
  const [h, w] = foundersR(f);
  const hub = f.kid([h, w], "Hadi", "male", { born: "1958-01-01" });
  const ws = ["W1", "W2", "W3"].map((n, i) => f.p(n, "female", { born: `${1960 + i}-01-01` }));
  ws.forEach((x, i) => f.marry(hub, x, { start: `${1980 + i * 5}-01-01` }));
  f.kid([hub, ws[0]], "Hadi+W1", "male", { born: "1981-01-01" });
  f.kid([hub, ws[1]], "Hadi+W2", "male", { born: "1986-01-01" });
  f.kid([hub, ws[2]], "Hadi+W3 a", "female", { born: "1991-01-01" });
  f.kid([hub, ws[2]], "Hadi+W3 b", "female", { born: "1993-01-01" });
  f.kid([ws[2]], "W3 only (ayah tak diisi)", "male", { born: "1984-01-01" });
  f.kid([ws[0]], "W1 only (ayah tak diisi)", "male", { born: "1978-01-01" });
  f.kid([hub], "Hadi only (ibu tak diisi)", "female", { born: "1979-01-01" });
  return f;
});

def("r12-year-only-siblings", "Siblings with year-only birth dates in the same year (stored YYYY-01-01) are not twins", () => {
  const f = new Fam();
  const [h, w] = foundersR(f);
  f.kid([h, w], "Anak Jan 1960", "male", { born: "1960-01-01", prec: "year" });
  f.kid([h, w], "Anak Des 1960 (tahun saja)", "female", { born: "1960-01-01", prec: "year" });
  f.kid([h, w], "Anak 1962", "female", { born: "1962-01-01" });
  return f;
});

def("r13-marriage-cycle", "Two divorced couples swap partners (4-cycle of marriages)", () => {
  const f = new Fam();
  const [h, w] = foundersR(f);
  const a = f.kid([h, w], "Aris", "male", { born: "1960-01-01" });
  f.kid([h, w], "Ayu", "female", { born: "1962-01-01" });
  const b = f.p("Bea", "female", { born: "1961-01-01" });
  const c = f.p("Cahyo", "male", { born: "1959-01-01" });
  const d = f.p("Dian", "female", { born: "1963-01-01" });
  f.marry(a, b, { start: "1982-01-01", end: "1988-01-01", reason: "divorce" });
  f.marry(c, d, { start: "1983-01-01", end: "1989-01-01", reason: "divorce" });
  f.marry(a, d, { start: "1990-01-01" });
  f.marry(c, b, { start: "1991-01-01" });
  f.kid([a, b], "Aris+Bea", "male", { born: "1984-01-01" });
  f.kid([c, d], "Cahyo+Dian", "female", { born: "1985-01-01" });
  f.kid([a, d], "Aris+Dian", "male", { born: "1992-01-01" });
  f.kid([c, b], "Cahyo+Bea", "female", { born: "1993-01-01" });
  return f;
});

def("r14-hub-wife-second-husband-polygamous", "Woman married 3 times; her 2nd husband also has another wife", () => {
  const f = new Fam();
  const [h, w] = foundersR(f);
  const r = f.kid([h, w], "Rahma", "female", { born: "1960-01-01" });
  const m1 = f.p("M1", "male", { born: "1958-01-01" });
  const m2 = f.p("M2", "male", { born: "1955-01-01" });
  const m3 = f.p("M3", "male", { born: "1957-01-01" });
  const m2w = f.p("M2 istri lain", "female", { born: "1956-01-01" });
  f.marry(r, m1, { start: "1980-01-01", end: "1983-01-01", reason: "divorce" });
  f.marry(r, m2, { start: "1985-01-01", end: "1990-01-01", reason: "divorce" });
  f.marry(r, m3, { start: "1992-01-01" });
  f.marry(m2, m2w, { start: "1975-01-01" });
  f.kid([r, m1], "R+M1", "male", { born: "1981-01-01" });
  f.kid([r, m2], "R+M2", "female", { born: "1986-01-01" });
  f.kid([m2w, m2], "M2+lain 1", "male", { born: "1976-01-01" });
  f.kid([m2w, m2], "M2+lain 2", "male", { born: "1979-01-01" });
  f.kid([r, m3], "R+M3", "female", { born: "1993-01-01" });
  return f;
});

def("r15-grandfather-young-wife", "Grandfather remarries a woman of his grandchildren's generation; both families have children", () => {
  const f = new Fam();
  const [h, w] = foundersR(f, "Kakek Darmo", "Nenek Siti (alm.)", 1930);
  const a = f.kid([h, w], "Anak 1", "male", { born: "1955-01-01" });
  const sa = f.p("Menantu", "female", { born: "1957-01-01" });
  f.marry(a, sa, { start: "1978-01-01" });
  f.kid([a, sa], "Cucu 1", "male", { born: "1979-01-01" });
  f.kid([a, sa], "Cucu 2", "female", { born: "1982-01-01" });
  // young wife with her own parents in the tree (her father is Anak 1's friend: same row as Anak 1)
  const [yp, yq] = foundersR(f, "Pak Besan Muda", "Bu Besan Muda", 1956);
  const yw = f.kid([yp, yq], "Istri Muda", "female", { born: "1980-01-01" });
  f.marry(h, yw, { start: "2000-01-01" });
  f.kid([h, yw], "Anak Kakek muda", "male", { born: "2002-01-01" });
  return f;
}, { pedigreeOf: "Anak Kakek muda" });

def("r16-stepfather-adopts", "Bio parents recorded, mother remarries and the stepfather adopts (3 parents)", () => {
  const f = new Fam();
  const [h, w] = foundersR(f);
  const d = f.kid([h, w], "Dewi", "female", { born: "1962-01-01" });
  f.kid([h, w], "Dodi", "male", { born: "1959-01-01" });
  const bio = f.p("Ayah kandung", "male", { born: "1960-01-01" });
  const step = f.p("Ayah tiri", "male", { born: "1958-01-01" });
  f.marry(bio, d, { start: "1982-01-01", end: "1986-01-01", reason: "divorce" });
  f.marry(step, d, { start: "1988-01-01" });
  const c = f.kid([bio, d], "Anak (diadopsi ayah tiri)", "male", { born: "1983-01-01" });
  f.link(step, c, false);
  f.kid([step, d], "Adik tiri", "female", { born: "1990-01-01" });
  return f;
}, { pedigreeOf: "Anak (diadopsi ayah tiri)" });

def("r17-three-siblings-into-one-family", "Two brothers marry two sisters, their cousin marries the sisters' brother", () => {
  const f = new Fam();
  const [h, w] = foundersR(f);
  const [p, q] = foundersR(f, "Pak Seberang", "Bu Seberang", 1936);
  const b1 = f.kid([h, w], "Bro 1", "male", { born: "1958-01-01" });
  const b2 = f.kid([h, w], "Bro 2", "male", { born: "1961-01-01" });
  const sis = f.kid([h, w], "Sis", "female", { born: "1963-01-01" });
  const s1 = f.kid([p, q], "Sister 1", "female", { born: "1960-01-01" });
  const s2 = f.kid([p, q], "Sister 2", "female", { born: "1962-01-01" });
  const s3 = f.kid([p, q], "Brother S", "male", { born: "1964-01-01" });
  f.marry(b1, s1, { start: "1982-01-01" });
  f.marry(b2, s2, { start: "1985-01-01" });
  f.marry(s3, sis, { start: "1987-01-01" });
  f.kid([b1, s1], "B1S1", "male", { born: "1983-01-01" });
  f.kid([b2, s2], "B2S2", "female", { born: "1986-01-01" });
  f.kid([s3, sis], "S3Sis", "male", { born: "1988-01-01" });
  return f;
});

def("r18-widow-both-husbands-families", "Born-in widow: husband 1's family and husband 2's family both in the tree", () => {
  const f = new Fam();
  const [h, w] = foundersR(f);
  const r = f.kid([h, w], "Ratih", "female", { born: "1960-01-01" });
  f.kid([h, w], "Rudi", "male", { born: "1957-01-01" });
  const [p1, q1] = foundersR(f, "Ortu Suami1 Pak", "Ortu Suami1 Bu", 1933);
  const m1 = f.kid([p1, q1], "Suami1 (alm.)", "male", { born: "1958-01-01", died: "1988-01-01" });
  f.kid([p1, q1], "Adik Suami1", "female", { born: "1961-01-01" });
  const [p2, q2] = foundersR(f, "Ortu Suami2 Pak", "Ortu Suami2 Bu", 1934);
  const m2 = f.kid([p2, q2], "Suami2", "male", { born: "1956-01-01" });
  f.kid([p2, q2], "Kakak Suami2", "male", { born: "1953-01-01" });
  f.marry(m1, r, { start: "1980-01-01", end: "1988-01-01", reason: "death" });
  f.marry(m2, r, { start: "1990-01-01" });
  f.kid([m1, r], "S1R a", "male", { born: "1981-01-01" });
  f.kid([m1, r], "S1R b", "female", { born: "1984-01-01" });
  f.kid([m2, r], "S2R", "female", { born: "1991-01-01" });
  return f;
});

def("r19-hub-three-wives-all-with-parents", "Hub with 3 wives, every wife's parents and a sibling in the tree", () => {
  const f = new Fam();
  const [h, w] = foundersR(f);
  const hub = f.kid([h, w], "Hasyim", "male", { born: "1958-01-01" });
  f.kid([h, w], "Kakak Hasyim", "female", { born: "1955-01-01" });
  f.kid([h, w], "Adik Hasyim", "male", { born: "1962-01-01" });
  const wives = [];
  for (let i = 1; i <= 3; i++) {
    const [p, q] = foundersR(f, `Ayah W${i}`, `Ibu W${i}`, 1932 + i);
    const wf = f.kid([p, q], `W${i}`, "female", { born: `${1959 + i * 2}-01-01` });
    f.kid([p, q], `Saudara W${i}`, "male", { born: `${1960 + i * 2}-01-01` });
    f.marry(hub, wf, { start: `${1978 + i * 5}-01-01` });
    wives.push(wf);
  }
  wives.forEach((wf, i) => f.kid([hub, wf], `Anak W${i + 1}`, "male", { born: `${1980 + i * 5}-01-01` }));
  return f;
}, { pedigreeOf: "Anak W2" });

def("r20-adopted-niece-raised-by-uncle-bio-absent", "Orphan niece adopted by uncle+aunt; bio parents present; uncle has own kids (birth order)", () => {
  const f = new Fam();
  const [h, w] = foundersR(f);
  const a = f.kid([h, w], "Paman", "male", { born: "1958-01-01" });
  const b = f.kid([h, w], "Ayah (alm.)", "male", { born: "1961-01-01", died: "1990-01-01" });
  const aw = f.p("Bibi", "female", { born: "1960-01-01" });
  const bw = f.p("Ibu (alm.)", "female", { born: "1962-01-01", died: "1990-01-01" });
  f.marry(a, aw, { start: "1980-01-01" });
  f.marry(b, bw, { start: "1985-01-01" });
  f.kid([a, aw], "Sepupu 1", "male", { born: "1981-01-01" });
  const n = f.kid([b, bw], "Keponakan", "female", { born: "1987-01-01" });
  f.link(a, n, false);
  f.link(aw, n, false);
  f.kid([a, aw], "Sepupu 2", "female", { born: "1991-01-01" });
  return f;
}, { pedigreeOf: "Keponakan" });

def("r21-polygamy-mixed-birth-order-across-wives", "Polygamy: anak ke-N numbered per father across wives, one wife numbered per mother", () => {
  const f = new Fam();
  const [h, w] = foundersR(f);
  const hub = f.kid([h, w], "Haji Ali", "male", { born: "1950-01-01" });
  const w1 = f.p("Istri 1", "female", { born: "1952-01-01" });
  const w2 = f.p("Istri 2", "female", { born: "1955-01-01" });
  f.marry(hub, w1); // no dates on marriages (common)
  f.marry(hub, w2);
  f.kid([hub, w1], "ke-1", "male", { order: 1 });
  f.kid([hub, w1], "ke-3", "male", { order: 3 });
  f.kid([hub, w2], "ke-2", "female", { order: 2 });
  f.kid([hub, w2], "ke-4", "female", { order: 4 });
  return f;
});


// ---- Fix round 1 fixtures (REVIEW-1 B1, B3): bridges, twins.
// Darmo + Siti have five dated children; children KA and KB each marry a
// person whose parents are in the tree (optionally with a sibling).
function twoBesan(ka, kb, siblings) {
  const f = new Fam();
  const a = f.p("Darmo", "male", { born: "1930-01-01" });
  const b = f.p("Siti", "female", { born: "1933-01-01" });
  f.marry(a, b);
  const kids = ["Anak 1", "Anak 2", "Anak 3", "Anak 4", "Anak 5"].map((n, i) => f.kid([a, b], n, i % 2 ? "female" : "male", { born: `${1955 + i * 2}-01-01` }));
  const besan = (kid, label, y) => {
    const p = f.p(`Pak ${label}`, "male", { born: `${y}-01-01` });
    const q = f.p(`Bu ${label}`, "female", { born: `${y + 2}-01-01` });
    f.marry(p, q);
    const sp = f.kid([p, q], `${label} (menantu)`, f.people.find((x) => x.id === kid).gender === "male" ? "female" : "male", { born: `${y + 25}-01-01` });
    if (siblings) f.kid([p, q], `Saudara ${label}`, "male", { born: `${y + 28}-01-01` });
    f.marry(kid, sp, { start: `${y + 50}-01-01` });
    f.kid([kid, sp], `Cucu ${label}`, "female", { born: `${y + 52}-01-01` });
  };
  besan(kids[ka], "Besan A", 1931);
  besan(kids[kb], "Besan B", 1932);
  return f;
}
for (const [ka, kb] of [[3, 4], [0, 1], [1, 2], [0, 2], [2, 4]])
  for (const sib of [false, true])
    def(`b1-twobesan-k${ka}${kb}${sib ? "-sib" : ""}`, `B1: Anak ${ka + 1} and Anak ${kb + 1} marry into families whose parents are in the tree${sib ? " (in-laws have a sibling)" : ""}`, () => twoBesan(ka, kb, sib));

def("b1-three-sons-besan", "B1: three sons marry daughters of three besan families: one son takes the edge facing his wife's family (L2: husband left), the other two wives are reference cards under their parents", () => {
  const f = new Fam();
  const [h, w] = foundersR(f);
  const sons = [1, 2, 3].map((i) => f.kid([h, w], `Putra ${i}`, "male", { born: `${1958 + 2 * i}-01-01` }));
  f.kid([h, w], "Putri", "female", { born: "1959-01-01" });
  sons.forEach((s, i) => {
    const p = f.p(`Pak Besan ${i + 1}`, "male", { born: "1932-01-01" });
    const q = f.p(`Bu Besan ${i + 1}`, "female", { born: "1934-01-01" });
    f.marry(p, q);
    const d = f.kid([p, q], `Menantu ${i + 1}`, "female", { born: "1962-01-01" });
    f.kid([p, q], `Ipar ${i + 1}`, "male", { born: "1965-01-01" });
    f.marry(s, d, { start: `${1985 + i}-01-01` });
    f.kid([s, d], `Cucu ${i + 1}`, "male", { born: `${1988 + i}-01-01` });
  });
  return f;
});

def("b1-pinned-bridge-middle", "B1: a bridge child with anak ke-2 stays in place; its in-law family gets a reference card", () => {
  const f = new Fam();
  const [h, w] = foundersR(f);
  f.kid([h, w], "Anak ke-1", "male", { order: 1 });
  const b = f.kid([h, w], "Anak ke-2", "male", { order: 2 });
  f.kid([h, w], "Anak ke-3", "female", { order: 3 });
  const p = f.p("Pak Besan", "male", { born: "1932-01-01" });
  const q = f.p("Bu Besan", "female", { born: "1934-01-01" });
  f.marry(p, q);
  const d = f.kid([p, q], "Menantu", "female", { born: "1962-01-01" });
  f.kid([p, q], "Adik Menantu", "female", { born: "1964-01-01" });
  f.marry(b, d);
  f.kid([b, d], "Cucu", "male", { born: "1990-01-01" });
  return f;
});

def("b3-twin-bridge", "B3: one of twins marries the son of a family in the tree; the twins stay together", () => {
  const f = new Fam();
  const a = f.p("Darmo", "male", { born: "1930-01-01" });
  const b = f.p("Siti", "female", { born: "1933-01-01" });
  f.marry(a, b);
  f.kid([a, b], "Sulung", "male", { born: "1955-01-01" });
  const t1 = f.kid([a, b], "Kembar A", "female", { born: "1957-03-03" });
  f.kid([a, b], "Kembar B", "female", { born: "1957-03-03" });
  f.kid([a, b], "Anak 4", "male", { born: "1960-01-01" });
  f.kid([a, b], "Bungsu", "male", { born: "1963-01-01" });
  const p = f.p("Pak Besan", "male", { born: "1928-01-01" });
  const q = f.p("Bu Besan", "female", { born: "1931-01-01" });
  f.marry(p, q);
  const s = f.kid([p, q], "Suami Kembar A", "male", { born: "1955-01-01" });
  f.kid([p, q], "Adik Suami", "male", { born: "1958-01-01" });
  f.marry(s, t1, { start: "1978-01-01" });
  return f;
});

def("b3-twins-and-numbered", "B3: twins share a date, a sibling is anak ke-4: the numbered child never stands between the twins", () => {
  const f = new Fam();
  const [h, w] = foundersR(f);
  f.kid([h, w], "Satu", "male", { born: "1958-01-01" });
  f.kid([h, w], "Dua", "female", { born: "1960-01-01" });
  f.kid([h, w], "Kembar X", "male", { born: "1962-06-06" });
  f.kid([h, w], "Kembar Y", "male", { born: "1962-06-06" });
  f.kid([h, w], "Anak ke-4", "female", { order: 4 });
  f.kid([h, w], "Bungsu", "female", { born: "1968-01-01" });
  return f;
});

// spec 04e: fixture 04 with every marriage start removed (order key D4: the
// eldest child's birth date, then relationship id).
def("04e-polygamy-undated", "4e Polygamy as 04, no marriage dates", () => {
  const f = scenarios.find((x) => x.id === "04-polygamy-4-wives").build();
  for (const r of f.rels) if (r.type === "spouse") r.start_date = null;
  return f;
});

// ---------------------------------------------------------------- DECISIONS §8.7 fixture names
def("remarriage", "§8.7 Ahmad, Nadia 1990–2001 divorced, Rina from 2003: Nadia (ke-1) | Ahmad | Rina (ke-2)", () => {
  const f = new Fam();
  const [h, w] = founders(f);
  const a = f.kid([h, w], "Ahmad", "male", { born: "1962-01-01" });
  f.kid([h, w], "Dewi", "female", { born: "1965-01-01" });
  const n = f.p("Nadia", "female", { born: "1966-01-01" });
  const r = f.p("Rina", "female", { born: "1975-01-01" });
  f.marry(a, n, { start: "1990-01-01", end: "2001-01-01", reason: "divorce" });
  f.marry(a, r, { start: "2003-01-01" });
  f.kid([a, n], "Budi", "male", { born: "1991-03-01" });
  f.kid([a, n], "Citra", "female", { born: "1994-05-01" });
  f.kid([a, r], "Eka", "female", { born: "2004-08-01" });
  f.kid([a, r], "Fajar", "male", { born: "2007-02-01" });
  return f;
});
def("polygamy3", "§8.7 Hasan with Aminah, Fatma, Salmah: Aminah Fatma | Hasan | Salmah, Aminah's bracket under the row", () => {
  const f = new Fam();
  const [h, w] = founders(f, "Haji Ismail", "Hajjah Rukmini");
  const hasan = f.kid([h, w], "Hasan", "male", { born: "1938-01-01" });
  f.kid([h, w], "Halimah", "female", { born: "1941-01-01" });
  ["Aminah", "Fatma", "Salmah"].forEach((nm, i) => {
    const x = f.p(nm, "female", { born: `${1940 + i * 3}-01-01` });
    f.marry(hasan, x, { start: `${1962 + i * 4}-01-01` });
    f.kid([hasan, x], `Anak ${nm} 1`, "male", { born: `${1963 + i * 4}-01-01` });
    f.kid([hasan, x], `Anak ${nm} 2`, "female", { born: `${1965 + i * 4}-01-01` });
  });
  return f;
});
def("widowed", "§8.7 marriage ended by death: plain =, the deceased partner double-framed", () => {
  const f = new Fam();
  const [h, w] = founders(f);
  const a = f.kid([h, w], "Slamet", "male", { born: "1940-01-01", died: "2015-06-01" });
  const b = f.p("Sumi", "female", { born: "1943-01-01" });
  f.marry(a, b, { start: "1962-01-01", end: "2015-06-01", reason: "death" });
  f.kid([a, b], "Anak 1", "male", { born: "1963-01-01" });
  f.kid([a, b], "Anak 2", "female", { born: "1966-01-01" });
  return f;
});
def("coparents", "§8.7 unmarried co-parents: adjacent, co-parent bracket, no =", () => {
  const f = new Fam();
  const [h, w] = founders(f);
  const a = f.kid([h, w], "Rudi", "male", { born: "1975-01-01" });
  const b = f.p("Lia", "female", { born: "1978-01-01" });
  f.kid([a, b], "Anak Rudi-Lia", "female", { born: "2000-01-01" });
  f.kid([a, b], "Anak kedua", "male", { born: "2003-01-01" });
  return f;
});
def("adopted", "§8.7 Fajar adopted by Ahmad and Rina: ring + angkat, one place", () => {
  const f = new Fam();
  const [h, w] = founders(f);
  const a = f.kid([h, w], "Ahmad", "male", { born: "1962-01-01" });
  const r = f.p("Rina", "female", { born: "1965-01-01" });
  f.marry(a, r, { start: "1988-01-01" });
  f.kid([a, r], "Eka", "female", { born: "1990-01-01" });
  f.kid([a, r], "Fajar", "male", { born: "1992-01-01", bio: false });
  return f;
});
def("secondary", "§8.7 birth and adoptive parents both in the tree: hangs from the adoptive pair only, nothing drawn to Tono and Sari", () => {
  const f = new Fam();
  const [h, w] = founders(f);
  const tono = f.kid([h, w], "Tono", "male", { born: "1960-01-01" });
  const dewi = f.kid([h, w], "Bu Dewi", "female", { born: "1963-01-01" });
  const sari = f.p("Sari", "female", { born: "1962-01-01" });
  const pak = f.p("Pak Dewi", "male", { born: "1960-06-01" });
  f.marry(tono, sari, { start: "1985-01-01" });
  f.marry(pak, dewi, { start: "1986-01-01" });
  const c = f.kid([tono, sari], "Budi", "male", { born: "1988-01-01" });
  f.link(pak, c, false);
  f.link(dewi, c, false);
  f.kid([tono, sari], "Kakak Budi", "female", { born: "1986-06-01" });
  return f;
}, { pedigreeOf: "Budi" });
def("halfsib", "§8.7 Budi and Citra (Ahmad+Nadia) vs Eka (Ahmad+Rina): different couples of the shared parent", () => {
  const f = new Fam();
  const [h, w] = founders(f);
  const a = f.kid([h, w], "Ahmad", "male", { born: "1962-01-01" });
  const n = f.p("Nadia (alm.)", "female", { born: "1964-01-01", died: "1995-01-01" });
  const r = f.p("Rina", "female", { born: "1970-01-01" });
  f.marry(a, n, { start: "1988-01-01", end: "1995-01-01", reason: "death" });
  f.marry(a, r, { start: "1997-01-01" });
  f.kid([a, n], "Budi", "male", { born: "1989-01-01" });
  f.kid([a, n], "Citra", "female", { born: "1992-01-01" });
  f.kid([a, r], "Eka", "female", { born: "1998-01-01" });
  return f;
});
def("singleparent", "§8.7 one known parent: the stem drops from the parent's bottom centre", () => {
  const f = new Fam();
  const [h, w] = founders(f);
  const m = f.kid([h, w], "Wulan", "female", { born: "1970-01-01" });
  f.kid([h, w], "Adik Wulan", "male", { born: "1973-01-01" });
  f.kid([m], "Anak Wulan 1", "male", { born: "1995-01-01" });
  f.kid([m], "Anak Wulan 2", "female", { born: "1998-01-01" });
  return f;
});
def("pedigree-gaps", "§8.7 missing parents in Leluhur: dashed placeholders, father left", () => {
  const f = new Fam();
  const g = f.p("Kakek", "male", { born: "1930-01-01" });
  const a = f.kid([g], "Ayah", "male", { born: "1955-01-01" });
  const m = f.p("Ibu", "female", { born: "1958-01-01" });
  f.marry(a, m, { start: "1980-01-01" });
  f.kid([a, m], "Anak", "female", { born: "1982-01-01" });
  return f;
}, { pedigreeOf: "Anak" });
def("deceased", "§8.7 deceased people with full years", () => {
  const f = new Fam();
  const [h, w] = founders(f);
  f.kid([h, w], "Almarhum", "male", { born: "1940-03-12", died: "2015-06-01" });
  f.kid([h, w], "Hidup", "female", { born: "1944-01-01" });
  return f;
});
def("cousins", "§8.7 cousin marriage: drawn in full once, a reference card elsewhere when far", () => {
  const f = new Fam();
  const [h, w] = founders(f);
  const s1 = f.kid([h, w], "Putra", "male", { born: "1958-01-01" });
  const s2 = f.kid([h, w], "Putri", "female", { born: "1961-01-01" });
  const w1 = f.p("Istri Putra", "female", { born: "1960-01-01" });
  const h2 = f.p("Suami Putri", "male", { born: "1958-06-01" });
  f.marry(s1, w1, { start: "1980-01-01" });
  f.marry(h2, s2, { start: "1982-01-01" });
  const c1 = f.kid([s1, w1], "Sepupu A", "male", { born: "1981-01-01" });
  f.kid([s1, w1], "Adik A", "female", { born: "1984-01-01" });
  f.kid([h2, s2], "Kakak B", "male", { born: "1983-01-01" });
  const c2 = f.kid([h2, s2], "Sepupu B", "female", { born: "1985-01-01" });
  f.marry(c1, c2, { start: "2008-01-01" });
  f.kid([c1, c2], "Anak sepupu", "male", { born: "2010-01-01" });
  return f;
}, { pedigreeOf: "Anak sepupu" });
def("sibs12", "§8.7 large sibship: 12 children", () => {
  const f = new Fam();
  const [h, w] = founders(f);
  for (let i = 1; i <= 12; i++) f.kid([h, w], `Anak ${i}`, i % 2 ? "male" : "female", { born: `${1958 + i * 2}-01-01` });
  return f;
});
def("deep10", "§8.7 deep chain: 10 generations", () => {
  const f = new Fam();
  let par = founders(f);
  for (let g = 1; g <= 9; g++) {
    const c = f.kid(par, `Gen ${g}`, "male", { born: `${1935 + g * 25}-01-01` });
    const s = f.p(`Istri gen ${g}`, "female", { born: `${1937 + g * 25}-01-01` });
    f.marry(c, s, { start: `${1958 + g * 25}-01-01` });
    if (g % 3 === 0) f.kid(par, `Adik gen ${g}`, "female", { born: `${1938 + g * 25}-01-01` });
    par = [c, s];
  }
  return f;
}, { pedigreeOf: "Gen 9" });
def("forest", "§8.7 forest: three unrelated founding families", () => {
  const f = new Fam();
  for (const nm of ["Utara", "Tengah", "Selatan"]) {
    const [h, w] = founders(f, `Pak ${nm}`, `Bu ${nm}`);
    f.kid([h, w], `Anak ${nm} 1`, "male", { born: "1960-01-01" });
    f.kid([h, w], `Anak ${nm} 2`, "female", { born: "1963-01-01" });
  }
  return f;
});
def("wide600", "§8.7 wide: the 600-person synthetic family", () => bigFamily(600, 7, 7), { big: true });

// ---------------------------------------------------------------- BOARDS §1 (round-3 canvas)
// The fictional Keluarga Besar Rahman (BOARDS.md §1.2-1.3), member view. The
// pending proposal (Kirana) is a renderer ghost, not engine input.
export function rahman() {
  const f = new Fam();
  const bapak = f.p("H. Bapak Rahman", "male", { born: "1940-03-12", died: "2015-06-01" });
  const siti = f.p("Hj. Ibu Siti", "female", { born: "1943-01-01", died: "2020-01-15", prec: "about" });
  const ahmad = f.p("Ahmad Rahman", "male", { born: "1965-11-02", order: 1 });
  const dewi = f.p("Dewi Rahman, S.Pd.", "female", { born: "1968-04-19", order: 2 });
  const nadia = f.p("Nadia", "female", { born: "1967-02-10" });
  const rina = f.p("Rina", "female", { born: "1972-09-30" });
  const budi = f.p("Budi", "male", { born: "1992-01-05" });
  const citra = f.p("Citra", "female", { born: "1994-10-11" });
  const eka = f.p("Eka", "female", { born: "2005-12-01" });
  const fajar = f.p("Fajar", "male", { born: "2008-05-14" });
  const gita = f.p("Gita", "female", { born: "1993-07-07" });
  const hana = f.p("Hana", "female", { born: "2020-02-20" });
  f.marry(bapak, siti, { start: "1962-05-01", end: "2015-06-01", reason: "death" });
  for (const c of [ahmad, dewi]) {
    f.link(bapak, c);
    f.link(siti, c);
  }
  f.marry(ahmad, nadia, { start: "1990-06-01", end: "2001-03-15", reason: "divorce" });
  f.marry(ahmad, rina, { start: "2003-07-20" });
  for (const c of [budi, citra]) {
    f.link(ahmad, c);
    f.link(nadia, c);
  }
  f.link(ahmad, eka);
  f.link(rina, eka);
  f.link(ahmad, fajar, false);
  f.link(rina, fajar, false);
  f.marry(budi, gita, { start: "2018-11-11" });
  f.link(budi, hana);
  f.link(gita, hana);
  return f;
}
/** The Rahman share payload for redacted audiences (DECISIONS §11.13): R1
 * living spouse dates nulled, R2 the ended Ahmad–Nadia marriage (both living)
 * omitted, R4 living children keep only the primary parent set with
 * is_biological and dates nulled; ranks computed on the unredacted data. */
export function rahmanRedacted() {
  const f = rahman();
  const id = (n) => f.people.find((p) => p.name === n).id;
  for (const p of f.people) if (p.is_living) {
    p.birth_date = null;
    p.birth_date_precision = null;
  }
  const an = f.rels.find((r) => r.type === "spouse" && [r.person_a, r.person_b].includes(id("Ahmad Rahman")) && [r.person_a, r.person_b].includes(id("Nadia")));
  f.rels = f.rels.filter((r) => r !== an);
  for (const r of f.rels) {
    if (r.type === "spouse") {
      const living = [r.person_a, r.person_b].some((x) => f.people.find((p) => p.id === x).is_living);
      if (living) r.start_date = r.end_date = null;
    } else r.is_biological = true; // R4: nulled; the engine reads that as ordinary descent
  }
  const ar = f.rels.find((r) => r.type === "spouse" && [r.person_a, r.person_b].includes(id("Rina")));
  const ranks = {
    marriageRank: { [ar.id]: { [id("Ahmad Rahman")]: 2, [id("Rina")]: 1 } },
    coparents: [{ person_a: id("Ahmad Rahman"), person_b: id("Nadia"), marriage_rank: { [id("Ahmad Rahman")]: 1, [id("Nadia")]: 1 } }],
    siblingRank: { [id("Ahmad Rahman")]: 1, [id("Dewi Rahman, S.Pd.")]: 2, [id("Budi")]: 1, [id("Citra")]: 2, [id("Eka")]: 1, [id("Fajar")]: 2, [id("Hana")]: 1 },
  };
  return { f, ranks };
}
def("rahman", "BOARDS §1 Keluarga Besar Rahman (member view): remarriage, divorce, widowed, adopted, half siblings, married-in", rahman, { pedigreeOf: "Hana" });
def("rahman-v-remarriage", "BOARDS §1.7 rahman subset: Ahmad Rahman, Nadia, Rina, Budi, Citra, Eka", () => {
  const f = rahman();
  const keep = new Set(["Ahmad Rahman", "Nadia", "Rina", "Budi", "Citra", "Eka"].map((n) => f.people.find((p) => p.name === n).id));
  f.people = f.people.filter((p) => keep.has(p.id));
  f.rels = f.rels.filter((r) => keep.has(r.person_a) && keep.has(r.person_b));
  return f;
});
def("polygamy4", "BOARDS §1.7 polygamy4 = harness 04 (Haji Umar, four wives, Khadijah's earlier husband Salim)", () => scenarios.find((x) => x.id === "04-polygamy-4-wives").build());
def("polygamy3-boards", "BOARDS §1.7 polygamy3: Hasan 1938; Aminah 1940 (1962), Fatma 1945 (1968), Salmah 1950 (1975)", () => {
  const f = new Fam();
  const hasan = f.p("Hasan", "male", { born: "1938-01-01" });
  const kids = { Aminah: [["Yusuf", "male", 1963], ["Zahra", "female", 1966]], Fatma: [["Ilyas", "male", 1970]], Salmah: [["Rahmat", "male", 1977], ["Nur", "female", 1980]] };
  for (const [nm, born, wed] of [["Aminah", 1940, 1962], ["Fatma", 1945, 1968], ["Salmah", 1950, 1975]]) {
    const w = f.p(nm, "female", { born: `${born}-01-01` });
    f.marry(hasan, w, { start: `${wed}-01-01` });
    for (const [k, g, y] of kids[nm]) f.kid([hasan, w], k, g, { born: `${y}-01-01` });
  }
  return f;
});
// Lead A8: a hub whose wives 1 and 4 each had an earlier husband: both stand at
// the outer end of their side ("Salim | Khadijah | Aminah | Umar | Fatimah | Zainab | Rudi").
def("a8-two-secondary-wives", "A8: wives ke-1 and ke-4 each have an earlier husband: outer ends, earlier husbands beyond them", () => {
  const f = new Fam();
  const [h, w] = founders(f);
  const umar = f.kid([h, w], "Umar", "male", { born: "1930-01-01" });
  const ws = ["Khadijah", "Aminah", "Fatimah", "Zainab"].map((nm, i) => {
    const x = f.p(nm, "female", { born: `${1934 + i * 2}-01-01` });
    f.marry(umar, x, { start: `${1955 + i * 4}-01-01` });
    f.kid([umar, x], `Anak ${nm}`, i % 2 ? "female" : "male", { born: `${1957 + i * 4}-01-01` });
    return x;
  });
  const salim = f.p("Salim", "male", { born: "1928-01-01", died: "1953-01-01" });
  f.marry(salim, ws[0], { start: "1950-01-01", end: "1953-01-01", reason: "death" });
  f.kid([salim, ws[0]], "Anak Salim", "male", { born: "1951-01-01" });
  const rudi = f.p("Rudi", "male", { born: "1935-01-01" });
  f.marry(rudi, ws[3], { start: "1990-01-01" });
  f.kid([rudi, ws[3]], "Anak Rudi", "female", { born: "1991-01-01" });
  return f;
});

// The second reviewer's structures (REVIEW-2: n01–n20, n14b, n14c).
for (const s of REVIEW2) scenarios.push(s);
