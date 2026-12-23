import type { Person, Relationship } from "./types";
import type { TreeLayout } from "./tree-layout";

/**
 * Garis keturunan: a silsilah is read from one founding couple downward.
 * People who married in belong to the tree, but their own parents and
 * siblings belong to *their* family's silsilah. This module decides who is
 * in the line being viewed, and how much family each visible person has
 * folded away (shown as a badge that switches the view to that family).
 *
 * A child in the line hangs from both of its parents (DECISIONS §12.11): the
 * other parent stands in the line like a spouse even when no marriage joins
 * them, as with an unmarried co-parent, or an in-law whose ended marriage a
 * Pembaca or public view leaves out and shows only as a co-parent link
 * (§11.13 R2). Ancestors are walked only through the parents each child is
 * drawn under (§12.13), so no line draws a card unconnected to the rest.
 * Keturunan includes co-parents the same way (§12.14), and the default line
 * starts from a founder by birth, not from a spouse who married in (§12.14).
 *
 * Folding (DECISIONS §12.12-§12.14) lives here too, so TreeView, the canvas
 * kit and the harness run the same code: a fold belongs to a family; it hides
 * every descendant, its parents stay where they are, joined through a
 * stand-in child the renderer gives the engine; the automatic folding and the
 * place of each "N anak" pill are decided here as well.
 */
export interface FamilyGraph {
  parents: Map<number, number[]>;
  children: Map<number, number[]>;
  spouses: Map<number, number[]>;
  byId: Map<number, Person>;
  /** Parent edges that are not biological (adoptive, raised): "parent>child". */
  nonBio: Set<string>;
  /** Parent links that say "diasuh" (asuh), "{parent}>{child}"; they are in `nonBio` too. */
  raised: Set<string>;
  /** Per married pair ("low:high"): the first wedding date and the pair's lowest spouse-row id. */
  marriages: Map<string, { start: string | null; id: number }>;
  /** Parent edges a pending proposal would add (`Relationship._pending`): "parent>child". */
  pendingEdges: Set<string>;
}

function push(m: Map<number, number[]>, k: number, v: number) {
  const a = m.get(k);
  if (!a) m.set(k, [v]);
  else if (!a.includes(v)) a.push(v);
}

const pairKey = (a: number, b: number) => (a < b ? `${a}:${b}` : `${b}:${a}`);

export function familyGraph(people: Person[], relationships: Relationship[]): FamilyGraph {
  const byId = new Map(people.map((p) => [p.id, p]));
  const parents = new Map<number, number[]>();
  const children = new Map<number, number[]>();
  const spouses = new Map<number, number[]>();
  const nonBio = new Set<string>();
  const raised = new Set<string>();
  const marriages = new Map<string, { start: string | null; id: number }>();
  const pendingEdges = new Set<string>();
  for (const r of relationships) {
    if (!byId.has(r.person_a) || !byId.has(r.person_b)) continue;
    if (r.type === "parent_child") {
      push(children, r.person_a, r.person_b);
      push(parents, r.person_b, r.person_a);
      if (r.is_biological === false) nonBio.add(`${r.person_a}>${r.person_b}`);
      if (r.is_biological === false && r.nonbio_kind === "raised") raised.add(`${r.person_a}>${r.person_b}`);
      if (r._pending != null) pendingEdges.add(`${r.person_a}>${r.person_b}`);
    } else {
      push(spouses, r.person_a, r.person_b);
      push(spouses, r.person_b, r.person_a);
      const k = pairKey(r.person_a, r.person_b);
      const m = marriages.get(k);
      if (!m) marriages.set(k, { start: r.start_date ?? null, id: r.id });
      else {
        if (r.start_date && (!m.start || r.start_date < m.start)) m.start = r.start_date;
        if (r.id < m.id) m.id = r.id;
      }
    }
  }
  return { parents, children, spouses, byId, nonBio, raised, marriages, pendingEdges };
}

function walk(start: number[], next: (id: number) => number[]): Set<number> {
  const seen = new Set<number>(start);
  const stack = [...start];
  while (stack.length) {
    const x = stack.pop()!;
    for (const n of next(x)) if (!seen.has(n)) {
      seen.add(n);
      stack.push(n);
    }
  }
  return seen;
}

const descendantsOf = (g: FamilyGraph, ids: number[]) => walk(ids, (x) => g.children.get(x) ?? []);
const ancestorsOf = (g: FamilyGraph, ids: number[]) => walk(ids, (x) => g.parents.get(x) ?? []);
/** Ancestors through the parents each child is drawn under (rule P): never an adopted person's birth parents. */
const drawnAncestorsOf = (g: FamilyGraph, ids: number[]) => walk(ids, (x) => drawnParents(g, x));

/**
 * The two parents a child is drawn under: the layout's rule P
 * (`lib/tree-layout.ts` choosePrimary). Adoptive parents plus a birth parent
 * married to one of them (step-parent adoption), else the birth parents; with
 * more than two, the married pair with the most shared children (then the
 * earlier wedding, then the lower relationship id), else the first man and
 * woman. Any other parent is a secondary parent: a chip, never a line.
 */
