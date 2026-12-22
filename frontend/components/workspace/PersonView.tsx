"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Archive,
  ArrowUpDown,
  CircleHelp,
  Clock,
  Combine,
  Crown,
  Ellipsis,
  Flower2,
  FoldVertical,
  Heart,
  HeartPulse,
  Link2,
  LocateFixed,
  Lock,
  Pencil,
  Trash2,
  UnfoldVertical,
  UserCheck,
  UserX,
  Users,
} from "lucide-react";
import { api, mediaUrl } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { fullName } from "@/lib/people";
import { kinGraph, kinPath } from "@/lib/kin-path";
import { panelFamily, type FamilyGroup } from "@/lib/panel-family";
import { touchesPerson } from "@/lib/proposals";
import { useFamily } from "@/lib/useFamily";
import { useMediaQuery } from "@/lib/useMediaQuery";
import type { MediaItem, Person } from "@/lib/types";
import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Menu, { MenuItem, MenuSeparator } from "@/components/ui/Menu";
import PersonRow from "@/components/ui/PersonRow";
import ErrorState from "@/components/ui/states/ErrorState";
import Skeleton from "@/components/ui/states/Skeleton";
import type { Detent } from "@/components/ui/BottomSheet";
import ClaimStrip, { useClaim } from "@/components/proposals/ClaimStrip";
import CoParentQuestion, { useCoParentSuggestion } from "./CoParentQuestion";
import type { WorkspaceState } from "./Workspace";

/** The person view of panel and sheet (DECISIONS §9.2, BOARDS §5.1): who this is, what you can do, the family in four groups. */
export default function PersonView({ ws, detent }: { ws: WorkspaceState; detent?: Detent }) {
  const person = ws.selected;
  if (!person) return null;
  if (person.id < 0) return null; // a ghost: the review view (phase 04 Task 20)
  return <RealView ws={ws} person={person} detent={detent} />;
}

