"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Archive,
  ChevronRight,
  Crosshair,
  Flower2,
  HeartPulse,
  Lock,
  MoreHorizontal,
  Pencil,
  Plus,
  Sparkles,
  X,
  Users,
  Crown,
  Combine,
  Trash2,
  ArrowUpDown,
} from "lucide-react";
import { api, mediaUrl } from "@/lib/api";
import type { KinshipStyleCode, MediaItem, Person, Relationship, Relatives } from "@/lib/types";
import { kinLabel, regionalTerm } from "@/lib/kinship";
import { birthPosition, kinStruct, shareGraph } from "@/lib/share-family";
import { useI18n } from "@/lib/i18n";
import { ageFrom, formatPersonDate, fullName, genderClass, initials, preciseYear, year } from "@/lib/people";
import Menu, { MenuItem, MenuSeparator } from "@/components/ui/Menu";

export function genderLabel(t: (k: string) => string, gender: string): string {
  const g = (gender || "").toLowerCase();
  if (g.startsWith("m")) return t("gender.male");
  if (g.startsWith("f") || g.startsWith("w")) return t("gender.female");
  return "";
}

type Kind = "parent" | "child" | "spouse" | "sibling";

interface Props {
  treeId: number;
  person: Person;
  canEdit?: boolean;
  coParentSuggestions?: Person[];
  relationships?: Relationship[];
  onLinkParent?: (parentId: number) => void;
  onToggleLiving?: () => void;
  onRemove?: () => void;
  /** Put a parent's children in birth order (drag). */
  onOrderChildren?: (parentIds: number[]) => void;
  /** Owner: delete for good (asks first). */
  onDeleteForever?: () => void;
  onDisconnect?: (relId: number, otherName: string) => void;
  onRecenter?: (personId: number) => void;
  onAddRelative?: (kind: Kind) => void;
  /** Select a relative (chips in the panel). */
  onSelectPerson?: (personId: number) => void;
  /** Edit details over the tree instead of going to the profile page. */
  onEdit?: () => void;
  /** "Ganti orang tua": move this person to the right parents. */
  onChangeParents?: () => void;
  /** "Gabungkan duplikat", optionally with the likely copy picked. */
  onMerge?: (otherId?: number) => void;
  /** Same name and a relative in common: probably entered twice. */
  duplicateSuggestions?: Person[];
  /** Marriage date and status (cerai / wafat). */
  onEditMarriage?: (relId: number) => void;
  /** Owner: make this person's line the one the tree opens on. */
  onSetMainLine?: () => void;
  isMainLine?: boolean;
  /** Everyone in the tree: for "how this person relates to you" and birth position. */
  people?: Person[];
  /** The viewer's own person in this tree ("Ini saya"), if claimed. */
  meId?: number | null;
  kinshipStyle?: KinshipStyleCode;
}

/** One-line life summary: "Born 2 Nov 1965 · age 61" / "1940 – 2015 · aged 75". */
export function lifeLine(p: Person, t: (k: string, v?: Record<string, string | number>) => string, locale: string): string {
  // An age from "about"/"before"/"after" dates would look falsely exact.
  const fuzzy = [p.birth_date_precision, p.death_date_precision].some(
    (x) => x === "about" || x === "before" || x === "after"
  );
  const age = fuzzy ? null : ageFrom(p.birth_date, p.is_living ? null : p.death_date);
  if (p.is_living) {
    if (!p.birth_date) return t("person.living");
    const born = `${t("person.born")} ${formatPersonDate(p.birth_date, p.birth_date_precision, locale)}`;
    return age != null ? `${born} · ${t("panel.age", { n: age })}` : born;
  }
  const b = preciseYear(p.birth_date, p.birth_date_precision);
  const d = preciseYear(p.death_date, p.death_date_precision);
  const span = b || d ? `${b || "?"} – ${d || "?"}` : "";
  return age != null && p.death_date ? `${span} · ${t("panel.aged", { n: age })}` : span;
}