export function drawnParents(g: FamilyGraph, child: number): number[] {
  const all = [...(g.parents.get(child) ?? [])].sort((a, b) => a - b);
  // Raising parents (asuh) count only when nobody else is recorded (L10 item 3).
  const near = all.filter((p) => !g.raised.has(`${p}>${child}`));
  const ps = near.length ? near : all;
  const adoptive = ps.filter((p) => g.nonBio.has(`${p}>${child}`));
  const bio = ps.filter((p) => !g.nonBio.has(`${p}>${child}`));
  const cand = adoptive.length ? [...adoptive, ...bio.filter((b) => adoptive.some((a) => g.marriages.has(pairKey(a, b))))] : bio;
  if (cand.length <= 2) return [...cand].sort((a, b) => a - b);
  let best: { pair: number[]; shared: number; start: string; id: number } | null = null;
  for (let i = 0; i < cand.length; i++)
    for (let j = i + 1; j < cand.length; j++) {
      const m = g.marriages.get(pairKey(cand[i], cand[j]));
      if (!m) continue;
      const kj = new Set(g.children.get(cand[j]) ?? []);
      const shared = (g.children.get(cand[i]) ?? []).filter((k) => kj.has(k)).length;
      const start = m.start ?? "~";
      if (!best || shared > best.shared || (shared === best.shared && (start < best.start || (start === best.start && m.id < best.id))))
        best = { pair: [cand[i], cand[j]], shared, start, id: m.id };
    }
  if (best) return best.pair.sort((a, b) => a - b);
  const man = cand.find((p) => g.byId.get(p)?.gender === "male");
  const woman = cand.find((p) => g.byId.get(p)?.gender === "female");
  if (man != null && woman != null) return [man, woman].sort((a, b) => a - b);
  return cand.slice(0, 2);
}

/**
 * Who folds with whom (DECISIONS §12.12): a person's spouses and the other
 * parent of each child drawn under them (rule P), married or not. The fold
 * walk (`hiddenFor`) treats both alike, so folding a person hides the children
 * of every family they head, a co-parent family with no marriage edge
 * included.
 */
export function foldPartners(g: FamilyGraph): Map<number, number[]> {
  const out = new Map<number, number[]>();
  for (const [a, list] of g.spouses) for (const b of list) push(out, a, b);
  for (const c of g.byId.keys()) {
    const pair = drawnParents(g, c);
    if (pair.length === 2) {
      push(out, pair[0], pair[1]);
      push(out, pair[1], pair[0]);
    }
  }
  return out;
}

/** What the fold walk reads (`foldGraph`), built once per view. */
export interface FoldGraph {
  /** Everyone in the view, by id. */
  byId: Map<number, Person>;
  /** Everyone in the view, in id order. */
  ids: number[];
  /** Each person's drawn parents (rule P, `drawnParents`). */
  drawn: Map<number, number[]>;
  /** Each person's parents in the view, drawn or not (the automatic folding counts generations with them). */
  parents: Map<number, number[]>;
  /** Each person's children. */
  children: Map<number, number[]>;
  /** Who folds with whom (`foldPartners`). */
  partners: Map<number, number[]>;
  /**
   * Pending children (DECISIONS §8.7): a person a pending proposal would add, or one whose every parent edge in
   * the view is still a proposal. A fold never hides or counts them (§12.14).
   */
  pending: Set<number>;
}

/**
 * The fold graph of the people in view: build `g` from the view's people and
 * relationships (TreeView: the line, the focus set or the whole tree; the
 * canvas kit and the harness the same). On the view, an in-law whose own
 * parents are outside it (Garis keturunan) has no parents, so they fold with
 * their partner instead of floating up to the top row.
 */
export function foldGraph(g: FamilyGraph): FoldGraph {
  const ids = [...g.byId.keys()].sort((a, b) => a - b);
  const drawn = new Map<number, number[]>();
  const pending = new Set<number>();
  for (const id of ids) {
    const d = drawnParents(g, id);
    if (d.length) drawn.set(id, d);
    const ps = g.parents.get(id) ?? [];
    if (g.byId.get(id)?._pending != null || (ps.length > 0 && ps.every((p) => g.pendingEdges.has(`${p}>${id}`)))) pending.add(id);
  }
  return { byId: g.byId, ids, drawn, parents: g.parents, children: g.children, partners: foldPartners(g), pending };
}

/**
 * Everyone a set of folds hides (DECISIONS §12.12-§12.15). Folding hides every
 * descendant: a person is hidden when one of the parents they are drawn under
 * (rule P) is folded or hidden, whoever their other parent is. So folding a
 * person hides the children of every family they head and everything below
 * them, while the family's parents stay; a family the folded person does not
 * head stays open, even when one of its parents is the folded person's
 * partner (a wife's child from before the marriage, drawn under her alone, or
 * a step-child): it is not a descendant. A secondary parent (a birth parent
 * beside adoptive ones) is no line, so it neither hides nor keeps a child. An
 * in-law (no parents in the view) is hidden only when every partner is hidden;
 * one with another visible partner stays beside that partner, and the
 * children they had with the hidden line are hidden (the fold above holds
 * them). A pending child (`FoldGraph.pending`, §8.7) is never hidden by a
 * fold: only when none of the parents it hangs from is left in view. Nobody
 * is hidden for having no visible child: a parent whose children are all
 * folded stays, joined to their partner through the stand-in child
 * (`foldFamilies`, `withStandIns`). The partners (`FoldGraph.partners`) of the
 * people in `keep`, the people fold safety keeps in view (the root couple, the
 * centred person's line, recently edited people), are never hidden (§12.15),
 * so the children they have together stay too (r15: folding the root's young
 * wife's parents keeps her beside the root).
 */