function RealView({ ws, person, detent }: { ws: WorkspaceState; person: Person; detent?: Detent }) {
  const { t, locale } = useI18n();
  const { tree, treeId, canEdit, canReview } = ws;
  const id = person.id;
  const name = fullName(person);
  const writes = tree?.my_write_mode != null;
  const mine = tree?.my_person === id;

  // Who is family comes from /family/ (asked again when /graph/ changed); the first line's words from kinPath over the
  // saved people and links only, never the ghosts.
  const { family, error: familyError, retry } = useFamily(treeId, id, ws.graph);
  const kinG = useMemo(() => kinGraph(ws.people, ws.relationships), [ws.people, ws.relationships]);
  const kin = useMemo(() => (ws.centredId == null ? null : kinPath(kinG, ws.centredId, id)), [kinG, ws.centredId, id]);
  const f = useMemo(
    () =>
      panelFamily({
        person,
        centredId: ws.centredId,
        people: [...ws.people, ...ws.ghosts.people],
        relationships: [...ws.relationships, ...ws.ghosts.relationships],
        coparents: ws.coparents,
        family,
        kin,
        editor: canEdit,
        canReview,
        nameOf: fullName,
        t,
        locale,
      }),
    [person, ws.centredId, ws.people, ws.ghosts, ws.relationships, ws.coparents, family, kin, canEdit, canReview, t, locale]
  );
  const coParent = useCoParentSuggestion(ws, person, family);

  // Photos: the first six, nothing while loading or when there are none.
  const [photos, setPhotos] = useState<MediaItem[]>([]);
  useEffect(() => {
    setPhotos([]);
    if (detent === "peek") return;
    let alive = true;
    api.listMedia(treeId, id).then((m) => alive && setPhotos(m.slice(0, 6))).catch(() => {});
    return () => {
      alive = false;
    };
  }, [treeId, id, detent]);

  const camera = ws.camera.current;
  const folded = !!camera?.isFolded(id);
  const kids = f.groups.find((g) => g.kind === "child");
  const drawnKids = (kids?.sections ?? []).some((s) => s.rows.some((r) => !r.pending && ws.drawnIds?.has(r.person.id)));
  const foldable = ws.view !== "ancestors" && (folded || drawnKids);
  const foldItem = foldable ? (
    <MenuItem icon={folded ? <UnfoldVertical size={20} aria-hidden /> : <FoldVertical size={20} aria-hidden />} onSelect={() => ws.camera.current?.toggleFold(id)}>
      {t(folded ? "panel.unfoldKids" : "panel.foldKids")}
    </MenuItem>
  ) : null;

  const head = (
    <div className="pv-head">
      {f.centred ? (
        <p className="pv-rel"><LocateFixed size={16} aria-hidden /> {t("panel.centred")}</p>
      ) : f.relation ? (
        <p className="pv-rel">{f.relation}</p>
      ) : null}
      <div className="pv-who">
        <Avatar person={person} photoUrl={mediaUrl(person.photo)} />
        <h2 className="pv-name">{name}</h2>
      </div>
      {person.nickname && detent !== "peek" && <p className="pv-nick">“{person.nickname}”</p>}
      <p className="pv-facts">{detent === "peek" ? f.factsShort : f.facts}</p>
    </div>
  );
  if (detent === "peek") return <div className="pv wk-swap" key={id}>{head}</div>;

  const pendingN = ws.pending.filter((cr) => touchesPerson(cr, id)).length;
  const firstName = fullName(person);
  const suggestions = canEdit && (ws.duplicateSuggestions.length > 0 || !!coParent);

  return (
    <div className="pv wk-swap" key={id}>
      {head}

      {(person._private_redacted || person.claimed_by_name || f.notes.length > 0) && (
        <div className="pv-head">
          {person._private_redacted && (
            <p className="pv-line"><Lock size={16} aria-hidden /> {t("privacy.lockNote")}</p>
          )}
          {person.claimed_by_name && (
            <p className="pv-line"><UserCheck size={16} aria-hidden /> {t("panel.claimed", { name: person.claimed_by_name })}</p>
          )}
          {f.notes.map((n) => (
            <p key={n.kind} className="pv-line">
              {n.kind === "placeholder" ? <CircleHelp size={16} aria-hidden /> : <Users size={16} aria-hidden />} {n.text}
            </p>
          ))}
        </div>
      )}

      <PersonActions ws={ws} person={person} writes={writes} mine={mine} foldItem={foldItem} />
      {tree && <ClaimStrip treeId={treeId} tree={tree} person={person} onChanged={ws.refresh} />}

      {pendingN > 0 && (
        <div className="pv-strip">
          <Clock size={20} aria-hidden />
          <span>{pendingN === 1 ? t("panel.pendingOne", { name: firstName }) : t("panel.pendingN", { n: pendingN, name: firstName })}</span>
          <Button size={40} onClick={() => {
            const cr = ws.pending.find((x) => touchesPerson(x, id));
            if (cr) ws.review(cr);
          }}>{t(canReview ? "proposals.review" : "proposals.view")}</Button>
        </div>
      )}

      {suggestions && (
        <Card as="section" className="pv-suggest">
          <h3>{t("panel.suggested")}</h3>
          {ws.duplicateSuggestions.map((s) => (
            <div key={`dup-${s.id}`} className="pv-suggest-row">
              <Combine size={16} aria-hidden />
              <span>{t("merge.suggest")} <b>{fullName(s)}</b></span>
              <Button size={40} onClick={() => ws.openMerge(s.id)}>{t("merge.suggestCta")}</Button>
            </div>
          ))}
          {coParent && <CoParentQuestion ws={ws} child={person} suggested={coParent.suggested} dismiss={coParent.dismiss} />}
        </Card>
      )}

      {family ? (
        <Groups ws={ws} person={person} groups={f.groups} writes={writes} folded={folded} />
      ) : familyError ? (
        <ErrorState level="section" error={familyError} title={t("family.loadError")} onRetry={retry} />
      ) : (
        <div className="pv-skel" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} height={56} />
          ))}
        </div>
      )}

      {photos.length > 0 && (
        <section className="pv-group">
          <h3>{t("panel.photos")}</h3>
          <div className="pv-photos">
            {photos.map((m) => (
              <Link key={m.id} href={`/trees/${treeId}/person/${id}`} title={m.caption || undefined}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={mediaUrl(m.image) ?? ""} alt={m.caption || ""} loading="lazy" />
              </Link>
            ))}
          </div>
          <p className="pv-more"><Link href={`/trees/${treeId}/person/${id}`}>{t("panel.seeAll")}</Link></p>
        </section>
      )}

    </div>
  );
}

