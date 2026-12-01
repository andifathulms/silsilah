"use client";

import { useEffect, useState } from "react";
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
} from "lucide-react";
import { api, mediaUrl } from "@/lib/api";
import type { Person, Relationship, Relatives } from "@/lib/types";
import { useI18n } from "@/lib/i18n";
import { ageFrom, formatPersonDate, fullName, genderClass, initials, preciseYear, year } from "@/lib/people";
import Menu, { MenuItem, MenuSeparator } from "@/components/ui/Menu";

export function genderLabel(t: (k: string) => string, gender: string): string {
  const g = (gender || "").toLowerCase();
  if (g.startsWith("m")) return t("gender.male");
  if (g.startsWith("f") || g.startsWith("w")) return t("gender.female");
  if (g) return t("gender.other");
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
  onDisconnect?: (relId: number, otherName: string) => void;
  onRecenter?: (personId: number) => void;
  onAddRelative?: (kind: Kind) => void;
  /** Select a relative (chips in the panel). */
  onSelectPerson?: (personId: number) => void;
  /** Edit details over the tree instead of going to the profile page. */
  onEdit?: () => void;
  /** "Ganti orang tua": move this person to the right parents. */
  onChangeParents?: () => void;
  /** Marriage date and status (cerai / wafat). */
  onEditMarriage?: (relId: number) => void;
  /** Owner: make this person's line the one the tree opens on. */
  onSetMainLine?: () => void;
  isMainLine?: boolean;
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
  onDisconnect,
  onRecenter,
  onAddRelative,
  onSelectPerson,
  onEdit,
  onChangeParents,
  onEditMarriage,
  onSetMainLine,
  isMainLine,
}: Props) {
  const { t, locale } = useI18n();
  const [relatives, setRelatives] = useState<Relatives | null>(null);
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
  }, [treeId, person.id]);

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
          <div className="pd-life num">{lifeLine(person, t, locale)}</div>
          {person._private_redacted && (
            <div className="pd-tags">
              <span className="badge"><Lock size={11} /> {t("panel.private")}</span>
            </div>
          )}
        </div>
      </div>

      <div className="pd-actions">
        <Link href={`/trees/${treeId}/person/${person.id}`} className="btn primary">
          {t("panel.openProfile")}
        </Link>
        {onRecenter && (
          <button onClick={() => onRecenter(person.id)} title={t("panel.centerHere")}>
            <Crosshair size={16} /> {t("panel.center")}
          </button>
        )}
        {canEdit && (onToggleLiving || onRemove) && (
          <Menu label={t("panel.moreActions")} triggerClassName="icon-btn" trigger={<MoreHorizontal size={18} />}>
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
              </>
            )}
          </Menu>
        )}
      </div>

      {person._private_redacted && (
        <div className="pd-section">
          <p className="notice mb-0"><Lock size={15} /> {t("panel.privacyNote")}</p>
        </div>
      )}

      {canEdit && onLinkParent && coParentSuggestions.length > 0 && (
        <div className="pd-section">
          <div className="suggest-box">
            <div className="suggest-title"><Sparkles size={14} /> {t("panel.suggested")}</div>
            {coParentSuggestions.map((s) => (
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
        ) : direct === 0 && extended === 0 ? (
          <p className="muted text-sm mb-0">{t("panel.noRelatives")}</p>
        ) : (
          <div className="rel-list">
            <RelRow
              label={t("panel.parents")}
              people={relatives.parents}
              editing={editing}
              relOf={(id) => parentRel(id)?.id ?? null}
              onSelect={onSelectPerson}
              onDisconnect={onDisconnect}
              disconnectLabel={t("panel.disconnect")}
            />
            <RelRow
              label={t("panel.spouses")}
              people={relatives.spouses}
              editing={editing}
              relOf={(id) => spouseRel(id)?.id ?? null}
              note={(id) => spouseYears(id)}
              onSelect={onSelectPerson}
              onDisconnect={onDisconnect}
              disconnectLabel={t("panel.disconnect")}
              onEditRel={onEditMarriage}
              editRelLabel={t("marriage.edit")}
            />
            <RelRow
              label={t("panel.children")}
              people={relatives.children}
              editing={editing}
              relOf={(id) => childRel(id)?.id ?? null}
              onSelect={onSelectPerson}
              onDisconnect={onDisconnect}
              disconnectLabel={t("panel.disconnect")}
            />
            {direct === 0 && <p className="muted text-sm mb-0">{t("panel.noDirect")}</p>}
          </div>
        )}
      </div>

      {canEdit && onAddRelative && (
        <div className="pd-section">
          <span className="label">{t("panel.addRelative")}</span>
          <div className="add-row" role="group" aria-label={t("panel.addRelative")}>
            {(["parent", "sibling", "spouse", "child"] as Kind[]).map((k) => (
              <button key={k} onClick={() => onAddRelative(k)}>
                <Plus size={14} /> {t(`panel.${k}`)}
              </button>
            ))}
          </div>
        </div>
      )}

      {relatives && extended > 0 && (
        <div className="pd-section">
          <button
            className="pd-disclose"
            onClick={() => setMoreOpen((o) => !o)}
            aria-expanded={moreOpen}
          >
            <span>
              {t("panel.moreRelatives")} <span className="muted num">· {extended}</span>
            </span>
            <ChevronRight size={16} className={`pd-chev ${moreOpen ? "open" : ""}`} />
          </button>
          {moreOpen && (
            <div className="rel-list">
              <RelRow label={t("panel.fullSiblings")} people={relatives.siblings_full} onSelect={onSelectPerson} />
              <RelRow label={t("panel.halfSiblings")} people={relatives.siblings_half} onSelect={onSelectPerson} />
              <RelRow label={t("panel.grandparents")} people={relatives.grandparents} onSelect={onSelectPerson} />
            </div>
          )}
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
}) {
  if (!people.length) return null;
  return (
    <div className="rel-row">
      <span className="rel-label">{label}</span>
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
      </div>
    </div>
  );
}