export function hiddenFor(collapsed: Set<number>, fg: FoldGraph, keep: Iterable<number> = []): Set<number> {
  const hide = new Set<number>();
  if (collapsed.size === 0) return hide;
  const stays = new Set<number>();
  for (const k of keep) for (const p of fg.partners.get(k) ?? []) stays.add(p);
  let changed = true;
  while (changed) {
    changed = false;
    for (const id of fg.ids) {
      if (hide.has(id) || stays.has(id)) continue;
      const par = fg.drawn.get(id) ?? [];
      const partners = fg.partners.get(id) ?? [];
      const hit = par.length
        ? fg.pending.has(id)
          ? par.every((p) => hide.has(p))
          : par.some((p) => collapsed.has(p) || hide.has(p))
        : partners.length > 0 && partners.every((x) => hide.has(x));
      if (hit) {
        hide.add(id);
        changed = true;
      }
    }
  }
  return hide;
}

/**
 * The viewer's own folds once fold safety has had its say (spec-editor §3.4;
 * owner ruling 23 Dec 2026). A fold the viewer asks for (F, "Ciutkan anak",
 * a pill) is kept, even on the selected or centred person: it opens only
 * when someone it hides *becomes* protected, that is, is in `now` and was
 * not in `before` (found by search, added, edited). Then every fold above
 * that person opens, with the folds of its partners. "Hides" is read without
 * `keep`, which keeps the partners of kept people in view and would leave
 * such a fold half open. Returns `folds` itself when nothing opens.
 */
export function userFoldsAfter(
  folds: Set<number>,
  fg: FoldGraph,
  now: Iterable<number>,
  before: ReadonlySet<number>
): Set<number> {
  const hidden = hiddenFor(folds, fg);
  const opens = new Set<number>();
  const seen = new Set<number>();
  const walk = (x: number) => {
    if (seen.has(x)) return;
    seen.add(x);
    const up = fg.drawn.get(x) ?? [];
    if (!up.length) {
      for (const p of fg.partners.get(x) ?? []) walk(p);
      return;
    }
    for (const q of up) {
      if (folds.has(q)) opens.add(q);
      for (const p of fg.partners.get(q) ?? []) if (folds.has(p)) opens.add(p);
      if (hidden.has(q)) walk(q);
    }
  };
  for (const x of now) if (!before.has(x) && hidden.has(x)) walk(x);
  if (!opens.size) return folds;
  const drop = new Set([...opens, ...[...opens].flatMap((id) => fg.partners.get(id) ?? [])]);
  return new Set([...folds].filter((id) => !drop.has(id)));
}

/** A folded family (DECISIONS §12.13): its parents stay, joined, with the "N anak" pill under them. */
export interface FoldFamily {
  /** The family as it stands: its parents (rule P), "a:b" (or "a"), all in view. */
  key: string;
  /** Who a tap on its pill unfolds (TreeView `toggleCollapse`, which also opens a partner's fold): the folded parent. */
  id: number;
  /** Its parents (one or two), left where they are: the stand-in child hangs from them. */
  parents: number[];
  /** Its folded children, in id order (pending children never: §8.7). */
  kids: number[];
  /** How many people fold under it: the children and every hidden descendant (pending ones not counted). */
  folded: number;
  /** The stand-in child: the id of the first folded child (absent from the layout) and the eldest child's birth date. */
  standIn: number;
  born: string | null;
}

/**
 * The folded families of a view: the hidden children whose drawn parents
 * (rule P) are all still in view (so one of them is folded), grouped by those
 * parents, in the order of their first child's id. `shown` = the people laid
 * out (the view minus `hidden`). A hidden child with a hidden parent is below
 * another fold: that fold holds it (its pill counts and opens it), so it gets
 * no pill of its own (DECISIONS §12.14: folding Haji Ismail in 04 hides Kamal
 * and Kartini under his pill, while their mother Khadijah stays beside Salim).
 */
export function foldFamilies(collapsed: Set<number>, hidden: Set<number>, shown: Set<number>, fg: FoldGraph): FoldFamily[] {
  const fams = new Map<string, FoldFamily>();
  for (const k of fg.ids) {
    if (!hidden.has(k) || fg.pending.has(k)) continue;
    const drawn = fg.drawn.get(k) ?? [];
    if (!drawn.length || !drawn.every((p) => shown.has(p))) continue;
    const key = drawn.join(":");
    let f = fams.get(key);
    if (!f) {
      const id = drawn.find((p) => collapsed.has(p)) ?? drawn.find((p) => (fg.partners.get(p) ?? []).some((s) => collapsed.has(s))) ?? drawn[0];
      f = { key, id, parents: drawn, kids: [], folded: 0, standIn: k, born: null };
      fams.set(key, f);
    }
    f.kids.push(k);
    const b = fg.byId.get(k)?.birth_date ?? null;
    if (b && (f.born == null || b < f.born)) f.born = b;
  }
  for (const f of fams.values()) {
    const seen = new Set(f.kids);
    const stack = [...f.kids];
    while (stack.length)
      for (const c of fg.children.get(stack.pop()!) ?? [])
        if (hidden.has(c) && !fg.pending.has(c) && !seen.has(c)) {
          seen.add(c);
          stack.push(c);
        }
    f.folded = seen.size;
  }
  return [...fams.values()];
}

/** Stand-in edge ids: below every real id and every pending ghost id (`lib/proposals.ts` ghostId). */
const STAND_IN_EDGE = -1e12;

/**
 * The people and relationships to lay out with a stand-in child under every
 * folded family (DECISIONS §12.13): the engine places the family as if its
 * children were there, so its parents keep their places and stay joined (a
 * pair of co-parents too), and the pill gets the family's stem. The stand-in
 * has the first folded child's id and the eldest child's birth date, so rule
 * M orders the family's union exactly as before. It is never drawn
 * (`splitStandIns`).
 */