/** One row of actions: 40 px with a fine pointer, 48 on touch (BOARDS §5.1). */
function PersonActions({
  ws, person, writes, mine, foldItem,
}: { ws: WorkspaceState; person: Person; writes: boolean; mine: boolean; foldItem: React.ReactNode }) {
  const { t } = useI18n();
  const { tree, treeId, isOwner, canReview } = ws;
  const id = person.id;
  const name = fullName(person);
  const profile = `/trees/${treeId}/person/${id}`;
  const parentIds = ws.relationships.filter((r) => r.type === "parent_child" && r.person_b === id).map((r) => r.person_a);
  const childCount = ws.relationships.filter((r) => r.type === "parent_child" && r.person_a === id).length;
  const trusted = tree?.my_write_mode === "trusted";
  const proposing = tree?.my_write_mode === "propose";
  // 14/20 hints (spec-editor §7.1): what proposes says so; what a trusted Kontributor sends for review says that.
  const proposeHint = proposing ? t("archive.proposes") : undefined;
  const reviewHint = trusted ? t("archive.needsReview") : proposeHint;
  const { release, releaseOther } = useClaim(treeId, ws.refresh);
  // Someone else's claim: only a reviewer may release it (Tree.can_review), next to one's own release.
  const claimant = person.claimed_by_name || person.claimed_by_username || "";
  const releaseItem = mine ? (
    <MenuItem icon={<UserX size={20} aria-hidden />} onSelect={() => void release(person)}>{t("claim.release")}</MenuItem>
  ) : canReview && person.claimed_by != null && claimant ? (
    <MenuItem icon={<UserX size={20} aria-hidden />} onSelect={() => void releaseOther(person, claimant)}>
      {t("claim.releaseOther", { name: claimant })}
    </MenuItem>
  ) : null;

  const menu = (items: React.ReactNode) => (
    <Menu label={t("panel.options", { name })} triggerClassName="icon-btn" trigger={<Ellipsis className="icon" aria-hidden />}>
      {items}
    </Menu>
  );

  if (!writes) {
    return (
      <div className="pv-actions">
        {mine ? (
          <Button size={40} icon={Pencil} onClick={() => void ws.openView({ view: "edit", mode: "edit" })}>{t("panel.editMine")}</Button>
        ) : (
          <Button size={40} variant="filled" onClick={() => void ws.openView({ view: "edit", mode: "suggest" })}>{t("suggest.button")}</Button>
        )}
        <Button size={40} variant="text" href={profile}>{t("panel.openProfile")}</Button>
        <span className="wk-grow" />
        {(foldItem || releaseItem) && menu(<>{foldItem}{releaseItem}</>)}
      </div>
    );
  }

  return (
    <div className="pv-actions">
      <Button size={40} icon={Pencil} onClick={() => void ws.openView({ view: "edit" })}>{t("panel.edit")}</Button>
      <Button size={40} variant="text" href={profile}>{t("panel.openProfile")}</Button>
      <span className="wk-grow" />
      {menu(
        <>
          {person.is_living ? (
            <MenuItem icon={<Flower2 size={20} aria-hidden />} hint={proposeHint} onSelect={() => void ws.openView({ view: "edit", mode: "wafat" })}>
              {t("edit.markDeceased")}
            </MenuItem>
          ) : (
            <MenuItem icon={<HeartPulse size={20} aria-hidden />} hint={proposeHint} onSelect={ws.markLiving}>{t("edit.markLiving")}</MenuItem>
          )}
          <MenuItem icon={<Users size={20} aria-hidden />} hint={proposeHint} onSelect={() => ws.openDialog("changeParents")}>{t("link.changeParents")}</MenuItem>
          {childCount >= 2 && (
            <MenuItem icon={<ArrowUpDown size={20} aria-hidden />} hint={proposeHint} onSelect={() => ws.setOrderParentIds([id])}>{t("link.order")}</MenuItem>
          )}
          <MenuItem icon={<Combine size={20} aria-hidden />} hint={reviewHint} onSelect={() => ws.openMerge()}>{t("merge.menu")}</MenuItem>
          {foldItem}
          {isOwner && (
            <MenuItem icon={<Crown size={20} aria-hidden />} onSelect={ws.pinMainLine}>
              {t(tree?.main_root === id ? "lineage.unpin" : "lineage.pin")}
            </MenuItem>
          )}
          {releaseItem}
          <MenuSeparator />
          <MenuItem icon={<Archive size={20} aria-hidden />} onSelect={ws.archivePerson} danger hint={reviewHint}>
            {t("archive.menu", { name: person.name })}
          </MenuItem>
          {isOwner && (
            <MenuItem icon={<Trash2 size={20} aria-hidden />} onSelect={() => ws.deleteForever(id, person.name, true)} danger>
              {t("archive.delete")}
            </MenuItem>
          )}
        </>
      )}
    </div>
  );
}

