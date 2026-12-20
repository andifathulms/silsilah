// Family DSL used by the scenarios and the tests (no imports).
export class Fam {
  constructor() {
    this.people = [];
    this.rels = [];
    this.nextId = 1;
    this.nextRel = 1;
  }
  p(name, gender = "", opts = {}) {
    const id = this.nextId++;
    this.people.push({
      id,
      tree: 1,
      name,
      gender,
      birth_date: opts.born ?? null,
      death_date: opts.died ?? null,
      is_living: opts.living ?? !opts.died,
      photo: null,
      notes: "",
      is_archived: false,
      created_at: "2026-01-01",
      birth_order: opts.order ?? null,
      birth_date_precision: opts.prec ?? "exact",
      nickname: opts.nick ?? "",
    });
    return id;
  }
  marry(a, b, opts = {}) {
    this.rels.push({
      id: this.nextRel++,
      tree: 1,
      type: "spouse",
      person_a: a,
      person_b: b,
      start_date: opts.start ?? null,
      end_date: opts.end ?? null,
      end_reason: opts.reason ?? "",
      is_biological: true,
    });
  }
  link(parent, child, bio = true) {
    this.rels.push({
      id: this.nextRel++,
      tree: 1,
      type: "parent_child",
      person_a: parent,
      person_b: child,
      start_date: null,
      end_date: null,
      is_biological: bio,
    });
  }
  kid(parents, name, gender = "", opts = {}) {
    const id = this.p(name, gender, opts);
    for (const par of parents) this.link(par, id, opts.bio ?? true);
    return id;
  }
  name(id) {
    return this.people.find((x) => x.id === id)?.name ?? `#${id}`;
  }
}