export function withStandIns(people: Person[], relationships: Relationship[], families: FoldFamily[]): [Person[], Relationship[]] {
  if (!families.length) return [people, relationships];
  const tree = people[0]?.tree ?? 0;
  const ps = people.slice();
  const rs = relationships.slice();
  families.forEach((f, i) => {
    ps.push({ id: f.standIn, tree, name: "", gender: "", birth_date: f.born, death_date: null, is_living: true, photo: null, notes: null, is_archived: false, created_at: "" });
    f.parents.forEach((p, j) =>
      rs.push({ id: STAND_IN_EDGE - 2 * i - j, tree, type: "parent_child", person_a: p, person_b: f.standIn, start_date: null, end_date: null, is_biological: true })
    );
  });
  return [ps, rs];
}

/** Where a folded family's stem is (`splitStandIns`): the "N anak" pill hangs on it. */
export interface FoldStem {
  /** The stem's x and where it starts (the couple line, the co-parent join, the bracket or the parent's card). */
  x: number;
  y: number;
  /** Where the stem meets the family's bar (the engine's `barY`). */
  barY: number;
  /** The family's place in the engine's family order (`TreeLayout.families`): later families' pills give way. */
  order: number;
  /** The stand-in's empty slot (a card's box the engine kept free), when the layout has it. */
  slot: { x: number; y: number; w: number; h: number } | null;
}

/**
 * A layout computed with stand-ins (`withStandIns`), as it is drawn: no
 * stand-in card and no family made of stand-ins only (a family that also has
 * a visible pending child keeps that child, its bar cut to it). `stems` holds
 * each folded family's stem (`FoldFamily.key` -> `FoldStem`): the "N anak"
 * pill hangs on it (`placeFoldPills`, DECISIONS §8.4).
 */
export function splitStandIns(L: TreeLayout, families: FoldFamily[]): { layout: TreeLayout; stems: Map<string, FoldStem> } {
  const stems = new Map<string, FoldStem>();
  if (!families.length) return { layout: L, stems };
  const of = new Map(families.map((f) => [f.standIn, f.key]));
  const W = L.geometry?.nodeW ?? 184;
  const H = L.geometry?.nodeH ?? 64;
  const nodeOf = new Map(L.nodes.map((n) => [n.id, n]));
  const families2: TreeLayout["families"] = [];
  L.families.forEach((f, order) => {
    const own = f.children.filter((c) => of.has(c));
    if (!own.length) {
      families2.push(f);
      return;
    }
    for (const c of own) {
      const n = nodeOf.get(c);
      stems.set(of.get(c)!, { x: f.stemX, y: f.stemY, barY: f.barY, order, slot: n ? { x: n.x, y: n.y, w: W, h: H } : null });
    }
    if (own.length === f.children.length && !f.refs?.length && !f.crossChildren?.length) return;
    const children = f.children.filter((c) => !of.has(c));
    const xs = [f.stemX, ...children.map((c) => (nodeOf.get(c)?.x ?? f.stemX - W / 2) + W / 2), ...(f.refs ?? []).map((q) => q.x)];
    for (const c of f.crossChildren ?? []) {
      const n = nodeOf.get(c);
      if (n) xs.push(n.x + W / 2);
    }
    families2.push({ ...f, children, barLo: Math.min(...xs), barHi: Math.max(...xs) });
  });
  const layout: TreeLayout = {
    ...L,
    nodes: L.nodes.filter((n) => !of.has(n.id)),
    childLinks: L.childLinks.filter((c) => !of.has(c.child)),
    families: families2,
  };
  return { layout, stems };
}

/**
 * The automatic folds of a view too wide for the screen (TreeView `autoFolds`;
 * DECISIONS §12.14 "Automatic folding is deterministic and earns its place").
 * `open` is the view laid out with nothing folded. Candidates come from its
 * families in the engine's order (never from the order people arrive in), one
 * per couple or pair of co-parents: the parent born deepest into the view
 * (the longest chain of parents in it), then the lower id. Nobody in `keep`
 * and no pending person is a candidate, and a family of pending children only
 * is none. Families fold from the youngest generation upward, a generation at
 * a time (the founders and their children never fold: generations 0 and 1),
 * until the drawn tree (`layout`, stand-ins included) is no wider than
 * `maxWidth`; a generation whose folds do not make the drawn tree narrower is
 * not folded, and then every fold whose opening would leave the drawn tree as
 * narrow is dropped (oldest generation first, in candidate order), so each
 * fold made earns its place. Costs one layout per generation tried and one
 * per fold kept. Widths are measured as drawn, with `keep` passed to
 * `hiddenFor` (DECISIONS §12.15: the partners of kept people stay). No fold
 * is kept under another fold (§12.15): those are dropped, and the folds left
 * are checked again as they will then be drawn. When the viewer opens an
 * automatic fold, the renderer runs `autoFold` again with `folded` (the
 * automatic folds in view) and `opened` (the ones the tap opens): the other
 * folds stay, only the people the opened folds hid can fold, by the same
 * rules, so a tap opens one generation at a time where the tree is too wide,
 * hides nobody who was in view and folds nothing that gains nothing.
 */