/** The four family groups (DECISIONS §9.2): rows that select and centre; members see where something is missing. */
function Groups({
  ws, person, groups, writes, folded,
}: { ws: WorkspaceState; person: Person; groups: FamilyGroup[]; writes: boolean; folded: boolean }) {
  const { t } = useI18n();
  const id = person.id;
  const name = fullName(person);
  const hasParent = (groups.find((g) => g.kind === "parent")?.count ?? 0) > 0;
  const add = (kind: FamilyGroup["kind"], side?: "father" | "mother") => (
    <Button
      size={40}
      variant="text"
      onClick={() => ws.openComposer(id, kind, side ? { side } : undefined)}
      aria-label={t("panel.addFor", { kind: t(`add.${kind}`).toLowerCase(), name })}
    >
      {t("panel.add")}
    </Button>
  );

  const drawn = groups.filter((g) => {
    if (g.count > 0 || g.missing.length > 0 || g.step.length > 0) return true;
    if (!writes || g.kind === "parent") return false;
    return g.kind !== "sibling" || hasParent;
  });
  const hidden = ws.hiddenFamily;
  const fine = useMediaQuery("(pointer: fine)");
  // Members who write: a spouse row opens "Ubah pernikahan", a parent or child row "Ubah hubungan" (phase 04 Task 19).
  const rowMenu = (kind: FamilyGroup["kind"], row: FamilyGroup["sections"][number]["rows"][number]) => {
    if (!writes || row.pending || row.relId == null || kind === "sibling") return null;
    const relId = row.relId;
    const spouse = kind === "spouse";
    return (
      <Menu
        label={t("panel.options", { name: fullName(row.person) })}
        triggerClassName={`icon-btn${fine ? "" : " is-48"}`}
        trigger={<Ellipsis className="icon" aria-hidden />}
      >
        <MenuItem
          icon={spouse ? <Heart size={20} aria-hidden /> : <Link2 size={20} aria-hidden />}
          onSelect={() => void ws.openView({ view: spouse ? "marriage" : "link", relationshipId: relId })}
        >
          {t(spouse ? "marriage.open" : "link.open")}
        </MenuItem>
      </Menu>
    );
  };

  return (
    <>
      {drawn.length === 0 ? (
        <p className="pv-empty">{t("panel.noFamily")}</p>
      ) : (
        <div className="pv-groups">
          {drawn.map((g) => (
            <section key={g.kind} className="pv-group">
              <h3>{t(`panel.group.${g.kind}`)}</h3>
              {g.sections.map((s, i) => (
                <div key={i} className="pv-section">
                  {s.label && <p className="pv-sub">{s.label}</p>}
                  {s.rows.map((r) => {
                    const row = (
                      <PersonRow
                        key={r.person.id}
                        person={r.person}
                        meta={r.meta || undefined}
                        onSelect={(pid) => ws.select(pid, { centre: true })}
                        trailing={r.pending ? <Clock size={16} aria-hidden className="pv-pending" /> : undefined}
                      />
                    );
                    const menu = rowMenu(g.kind, r);
                    // The menu stands beside the row: a button inside the row's button would not work.
                    return menu ? (
                      <div key={r.person.id} className="pv-row">
                        {row}
                        {menu}
                      </div>
                    ) : row;
                  })}
                </div>
              ))}
              {g.missing.map((line, i) => (
                <p key={line} className="pv-empty">
                  <span>{line}</span>
                  {i === 0 && writes && add("parent", line === t("panel.noFather") ? "father" : line === t("panel.noMother") ? "mother" : undefined)}
                </p>
              ))}
              {g.step.map((line) => (
                <p key={line} className="pv-empty is-note">{line}</p>
              ))}
              {g.count === 0 && g.missing.length === 0 && g.step.length === 0 && (
                <p className="pv-empty">
                  <span>{t("common.none")}</span>
                  {add(g.kind)}
                </p>
              )}
              {g.kind === "child" && folded && (
                <p className="pv-more">
                  <span>{g.count === 1 ? t("panel.foldedOne") : t("panel.foldedN", { n: g.count })}</span>
                  <Button size={40} variant="text" onClick={() => ws.camera.current?.toggleFold(id)}>{t("panel.unfoldKids")}</Button>
                </p>
              )}
            </section>
          ))}
        </div>
      )}
      {hidden && hidden.n > 0 && (
        <p className="pv-more">
          <span>{t("panel.hiddenFamily", { name, n: hidden.n })}</span>
          <Button size={40} variant="text" onClick={hidden.show}>{t("panel.showFamily", { name })}</Button>
        </p>
      )}
    </>
  );
}