// Synthetic multi-generation family (in-laws with parents, remarriages, adoptions, deaths).
export function rng(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function bigFamily(target = 600, seed = 7, maxGen = 7) {
  const R = rng(seed);
  const f = new Fam();
  const pick = (a) => a[Math.floor(R() * a.length)];
  const names = ["Ahmad", "Budi", "Citra", "Dewi", "Eka", "Fajar", "Gita", "Hadi", "Indah", "Joko", "Kartika", "Lina", "Made", "Nur", "Oki", "Putri", "Rizki", "Sari", "Tono", "Umi", "Wati", "Yudi", "Zaki"];
  const name = (g) => `${pick(names)} ${g}.${f.nextId}`;
  const [h, w] = [f.p("Leluhur", "male", { born: "1880-01-01", died: "1950-01-01" }), f.p("Nyai Leluhur", "female", { born: "1885-01-01", died: "1955-01-01" })];
  f.marry(h, w, { start: "1905-01-01" });
  let frontier = [[h, w, 0]]; // couples (a, b|null) at generation g
  while (frontier.length && f.people.length < target) {
    const next = [];
    for (const [a, b, g] of frontier) {
      if (g >= maxGen || f.people.length >= target) continue;
      const nKids = g < 2 ? 3 + Math.floor(R() * 4) : Math.floor(R() * 5);
      const year = 1905 + (g + 1) * 25;
      for (let i = 0; i < nKids && f.people.length < target; i++) {
        const gender = R() < 0.5 ? "male" : "female";
        const parents = b != null && R() > 0.03 ? [a, b] : [a];
        const adopted = R() < 0.02;
        const kid = f.kid(parents, name(g + 1), gender, { born: `${year + i * 2}-0${1 + (i % 9)}-01`, bio: !adopted, died: R() < 0.04 ? `${year + i * 2}-06-01` : undefined });
        if (R() < 0.85) {
          const sp = f.p(name(g + 1), gender === "male" ? "female" : "male", { born: `${year + i * 2 - 1}-01-01` });
          f.marry(kid, sp, { start: `${year + 22 + i}-01-01` });
          if (R() < 0.12) {
            // the spouse's own parents (and a sibling) are in the tree too
            const pa = f.p(name(g), "male", { born: `${year - 25}-01-01` });
            const pb = f.p(name(g), "female", { born: `${year - 23}-01-01` });
            f.marry(pa, pb);
            f.link(pa, sp);
            f.link(pb, sp);
            f.kid([pa, pb], name(g + 1), R() < 0.5 ? "male" : "female", { born: `${year + 3}-01-01` });
          }
          next.push([kid, sp, g + 1]);
          if (R() < 0.06) {
            // remarriage: a second spouse with their own children
            const sp2 = f.p(name(g + 1), gender === "male" ? "female" : "male", { born: `${year + i * 2 + 5}-01-01` });
            f.marry(kid, sp2, { start: `${year + 40 + i}-01-01` });
            next.push([kid, sp2, g + 1]);
            if (gender === "male" && g < 3 && R() < 0.3) {
              const sp3 = f.p(name(g + 1), "female", { born: `${year + i * 2 + 9}-01-01` });
              f.marry(kid, sp3, { start: `${year + 45 + i}-01-01` });
              next.push([kid, sp3, g + 1]);
            }
          }
        } else if (R() < 0.3) next.push([kid, null, g + 1]);
      }
    }
    frontier = next;
  }
  return f;
}

// The second reviewer's random generator (review-2.mjs `random`, the fold and islands sweeps of lineage.test.mjs):
// a seeded family of about `target` people with remarriages, polygamy, co-parents, adoptions, twins, in-laws' parents
// and cousin or cross-generation marriages. Moved here from review-2.mjs (unchanged), which re-exports it.
export function gen2(seed, target) {
  const R = rng(seed);
  const f = new Fam();
  const pick = (a) => a[Math.floor(R() * a.length)];
  const gen = new Map(), yr = new Map();
  const married = new Map(); // id -> count
  const P = (g, gender, born) => {
    const u = R();
    const opts = {};
    if (u < 0.6) opts.born = `${born}-${String(1 + Math.floor(R() * 12)).padStart(2, "0")}-${String(1 + Math.floor(R() * 27)).padStart(2, "0")}`;
    else if (u < 0.75) { opts.born = `${born}-01-01`; opts.prec = "year"; }
    if (R() < 0.3) opts.order = 1 + Math.floor(R() * 7);
    if (R() < 0.08) opts.died = `${born + 40}-01-01`;
    const id = f.p(`Q${f.nextId}g${g}`, gender, opts);
    gen.set(id, g); yr.set(id, born);
    return id;
  };
  const wed = (a, b, start, end) => { f.marry(a, b, { start: R() < 0.8 ? `${start}-01-01` : null, end: end ? `${end}-01-01` : null, reason: end ? (R() < 0.5 ? "divorce" : "death") : "" }); married.set(a, (married.get(a) ?? 0) + 1); married.set(b, (married.get(b) ?? 0) + 1); };
  const single = []; // born-in unmarried people by generation, for cousin / cross-gen marriages
  let frontier = [];
  const nF = 1 + Math.floor(R() * 3);
  for (let i = 0; i < nF; i++) { const a = P(0, "male", 1900 + i * 2), b = P(0, "female", 1902 + i * 2); wed(a, b, 1925 + i); frontier.push({ ps: [a, b], g: 0 }); }
  if (R() < 0.3) { const a = frontier[0].ps[0]; const b2 = P(0, "female", 1910); wed(a, b2, 1935); frontier.push({ ps: [a, b2], g: 0 }); }
  while (frontier.length && f.people.length < target) {
    const next = [];
    for (const fam of frontier) {
      if (f.people.length >= target) break;
      const g = fam.g + 1;
      const base = yr.get(fam.ps[0]) + 24;
      const n = Math.floor(R() * 6) + (g <= 1 ? 1 : 0);
      for (let i = 0; i < n && f.people.length < target; i++) {
        const gender = R() < 0.5 ? "male" : "female";
        const kid = P(g, gender, base + i * 2);
        const adoptOut = R() < 0.03;
        for (const p of fam.ps) f.link(p, kid, !(adoptOut && R() < 0.5 && fam.ps.length === 2 && false));
        if (R() < 0.05) { // twins/triplets, same exact date
          const kp = f.people.find((x) => x.id === kid);
          const t = f.kid(fam.ps, `Q${f.nextId}g${g}tw`, R() < 0.5 ? gender : (gender === "male" ? "female" : "male"), { born: kp.birth_date ?? "1999-09-09", order: kp.birth_order });
          gen.set(t, g); yr.set(t, base + i * 2);
          if (R() < 0.2) { const t3 = f.kid(fam.ps, `Q${f.nextId}g${g}tr`, gender, { born: kp.birth_date ?? "1999-09-09", order: kp.birth_order }); gen.set(t3, g); yr.set(t3, base + i * 2); }
        }
        if (adoptOut && frontier.length > 1) { const o = pick(frontier.filter((x) => x !== fam)); if (o) for (const p of o.ps) f.link(p, kid, false); }
        const r = R();
        if (r < 0.5) {
          let sp;
          const cand = single.filter((u) => Math.abs(gen.get(u) - g) <= (R() < 0.15 ? 1 : 0) && f.people.find((x) => x.id === u).gender !== gender && !(married.get(u)));
          if (R() < 0.1 && cand.length) { sp = pick(cand); single.splice(single.indexOf(sp), 1); }
          else {
            sp = P(g, gender === "male" ? "female" : "male", base + i * 2 + (gender === "male" ? 2 : -2));
            if (R() < 0.2) { const pa = P(g - 1, "male", base - 26), pb = P(g - 1, "female", base - 24); wed(pa, pb, base - 2); f.link(pa, sp); f.link(pb, sp); const ns = Math.floor(R() * 3); for (let k = 0; k < ns; k++) { const sib = P(g, R() < 0.5 ? "male" : "female", base + k * 3); f.link(pa, sib); f.link(pb, sib); single.push(sib); } }
            if (R() < 0.12) { const ex = P(g, gender, base + i * 2); wed(ex, sp, base + i * 2 + 18, base + i * 2 + 21); const sk = P(g + 1, R() < 0.5 ? "male" : "female", base + i * 2 + 19); f.link(ex, sk); f.link(sp, sk); }
          }
          const ended = R() < 0.15;
          wed(kid, sp, base + i * 2 + 22, ended ? base + i * 2 + 30 : null);
          next.push({ ps: [kid, sp], g });
          if (R() < 0.18) { // remarriage (women too) or polygamy (men)
            const k = gender === "male" && R() < 0.4 ? 1 + Math.floor(R() * 3) : 1;
            for (let j = 0; j < k; j++) {
              const s2 = P(g, gender === "male" ? "female" : "male", base + i * 2 + 4 + j);
              wed(kid, s2, base + i * 2 + 32 + j * 3, null);
              next.push({ ps: [kid, s2], g });
              if (R() < 0.25) { const ex = P(g, gender, base + i * 2); wed(ex, s2, base + i * 2 + 24, base + i * 2 + 29); const k2 = P(g + 1, "female", base + i * 2 + 26); f.link(ex, k2); f.link(s2, k2); }
            }
          }
          if (R() < 0.05) { const o = P(g + 1, R() < 0.5 ? "male" : "female", base + i * 2 + 30); f.link(kid, o, false); f.link(sp, o, false); }
          if (R() < 0.03) { const o = P(g + 1, "male", base + i * 2 + 30); f.link(sp, o); f.link(kid, o, false); } // step-parent adoption
        } else if (r < 0.56) { const cp = P(g, gender === "male" ? "female" : "male", base + i * 2); next.push({ ps: [kid, cp], g }); }
        else if (r < 0.6) next.push({ ps: [kid], g });
        else single.push(kid);
      }
    }
    frontier = next;
  }
  return f;
}