export function autoFold(
  people: Person[],
  relationships: Relationship[],
  fg: FoldGraph,
  open: TreeLayout,
  opts: {
    keep: Iterable<number>;
    maxWidth: number;
    layout: (people: Person[], relationships: Relationship[]) => TreeLayout;
    folded?: Iterable<number>;
    opened?: Iterable<number>;
  }
): Set<number> {
  if (open.width <= opts.maxWidth) return new Set<number>();
  const keep = new Set(opts.keep);
  const opened = new Set(opts.opened ?? []);
  const fixed = new Set([...(opts.folded ?? [])].filter((id) => !opened.has(id)));
  let fold = new Set(fixed);
  // After a tap, only the people the opened folds hid can fold.
  let revealed: Set<number> | null = null;
  if (opened.size) {
    const still = hiddenFor(fixed, fg, keep);
    revealed = new Set([...hiddenFor(new Set([...fixed, ...opened]), fg, keep)].filter((id) => !still.has(id)));
  }
  const depth = new Map<number, number>();
  const depthOf = (id: number, seen = new Set<number>()): number => {
    const known = depth.get(id);
    if (known != null) return known;
    if (seen.has(id)) return 0;
    seen.add(id);
    const ps = (fg.parents.get(id) ?? []).filter((x) => fg.byId.has(x));
    const d = ps.length ? Math.max(...ps.map((x) => depthOf(x, seen) + 1)) : 0;
    depth.set(id, d);
    return d;
  };
  for (const id of fg.ids) depthOf(id);
  const cands: number[] = [];
  const isCand = new Set<number>();
  for (const f of open.families) {
    const kids = [...f.children, ...(f.crossChildren ?? []), ...(f.refs ?? []).map((q) => q.id)].filter((c) => fg.byId.has(c) && !fg.pending.has(c));
    if (!kids.length) continue;
    const ps = f.parents.filter((p) => fg.byId.has(p) && !fg.pending.has(p)).sort((a, b) => depthOf(b) - depthOf(a) || a - b);
    const c = ps[0];
    if (c == null || keep.has(c) || (revealed && !revealed.has(c)) || isCand.has(c) || (fg.partners.get(c) ?? []).some((p) => isCand.has(p))) continue;
    cands.push(c);
    isCand.add(c);
  }
  const sub = (ids: Set<number>): [Person[], Relationship[]] => [
    people.filter((p) => ids.has(p.id)),
    relationships.filter((r) => ids.has(r.person_a) && ids.has(r.person_b)),
  ];
  const drawnWidth = (collapsed: Set<number>) => {
    const hidden = hiddenFor(collapsed, fg, keep);
    const shown = new Set(fg.ids.filter((id) => !hidden.has(id)));
    return opts.layout(...withStandIns(...sub(shown), foldFamilies(collapsed, hidden, shown, fg))).width;
  };
  let width = fixed.size ? drawnWidth(fold) : open.width;
  const levels = width <= opts.maxWidth ? [] : [...new Set(cands.map((id) => depthOf(id)))].filter((lv) => lv >= 2).sort((a, b) => b - a);
  for (const lv of levels) {
    const next = new Set(fold);
    for (const id of cands) if (depthOf(id) === lv) next.add(id);
    const w = drawnWidth(next);
    if (w > width - 0.5) continue;
    fold = next;
    width = w;
    if (w <= opts.maxWidth) break;
  }
  // Every fold made must make the drawn tree narrower: oldest generation first, in candidate order, a fold whose
  // opening leaves the width as it is (or narrower) is not made; the folds that stay after a tap stay. A fold under
  // another fold is skipped here and left out below (§12.15: opening the fold above runs the automatic folding again).
  const rank = (id: number) => (fixed.has(id) ? -1e9 + id : cands.indexOf(id));
  const order = () => [...fold].sort((a, b) => depthOf(a) - depthOf(b) || rank(a) - rank(b));
  for (const id of order()) {
    if (hiddenFor(fold, fg, keep).has(id)) continue;
    const next = new Set(fold);
    next.delete(id);
    const w = drawnWidth(next);
    if (w > width + 0.5) continue;
    fold = next;
    width = Math.min(width, w);
  }
  // No fold is kept under another fold (§12.15). When some were, and after a tap, the folds left are checked again as
  // they will be drawn, until none of them gains nothing.
  const under = hiddenFor(fold, fg, keep);
  if (!opened.size && ![...fold].some((id) => under.has(id))) return fold;
  fold = new Set([...fold].filter((id) => fixed.has(id) || !under.has(id)));
  for (let dropped = true; dropped; ) {
    dropped = false;
    for (const id of order()) {
      const next = new Set(fold);
      next.delete(id);
      const w = drawnWidth(next);
      if (w > width + 0.5) continue;
      fold = next;
      width = Math.min(width, w);
      dropped = true;
    }
  }
  return fold;
}

/** Something a fold pill must clear: a card, a line (as a thin box) or a chip; `own` = the union whose lines a pill may touch. */
export interface PillObstacle {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  /** The union ("a:b", ids in order) whose couple line, join, bracket or family lines these are. */
  own?: string;
  /** A card (or a reference card): a pill's stem never runs through one. */
  card?: boolean;
  /** The gap a pill keeps from it (default 4; the kit and TreeView keep 8 from a chip). */
  pad?: number;
}

/** A fold pill as drawn (DECISIONS §8.4, §12.13, §12.14). */
export interface FoldPill {
  key: string;
  /** The person a tap unfolds (`FoldFamily.id`). */
  id: number;
  parents: number[];
  /** The pill's centre x and top. */
  x: number;
  y: number;
  /** Where the family's stem starts (the line to the pill runs from there). */
  stemY: number;
  /**
   * The line from the parents to the pill's top centre: the family's own stem straight down, or, when no place on
   * the stem is clear, the family's line as the engine drew it to the stand-in child (stem, bar, drop), the pill in
   * the stand-in's empty slot.
   */
  path: [number, number][];
  w: number;
  h: number;
  children: number;
  descendants: number;
  /** No clear place: left 12 px below the pair (never in the fixtures and random trees measured). */
  blocked?: boolean;
}

const keyOf = (ids: number[]) => [...ids].sort((a, b) => a - b).join(":");