/**
 * The docked person panel: identity, one primary action, immediate family,
 * quick-add, then derived relatives (from the backend `/relatives/`
 * endpoint — never recomputed in the browser). Rare and destructive actions
 * live in the ⋯ menu; disconnecting relationships needs Edit mode.
 */
export default function PersonDetailPanel({
  treeId,
  person,
  canEdit,
  coParentSuggestions = [],
  relationships,
  onLinkParent,
  onToggleLiving,
  onRemove,
  onDeleteForever,
  onOrderChildren,
  onDisconnect,
  onRecenter,
  onAddRelative,
  onSelectPerson,
  onEdit,
  onChangeParents,
  onMerge,
  duplicateSuggestions = [],
  onEditMarriage,
  onSetMainLine,
  isMainLine,
  people,
  meId,
  kinshipStyle,
}: Props) {
  const { t, locale } = useI18n();
  const [relatives, setRelatives] = useState<Relatives | null>(null);
  const [photos, setPhotos] = useState<MediaItem[]>([]);
  const [editing, setEditing] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  const rels = relationships ?? [];
  const parentRel = (rid: number) =>
    rels.find((r) => r.type === "parent_child" && r.person_a === rid && r.person_b === person.id) ?? null;
  const childRel = (rid: number) =>
    rels.find((r) => r.type === "parent_child" && r.person_a === person.id && r.person_b === rid) ?? null;
  const spouseRel = (rid: number) =>
    rels.find(
      (r) =>
        r.type === "spouse" &&
        ((r.person_a === person.id && r.person_b === rid) || (r.person_a === rid && r.person_b === person.id))
    ) ?? null;

  useEffect(() => {
    setRelatives(null);
    setEditing(false);
    api.getRelatives(treeId, person.id).then(setRelatives).catch(() => setRelatives(null));
    setPhotos([]);
    if (person.id > 0) api.listMedia(treeId, person.id).then((m) => setPhotos(m.slice(0, 6))).catch(() => {});
  }, [treeId, person.id]);

  // "Sepupu Anda", and birth position among full siblings, from the tree in hand.
  const graph = useMemo(() => (people && relationships ? shareGraph(people, relationships) : null), [people, relationships]);
  const relToMe = useMemo(() => {
    if (!graph || meId == null || !graph.byId.has(meId)) return null;
    if (meId === person.id) return t("panel.isYou");
    const st = kinStruct(graph, meId, person.id);
    if (st.kind === "unrelated") return null;
    const label = kinLabel(locale, t, st);
    const term = regionalTerm(kinshipStyle ?? "umum", st);
    const line = t("panel.relToYou", { label });
    const cap = line.charAt(0).toUpperCase() + line.slice(1);
    // Add the family's own term only when it says something new ("Om / Paman" after "Paman" doesn't).
    return term && !term.toLowerCase().includes(label.toLowerCase()) ? `${cap} · ${term}` : cap;
  }, [graph, meId, person.id, locale, t, kinshipStyle]);
  const position = useMemo(() => (graph && graph.byId.has(person.id) ? birthPosition(graph, person.id) : null), [graph, person.id]);

  const photo = mediaUrl(person.photo);
  const g = genderClass(person.gender);
  const canDisconnect = !!(canEdit && onDisconnect && relationships);
  const extended = relatives
    ? relatives.siblings_full.length + relatives.siblings_half.length + relatives.grandparents.length
    : 0;
  const direct = relatives
    ? relatives.parents.length + relatives.spouses.length + relatives.children.length
    : 0;

  // Spouses in marriage order, so a remarriage reads "ke-1", "ke-2".
  const spouseOrder = relatives
    ? [...relatives.spouses]
        .map((p) => ({ id: p.id, start: spouseRel(p.id)?.start_date ?? "9999" }))
        .sort((x, y) => x.start.localeCompare(y.start))
        .map((x) => x.id)
    : [];
  const spouseYears = (id: number) => {
    const r = spouseRel(id);
    const parts: string[] = [];
    if (spouseOrder.length > 1) parts.push(t("panel.spouseNth", { n: spouseOrder.indexOf(id) + 1 }));
    if (r && (r.start_date || r.end_date)) parts.push(`${year(r.start_date) || "?"}–${year(r.end_date)}`);
    if (r?.end_reason) parts.push(t(`marriage.reason.${r.end_reason}`));
    return parts.join(" · ");
  };

  return (
    <div className="pd">
      <div className="pd-head">
        <span className={`avatar lg ${g}`}>
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo} alt="" />
          ) : (
            initials(person.name)
          )}
        </span>
        <div className="grow">
          <h2 className="pd-name">{fullName(person)}</h2>
          {person.nickname && <div className="pd-nick">&ldquo;{person.nickname}&rdquo;</div>}
          <div className="pd-life num">
            {[lifeLine(person, t, locale), position ? t("spub.birthPos", { n: position.n, of: position.of }) : ""]
              .filter(Boolean)
              .join(" · ")}
          </div>
          {relToMe && <div className="pd-rel">{relToMe}</div>}
          {/* "Buka profil", centre and ⋯ on one line under the name, so the
              family list starts higher and the name keeps its width. */}
          <div className="pd-links">
          <Link href={`/trees/${treeId}/person/${person.id}`} className="pd-open">
            {t("panel.openProfile")} <ChevronRight size={14} />
          </Link>
          <div className="pd-tools">
            {onRecenter && (
              <button className="icon-btn sm ghost" onClick={() => onRecenter(person.id)} title={t("panel.centerHere")} aria-label={t("panel.centerHere")}>
                <Crosshair size={16} />
              </button>
            )}
        {canEdit && (onToggleLiving || onRemove) && (
          <Menu label={t("panel.moreActions")} triggerClassName="icon-btn sm ghost" trigger={<MoreHorizontal size={18} />}>
            {onEdit ? (
              <MenuItem icon={<Pencil size={16} />} onSelect={onEdit}>
                {t("panel.editDetails")}
              </MenuItem>
            ) : (
              <MenuItem icon={<Pencil size={16} />} href={`/trees/${treeId}/person/${person.id}?edit=1`}>
                {t("panel.editDetails")}
              </MenuItem>
            )}
            {onChangeParents && (
              <MenuItem icon={<Users size={16} />} onSelect={onChangeParents}>
                {t("changeParents.title")}
              </MenuItem>
            )}
            {onMerge && (
              <MenuItem icon={<Combine size={16} />} onSelect={() => onMerge()}>
                {t("merge.menu")}
              </MenuItem>
            )}
            {onSetMainLine && (
              <MenuItem icon={<Crown size={16} />} onSelect={onSetMainLine}>
                {isMainLine ? t("lineage.unpin") : t("lineage.pin")}
              </MenuItem>
            )}
            {onToggleLiving && (
              <MenuItem
                icon={person.is_living ? <Flower2 size={16} /> : <HeartPulse size={16} />}
                onSelect={onToggleLiving}
              >
                {person.is_living ? t("panel.markDeceased") : t("panel.markLiving")}
              </MenuItem>
            )}
            {onRemove && (
              <>
                <MenuSeparator />
                <MenuItem icon={<Archive size={16} />} onSelect={onRemove} danger>
                  {t("panel.archivePerson")}
                </MenuItem>
                {onDeleteForever && (
                  <MenuItem icon={<Trash2 size={16} />} onSelect={onDeleteForever} danger>
                    {t("tree.deleteForever")}
                  </MenuItem>
                )}
              </>
            )}
          </Menu>
        )}
          </div>
          </div>

          {person._private_redacted && (
            <div className="pd-tags">
              <span className="badge"><Lock size={11} /> {t("panel.private")}</span>
            </div>
          )}
        </div>
      </div>

      {person._private_redacted && (
        <div className="pd-section">
          <p className="legacy-note mb-0"><Lock size={15} /> {t("panel.privacyNote")}</p>
        </div>
      )}

      {canEdit && ((onLinkParent && coParentSuggestions.length > 0) || (onMerge && duplicateSuggestions.length > 0)) && (
        <div className="pd-section">
          <div className="suggest-box">
            <div className="suggest-title"><Sparkles size={14} /> {t("panel.suggested")}</div>
            {onMerge &&
              duplicateSuggestions.map((s) => (
                <button key={`dup-${s.id}`} className="suggest-chip" onClick={() => onMerge(s.id)}>
                  <Combine size={15} />
                  <span className="grow">
                    {t("merge.suggest")} <strong>{s.name}</strong>
                    <span className="muted text-xs suggest-note">{t("merge.suggestCta")} →</span>
                  </span>
                </button>
              ))}
            {onLinkParent && coParentSuggestions.map((s) => (
              <button key={s.id} className="suggest-chip" onClick={() => onLinkParent(s.id)}>
                <Plus size={15} />
                <span className="grow">
                  {t("panel.addWord")} <strong>{s.name}</strong> {t("panel.asParent")}
                  <span className="muted text-xs suggest-note">{t("panel.marriedNote")}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="pd-section">
        <div className="pd-section-head">
          <span className="label">{t("panel.immediateFamily")}</span>
          {canDisconnect && direct > 0 && (
            <button className="ghost sm pd-edit" onClick={() => setEditing((e) => !e)} aria-pressed={editing}>
              {editing ? t("panel.done") : t("person.edit")}
            </button>
          )}
        </div>
        {!relatives ? (
          <div className="pd-skeleton" aria-label={t("panel.loadingRelatives")}>
            <span /><span /><span />
          </div>
        ) : (
          // Four rows, always in the same place. An empty one is its own
          // "+ Tambah" button for editors, so adding sits where it lands.
          <div className="rel-list">
            {(
              [
                ["parent", t("panel.parents"), relatives.parents, (id: number) => parentRel(id)?.id ?? null, undefined],
                [
                  "sibling",
                  t("panel.siblings"),
                  [...relatives.siblings_full, ...relatives.siblings_half],
                  undefined,
                  (id: number) => (relatives.siblings_half.some((x) => x.id === id) ? t("panel.halfShort") : ""),
                ],
                ["spouse", t("panel.spouses"), relatives.spouses, (id: number) => spouseRel(id)?.id ?? null, (id: number) => spouseYears(id)],
                ["child", t("panel.children"), relatives.children, (id: number) => childRel(id)?.id ?? null, undefined],
              ] as [Kind, string, Person[], ((id: number) => number | null) | undefined, ((id: number) => string) | undefined][]
            ).map(([kind, label, list, relOf, note]) => {
              const canAdd = canEdit && onAddRelative && !(kind === "parent" && list.length >= 2);
              // Siblings: the children of this person's parents, together.
              const orderParents =
                kind === "child" && list.length >= 2
                  ? [person.id]
                  : kind === "sibling" && list.length >= 1 && relatives.parents.length
                    ? relatives.parents.map((p) => p.id)
                    : null;
              if (!list.length && !canAdd) return null;
              return (
                <RelRow
                  key={kind}
                  label={label}
                  people={list}
                  editing={editing && !!relOf}
                  relOf={relOf}
                  note={note}
                  onSelect={onSelectPerson}
                  onDisconnect={onDisconnect}
                  disconnectLabel={t("panel.disconnect")}
                  onEditRel={kind === "spouse" ? onEditMarriage : undefined}
                  editRelLabel={t("marriage.edit")}
                  onAdd={canAdd ? () => onAddRelative!(kind) : undefined}
                  onReorder={canEdit && onOrderChildren && orderParents ? () => onOrderChildren(orderParents) : undefined}
                  reorderLabel={t("order.menu")}
                  addLabel={list.length ? t("panel.addAnother", { kind: t(`panel.${kind}`).toLowerCase() }) : t("panel.addKind", { kind: t(`panel.${kind}`).toLowerCase() })}
                />
              );
            })}
            {direct === 0 && extended === 0 && !canEdit && <p className="muted text-sm mb-0">{t("panel.noRelatives")}</p>}
          </div>
        )}
      </div>

      {relatives && relatives.grandparents.length > 0 && (
        <div className="pd-section">
          <button className="pd-disclose" onClick={() => setMoreOpen((o) => !o)} aria-expanded={moreOpen}>
            <span>
              {t("panel.grandparents")} <span className="muted num">· {relatives.grandparents.length}</span>
            </span>
            <ChevronRight size={16} className={`pd-chev ${moreOpen ? "open" : ""}`} />
          </button>
          {moreOpen && (
            <div className="rel-list">
              <RelRow label="" people={relatives.grandparents} onSelect={onSelectPerson} />
            </div>
          )}
        </div>
      )}

      {photos.length > 0 && (
        <div className="pd-section">
          <div className="pd-section-head">
            <span className="label">{t("panel.photos")}</span>
            <Link href={`/trees/${treeId}/person/${person.id}`} className="text-sm">{t("panel.seeAll")}</Link>
          </div>
          <div className="pd-photos">
            {photos.map((m) => (
              <Link key={m.id} href={`/trees/${treeId}/person/${person.id}`} className="pd-photo" title={m.caption || undefined}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={mediaUrl(m.image) ?? ""} alt={m.caption || ""} loading="lazy" />
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function RelRow({
  label,
  people,
  editing,
  relOf,
  note,
  onSelect,
  onDisconnect,
  disconnectLabel,
  onEditRel,
  editRelLabel,
  onAdd,
  addLabel,
  onReorder,
  reorderLabel,
}: {
  label: string;
  people: Person[];
  editing?: boolean;
  relOf?: (id: number) => number | null;
  note?: (id: number) => string;
  onSelect?: (id: number) => void;
  onDisconnect?: (relId: number, otherName: string) => void;
  disconnectLabel?: string;
  onEditRel?: (relId: number) => void;
  editRelLabel?: string;
  /** Editors: add one more of this kind, at the end of the row. */
  onAdd?: () => void;
  addLabel?: string;
  /** Editors: put these in birth order. */
  onReorder?: () => void;
  reorderLabel?: string;
}) {
  if (!people.length && !onAdd) return null;
  return (
    <div className="rel-row">
      {label && <span className="rel-label">{label}</span>}
      <div className="rel-people">
        {people.map((p) => {
          const relId = editing && relOf && onDisconnect ? relOf(p.id) : null;
          const n = note?.(p.id);
          return (
            <span key={p.id} className={`person-chip ${relId != null ? "editing" : ""}`}>
              <button
                className="person-chip-main"
                onClick={() => onSelect?.(p.id)}
                disabled={!onSelect}
                title={p.name}
              >
                <span className={`avatar xs ${genderClass(p.gender)}`}>{initials(p.name)}</span>
                <span className="truncate">{p.name}</span>
                {n && <small className="num">{n}</small>}
              </button>
              {relId != null && onEditRel && (
                <button
                  className="person-chip-x"
                  onClick={() => onEditRel(relId)}
                  title={`${editRelLabel}: ${p.name}`}
                  aria-label={`${editRelLabel}: ${p.name}`}
                >
                  <Pencil size={12} />
                </button>
              )}
              {relId != null && (
                <button
                  className="person-chip-x"
                  onClick={() => onDisconnect!(relId, p.name)}
                  title={`${disconnectLabel}: ${p.name}`}
                  aria-label={`${disconnectLabel}: ${p.name}`}
                >
                  <X size={13} />
                </button>
              )}
            </span>
          );
        })}
        {onAdd && (
          <button type="button" className="pd-add" onClick={onAdd} title={addLabel} aria-label={addLabel}>
            <Plus size={13} /> {addLabel}
          </button>
        )}
        {onReorder && (
          <button type="button" className="pd-add pd-reorder" onClick={onReorder}>
            <ArrowUpDown size={13} /> {reorderLabel}
          </button>
        )}
      </div>
    </div>
  );
}