/**
 * Every card and line of a drawn layout as pill obstacles: cards and reference
 * cards; couple lines (the "=" is 5 px: half 2.5), brackets, co-parent joins
 * and their stubs; each family's stem, bar and drops (2 px). Lines carry their
 * union's key, so a pill may lie on its own.
 */
export function layoutObstacles(L: TreeLayout): PillObstacle[] {
  const W = L.geometry?.nodeW ?? 184;
  const H = L.geometry?.nodeH ?? 64;
  const out: PillObstacle[] = [];
  const line = (x1: number, y1: number, x2: number, y2: number, half: number, own: string) =>
    out.push({ x1: Math.min(x1, x2) - half, y1: Math.min(y1, y2) - half, x2: Math.max(x1, x2) + half, y2: Math.max(y1, y2) + half, own });
  const route = (r: { x1: number; x2: number; y: number; top: number }, half: number, own: string) => {
    line(r.x1, r.top, r.x1, r.y, half, own);
    line(r.x1, r.y, r.x2, r.y, half, own);
    line(r.x2, r.y, r.x2, r.top, half, own);
  };
  const byId = new Map(L.nodes.map((n) => [n.id, n]));
  for (const n of L.nodes) out.push({ x1: n.x, y1: n.y, x2: n.x + W, y2: n.y + H, card: true });
  for (const q of L.refs ?? []) out.push({ x1: q.x, y1: q.y, x2: q.x + (q.w ?? W), y2: q.y + (q.h ?? H), card: true });
  for (const c of L.couples) {
    const a = byId.get(c.a);
    const b = byId.get(c.b);
    if (!a || !b) continue;
    if (c.route) route(c.route, 2.5, keyOf([c.a, c.b]));
    else line(Math.min(a.x, b.x) + W, a.y + H / 2, Math.max(a.x, b.x), a.y + H / 2, 2.5, keyOf([c.a, c.b]));
  }
  for (const u of L.unions ?? []) {
    if (u.route) route(u.route, 1, keyOf([u.a, u.b]));
    else line(u.x1, u.y, u.x2, u.y, 1, keyOf([u.a, u.b]));
  }
  for (const f of L.families) {
    const own = keyOf(f.parents);
    line(f.stemX, f.stemY, f.stemX, f.barY, 1, own);
    if (f.barHi - f.barLo > 0.5) line(f.barLo, f.barY, f.barHi, f.barY, 1, own);
    for (const c of [...f.children, ...(f.crossChildren ?? [])]) {
      const n = byId.get(c);
      if (n) line(n.x + W / 2, f.barY, n.x + W / 2, n.y, 1, own);
    }
    for (const q of f.refs ?? []) line(q.x, f.barY, q.x, q.y, 1, own);
  }
  return out;
}

type Box = { x1: number; y1: number; x2: number; y2: number };
const hits = (a: Box, b: Box, pad = 0) => a.x1 < b.x2 + pad && b.x1 - pad < a.x2 && a.y1 < b.y2 + pad && b.y1 - pad < a.y2;
/** A polyline's segments as thin boxes (a 2 px line). */
const pathBoxes = (path: [number, number][]): Box[] =>
  path.slice(1).map(([x2, y2], i) => {
    const [x1, y1] = path[i];
    return { x1: Math.min(x1, x2) - 1, y1: Math.min(y1, y2) - 1, x2: Math.max(x1, x2) + 1, y2: Math.max(y1, y2) + 1 };
  });

/**
 * The "N anak" pill of each folded family (DECISIONS §8.4, §12.13, §12.14), on
 * the family's own stem (`stems`), its top 12 px below the pair, the co-parent
 * join or the bracket. Pills are placed in the engine's family order; one that
 * would overlap a card, a chip (`extra`), an earlier pill or another family's
 * line (a pill's stem included) moves down its own stem until it is clear, at
 * most to the bottom of the stand-in's empty slot, and never with its stem
 * through a card or a pill. Where the stem has no clear place (two stems
 * closer than a pill is wide, or a stand-in the engine placed away from its
 * stem), the pill follows the family's own line as the engine drew it to the
 * stand-in (stem, bar, drop) and sits in the stand-in's slot, which the engine
 * kept free of cards and lines. Stand-ins' slots are kept for their own
 * pills. When a pill is still blocked, the placement runs again with every
 * folded family's whole stem kept free. `size` gives each pill's box (the
 * renderer's: the kit's measured text, TreeView's estimate).
 */
export function placeFoldPills(
  L: TreeLayout,
  families: FoldFamily[],
  stems: Map<string, FoldStem>,
  size: (f: FoldFamily) => { w: number; h: number },
  extra: PillObstacle[] = []
): FoldPill[] {
  const W = L.geometry?.nodeW ?? 184;
  const H = L.geometry?.nodeH ?? 64;
  const CLEAR = 4;
  const byId = new Map(L.nodes.map((n) => [n.id, n]));
  const fixed = [...layoutObstacles(L), ...extra];
  const cards = fixed.filter((o) => o.card);
  type Ask = { f: FoldFamily; x: number; stemY: number; base: number; top: number; w: number; h: number; order: number; yMax: number; stem: FoldStem | null };
  const asks: Ask[] = [];
  for (const f of families) {
    const ns = f.parents.map((p) => byId.get(p)).filter((n): n is NonNullable<typeof n> => !!n);
    if (!ns.length) continue;
    const stem = stems.get(f.key) ?? null;
    const bottom = Math.max(...ns.map((n) => n.y)) + H;
    const x = stem ? stem.x : ns.length === 2 ? (Math.min(ns[0].x, ns[1].x) + W + Math.max(ns[0].x, ns[1].x)) / 2 : ns[0].x + W / 2;
    const base = Math.max(bottom, stem?.y ?? bottom);
    const { w, h } = size(f);
    const top = base + 12;
    const yMax = stem?.slot ? Math.max(top, stem.slot.y + stem.slot.h - h) : top + H;
    asks.push({ f, x, stemY: stem?.y ?? base, base, top, w, h, order: stem?.order ?? Number.MAX_SAFE_INTEGER, yMax, stem });
  }
  asks.sort((a, b) => a.order - b.order || (a.f.key < b.f.key ? -1 : a.f.key > b.f.key ? 1 : 0));

  const place = (wholeStems: boolean) => {
    const placed = new Map<string, { box: Box; path: Box[] }>();
    const out: FoldPill[] = [];
    let blockedN = 0;
    for (const a of asks) {
      // what this pill must clear: cards, chips and lines; the other pills and their lines (or, before they are
      // placed, their stems: down to their first place, or the whole stem); the other stand-ins' slots
      const obs: PillObstacle[] = fixed.filter((o) => o.own !== a.f.key);
      const pills: Box[] = [];
      for (const b of asks) {
        if (b === a) continue;
        const done = placed.get(b.f.key);
        if (done) {
          pills.push(done.box);
          for (const s of done.path) obs.push(s);
        } else obs.push({ x1: b.x - 1, y1: b.base, x2: b.x + 1, y2: wholeStems ? Math.max(b.top, b.stem?.barY ?? b.top) : b.top });
        if (b.stem?.slot) obs.push({ x1: b.stem.slot.x, y1: b.stem.slot.y, x2: b.stem.slot.x + b.stem.slot.w, y2: b.stem.slot.y + b.stem.slot.h, pad: 0 });
      }
      const search = (cx: number, y0: number, yMax: number, line: (y: number) => [number, number][]): number | null => {
        let y = y0;
        for (let guard = 0; guard < 400; guard++) {
          const segs = pathBoxes(line(y));
          if (segs.some((s) => cards.some((c) => hits(s, c, -1)) || pills.some((q) => hits(s, q, -1)))) return null;
          const box = { x1: cx - a.w / 2, y1: y, x2: cx + a.w / 2, y2: y + a.h };
          let next = -Infinity;
          for (const o of obs) {
            const pad = o.pad ?? CLEAR;
            if (hits(box, o, pad)) next = Math.max(next, o.y2 + pad);
          }
          for (const q of pills) if (hits(box, q, CLEAR)) next = Math.max(next, q.y2 + CLEAR);
          if (next === -Infinity) return y;
          y = Math.max(next, y + 0.5);
          if (y > yMax) return null;
        }
        return null;
      };
      let x = a.x;
      let path: [number, number][] | null = null;
      const y1 = search(a.x, a.top, a.yMax, (y) => [[a.x, a.base], [a.x, y]]);
      let y = a.top;
      if (y1 != null) {
        y = y1;
        path = [[a.x, a.stemY], [a.x, y]];
      } else if (a.stem?.slot) {
        // the family's own line to the stand-in's slot
        const sl = a.stem.slot;
        const sx = sl.x + sl.w / 2;
        const barY = a.stem.barY;
        const line = (yy: number): [number, number][] => [[a.x, a.base], [a.x, barY], [sx, barY], [sx, yy]];
        const y2 = barY > a.base ? search(sx, Math.max(sl.y, barY + CLEAR), sl.y + sl.h - a.h, line) : null;
        if (y2 != null) {
          x = sx;
          y = y2;
          path = [[a.x, a.stemY], [a.x, barY], [sx, barY], [sx, y]];
        }
      }
      const p: FoldPill = { key: a.f.key, id: a.f.id, parents: a.f.parents, x, y, stemY: a.stemY, path: path ?? [[a.x, a.stemY], [a.x, y]], w: a.w, h: a.h, children: a.f.kids.length, descendants: a.f.folded };
      if (!path) {
        p.blocked = true;
        blockedN++;
      }
      placed.set(a.f.key, { box: { x1: x - a.w / 2, y1: y, x2: x + a.w / 2, y2: y + a.h }, path: pathBoxes(p.path.map(([px, py], i) => (i === 0 ? [px, a.base] : [px, py]))) });
      out.push(p);
    }
    return { out, blockedN };
  };
  const first = place(false);
  if (!first.blockedN) return first.out;
  const again = place(true);
  return again.blockedN < first.blockedN ? again.out : first.out;
}

/**
 * Among candidates, the one heading the biggest line (ties: born earliest,
 * then oldest record). A candidate counts with their spouses only: counting
 * co-parents too would let someone with two partners outrank the founders.
 */
function pickRoot(g: FamilyGraph, candidates: number[]): number | null {
  let best: number | null = null;
  let bestScore = -1;
  for (const id of candidates) {
    const couple = [id, ...(g.spouses.get(id) ?? [])];
    const score = descendantsOf(g, couple).size;
    const better =
      score > bestScore ||
      (score === bestScore && best != null && (g.byId.get(id)?.birth_date ?? "9999") < (g.byId.get(best)?.birth_date ?? "9999")) ||
      (score === bestScore && best != null && (g.byId.get(id)?.birth_date ?? "9999") === (g.byId.get(best)?.birth_date ?? "9999") && id < best);
    if (better) {
      best = id;
      bestScore = score;
    }
  }
  return best;
}

/** Everyone descending from `id` by birth (adoptive and raised edges left out), `id` included. */
const bornLineOf = (g: FamilyGraph, id: number) => walk([id], (x) => (g.children.get(x) ?? []).filter((c) => !g.nonBio.has(`${x}>${c}`)));

/**
 * The tree's main line: the founder (someone with no parents) heading the most
 * descendants, and a founder by birth before a spouse who married in
 * (DECISIONS §12.14): when that founder married someone born into the tree,
 * the founder of that spouse's line is preferred if more of the tree descends
 * from them by birth (03: Darmo, not Nadia, who married his son Ahmad and then
 * Surya), and whatever the sizes when every partner of theirs (spouses and
 * co-parents) was born into the tree: they head no line of their own (someone
 * who married into three families). Among several such founders, the one with
 * the most descendants by birth, then the earliest born, then the lowest id.
 */
export function defaultRoot(g: FamilyGraph): number | null {
  const tops = [...g.byId.keys()].filter((id) => id > 0 && !(g.parents.get(id)?.length));
  const named = tops.filter((id) => !g.byId.get(id)?.is_placeholder);
  const best = pickRoot(g, named.length ? named : tops);
  if (best == null) return best;
  const bornIn = (x: number) => !!g.parents.get(x)?.length;
  const founders = new Set<number>();
  for (const s of g.spouses.get(best) ?? []) {
    if (!bornIn(s)) continue;
    const f = rootFor(g, s);
    if (f != null && f > 0 && f !== best) founders.add(f);
  }
  const partners = partnersOf(g, best);
  let root = best;
  let size = partners.length > 0 && partners.every(bornIn) ? -1 : bornLineOf(g, best).size;
  const born = (x: number) => g.byId.get(x)?.birth_date ?? "9999";
  for (const f of [...founders].sort((a, b) => (born(a) < born(b) ? -1 : born(a) > born(b) ? 1 : a - b))) {
    const n = bornLineOf(g, f).size;
    if (n > size) {
      root = f;
      size = n;
    }
  }
  return root;
}

/** The line a person was born into: their founder heading the most descendants. */
export function rootFor(g: FamilyGraph, id: number): number | null {
  const tops = [...ancestorsOf(g, [id])].filter((x) => !(g.parents.get(x)?.length));
  return pickRoot(g, tops.length ? tops : [id]);
}

/**
 * A person's partners: their spouses, and the other parent of each child
 * drawn under them (a co-parent, married or not). With `among`, only
 * children in that set count.
 */
function partnersOf(g: FamilyGraph, id: number, among?: Set<number>): number[] {
  const out = [...(g.spouses.get(id) ?? [])];
  for (const c of g.children.get(id) ?? []) {
    if (among && !among.has(c)) continue;
    const pair = drawnParents(g, c);
    if (pair.includes(id)) for (const p of pair) if (p !== id && !out.includes(p)) out.push(p);
  }
  return out;
}

/**
 * Who is in the line headed by `root`: the root and their partners, their
 * ancestors (so the founders of each partner still show above them), every
 * descendant, and the partners of all of those: spouses, and the other parent
 * of each of their children in the line (DECISIONS §12.11: an unmarried
 * co-parent, or an in-law whose marriage a Pembaca or public view leaves out
 * and shows as a co-parent link). Partners' own parents and siblings are not,
 * nor is a parent a child is not drawn under (a birth parent beside adoptive
 * ones, or adoptive parents outside the line). Ancestors are walked only
 * through drawn parents (rule P, DECISIONS §12.13 "No islands in any line"):
 * the birth parents of an adopted member of the root couple would otherwise
 * stand in the line with no line to anyone.
 */
export function lineageSet(g: FamilyGraph, root: number): Set<number> {
  const couple = [root, ...partnersOf(g, root)];
  const line = new Set<number>([...drawnAncestorsOf(g, couple), ...descendantsOf(g, couple)]);
  const set = new Set(line);
  for (const id of line) for (const p of partnersOf(g, id, line)) set.add(p);
  return set;
}

/**
 * Keturunan (DECISIONS §12.14): the people `root` heads (one person, or several
 * shown together), every descendant, and the partners of all of them, exactly
 * as Garis keturunan takes them (§12.11): spouses, and the other parent each
 * child in the set is drawn under (an unmarried co-parent, or an in-law whose
 * marriage a public view shows as a co-parent link: Nadia stays beside Ahmad).
 * Partners' own parents and siblings stay out.
 */
export function descendantSet(g: FamilyGraph, root: number | number[]): Set<number> {
  const line = descendantsOf(g, ([] as number[]).concat(root).filter((id) => g.byId.has(id)));
  const set = new Set(line);
  for (const id of line) for (const p of partnersOf(g, id, line)) set.add(p);
  return set;
}

/**
 * For each visible person, how many relatives are folded away behind them:
 * hidden people reachable through their parents, children or spouses
 * without passing through anyone visible. Also returns how many people
 * aren't connected to the visible line at all.
 */
export function foldedFamilies(g: FamilyGraph, visible: Set<number>) {
  const counts = new Map<number, number>();
  const reached = new Set<number>();
  const neighbours = (x: number) => [
    ...(g.parents.get(x) ?? []),
    ...(g.children.get(x) ?? []),
    ...(g.spouses.get(x) ?? []),
  ];
  for (const id of visible) {
    const start = neighbours(id).filter((n) => !visible.has(n));
    if (!start.length) continue;
    const hidden = walk(start, (x) => neighbours(x).filter((n) => !visible.has(n)));
    hidden.forEach((h) => reached.add(h));
    counts.set(id, hidden.size);
  }
  let unconnected = 0;
  for (const id of g.byId.keys()) if (!visible.has(id) && !reached.has(id)) unconnected++;
  return { counts, unconnected };
}
