"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  Archive,
  ArrowRight,
  GitCompareArrows,
  Lock,
  MoreHorizontal,
  Network,
  Pencil,
  X,
} from "lucide-react";
import { api, mediaUrl } from "@/lib/api";
import { isAuthenticated } from "@/lib/auth";
import { ChangeSet, commit } from "@/lib/changes";
import ProposalsPanel from "@/components/proposals/ProposalsPanel";
import ClaimStrip from "@/components/proposals/ClaimStrip";
import type { ChangeLogEntry, Person, PersonFact, Relationship, Relatives, Tree } from "@/lib/types";
import FactsPanel, { ConfidenceTag, confidenceFor } from "@/components/facts/FactsPanel";
import { ContactCard, GraveCard, RemembranceCard } from "@/components/person-detail/ProfileCards";
import HeritagePanel from "@/components/heritage/HeritagePanel";
import ProfilePhotoButton from "@/components/person-detail/ProfilePhotoButton";
import TopBar from "@/components/TopBar";
import PersonForm from "@/components/person-form/PersonForm";
import MediaGallery from "@/components/media/MediaGallery";
import RelationshipCalculator from "@/components/relationship-calculator/RelationshipCalculator";
import LifeTimeline from "@/components/timeline/LifeTimeline";
import Comments from "@/components/comments/Comments";
import Menu, { MenuItem, MenuSeparator } from "@/components/ui/Menu";
import Tabs, { TabPanel } from "@/components/ui/Tabs";
import { humanizeError } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import { useFeedback } from "@/components/ui/Feedback";
import { genderLabel } from "@/components/person-detail/PersonDetailPanel";
import { lifeLine, stamp } from "@/lib/format";
import { formatDate, formatPersonDate, fullName, genderClass, initials, year } from "@/lib/people";

const FIELD_KEYS: Record<string, string> = {
  name: "form.name",
  gender: "form.gender",
  birth_date: "form.birthDate",
  death_date: "form.deathDate",
  is_living: "form.living",
  notes: "form.notes",
};

type TabId = "overview" | "family" | "timeline" | "photos" | "stories" | "heritage" | "history";
const TAB_IDS: TabId[] = ["overview", "family", "timeline", "photos", "stories", "heritage", "history"];

function ChangeLog({ entries }: { entries: ChangeLogEntry[] }) {
  const { t, locale } = useI18n();
  if (!entries.length) return <p className="muted mb-0">{t("person.noHistory")}</p>;
  return (
    <div className="timeline">
      {entries.map((e) => (
        <div key={e.id} className="timeline-item">
          <div className="timeline-dot" />
          <div className="grow">
            <div className="muted text-sm">
              <strong className="history-who">{e.changed_by_username ?? "—"}</strong>{" "}
              · <time dateTime={e.changed_at}>{stamp(e.changed_at, locale)}</time>
            </div>
            <ul className="diff-list">
              {Object.entries(e.diff).map(([field, [oldV, newV]]) => (
                <li key={field}>
                  <span className="diff-field">{FIELD_KEYS[field] ? t(FIELD_KEYS[field]).replace(" *", "") : field}</span>
                  <span className="diff-old">{String(oldV ?? "—")}</span>
                  <ArrowRight size={13} className="diff-arrow" />
                  <span className="diff-new">{String(newV ?? "—")}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function PersonDetailPage() {
  const params = useParams();
  const router = useRouter();
  const search = useSearchParams();
  const { t, locale } = useI18n();
  const { toast } = useFeedback();
  const treeId = Number(params.treeId);
  const personId = Number(params.id);

  const [tree, setTree] = useState<Tree | null>(null);
  const [person, setPerson] = useState<Person | null>(null);
  const [relatives, setRelatives] = useState<Relatives | null>(null);
  const [relationships, setRelationships] = useState<Relationship[]>([]);
  const [changelog, setChangelog] = useState<ChangeLogEntry[] | null>(null);
  const [facts, setFacts] = useState<PersonFact[]>([]);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTabState] = useState<TabId>("overview");

  const canEdit = tree?.my_role === "owner" || tree?.my_role === "editor";
  // Editing your own claimed profile always applies directly.
  const isSelf = tree?.my_person != null && tree.my_person === personId;
  // Viewers can't edit, but can suggest corrections for the admin.
  const canSuggest = !!tree && tree.my_role === "viewer" && !isSelf;
  const canEditThis = canEdit || isSelf || canSuggest;
  const proposing = !isSelf && (tree?.my_write_mode === "propose" || canSuggest);

  /** A change that went to the admin instead of the tree: say so. */
  function sentForApproval(applied: boolean | undefined) {
    if (applied !== false) return false;
    toast({ tone: "success", message: t("proposals.sent") });
    return true;
  }

  // Tabs are bookmarkable via the URL hash (#family, #photos, …).
  useEffect(() => {
    const h = window.location.hash.slice(1) as TabId;
    if (TAB_IDS.includes(h)) setTabState(h);
  }, []);
  function setTab(id: string) {
    setTabState(id as TabId);
    history.replaceState(null, "", id === "overview" ? window.location.pathname + window.location.search : `#${id}`);
  }

  const load = useCallback(async () => {
    try {
      const [tr, p, r, graph] = await Promise.all([
        api.getTree(treeId),
        api.getPerson(treeId, personId),
        api.getRelatives(treeId, personId),
        api.getGraph(treeId),
      ]);
      setTree(tr);
      setPerson(p);
      setRelatives(r);
      setRelationships(graph.relationships);
      if (tr.my_role === "owner" || tr.my_role === "editor") {
        api.getChangelog(treeId, personId).then(setChangelog).catch(() => setChangelog([]));
      }
      api.listFacts(treeId, personId).then(setFacts).catch(() => setFacts([]));
    } catch (err) {
      setError(humanizeError(err, t));
    }
  }, [treeId, personId]);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.replace("/login");
      return;
    }
    load();
  }, [load, router]);

  // "Edit details" from the tree panel deep-links here with ?edit=1.
  useEffect(() => {
    if (canEditThis && search.get("edit") === "1") {
      setEditing(true);
      setTabState("overview");
    }
  }, [canEditThis, search]);

  // Archiving is reversible: do it, return to the tree, offer Undo.
  async function archive() {
    const name = person?.name ?? "";
    try {
      const result = await commit(treeId, new ChangeSet().archive(personId));
      if (sentForApproval(result?.applied)) return;
    } catch (err) {
      toast({ tone: "error", message: humanizeError(err, t) });
      return;
    }
    toast({
      message: t("feedback.archived", { name }),
      action: {
        label: t("common.undo"),
        onAction: async () => {
          await commit(treeId, new ChangeSet().restore(personId));
          router.push(`/trees/${treeId}/person/${personId}`);
        },
      },
    });
    router.push(`/trees/${treeId}`);
  }

  async function disconnect(relId: number, otherName: string) {
    const rel = relationships.find((r) => r.id === relId);
    try {
      const result = await commit(treeId, new ChangeSet().unlink(relId));
      await load();
      if (sentForApproval(result?.applied)) return;
    } catch (err) {
      toast({ tone: "error", message: humanizeError(err, t) });
      return;
    }
    toast({
      message: t("feedback.disconnected", { a: person?.name ?? "", b: otherName }),
      action: rel
        ? {
            label: t("common.undo"),
            onAction: async () => {
              await commit(treeId, new ChangeSet().relink(rel));
              await load();
            },
          }
        : undefined,
    });
  }

  if (error)
    return (
      <>
        <TopBar />
        <div className="container"><div className="error">{error}</div></div>
      </>
    );
  if (!person)
    return (
      <>
        <TopBar />
        <div className="container profile-layout" aria-busy="true">
          <div className="card profile-id skeleton-card" />
          <div className="card skeleton-card" />
        </div>
      </>
    );

  const photo = mediaUrl(person.photo);
  const g = genderClass(person.gender);
  const familyCount = relatives
    ? relatives.parents.length + relatives.spouses.length + relatives.children.length
    : 0;

  const tabs = [
    { id: "overview", label: t("person.tabOverview") },
    { id: "family", label: t("person.family"), count: familyCount },
    { id: "timeline", label: t("person.tabTimeline") },
    { id: "photos", label: t("person.tabPhotos") },
    { id: "stories", label: t("person.tabStories") },
    { id: "heritage", label: t("heritage.tab") },
    ...(canEditThis ? [{ id: "history", label: t("person.tabHistory") }] : []),
  ];

  const context = (
    <nav className="ws-crumbs" aria-label="Breadcrumb">
      <Link href="/trees" className="ws-crumb hide-sm">{t("tree.crumbMyTrees")}</Link>
      <span className="ws-sep hide-sm" aria-hidden>/</span>
      <Link href={`/trees/${treeId}`} className="ws-crumb truncate">{tree?.name ?? "…"}</Link>
      <span className="ws-sep" aria-hidden>/</span>
      <span className="ws-title truncate">{person.name}</span>
    </nav>
  );

  return (
    <>
      <TopBar context={context} back={{ label: tree?.name ?? t("workspace.backToTree"), href: `/trees/${treeId}` }} />
      <div className="container profile-layout">
        {/* Identity column — stays in view while the story scrolls */}
        <aside className="profile-id card">
          <div className={`profile-photo ${g} ${photo ? "has-photo" : ""} ${person.is_living ? "" : "deceased"}`}>
            {photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photo} alt={person.name} />
            ) : (
              <span>{initials(person.name)}</span>
            )}
            {(tree?.my_role === "owner" || isSelf || (tree?.my_role === "editor" && !!tree.my_write_mode)) && (
              <ProfilePhotoButton treeId={treeId} personId={personId} hasPhoto={!!photo} onChanged={load} />
            )}
          </div>
          <div>
            <h1 className="profile-name">{fullName(person)}</h1>
            {person.nickname && <p className="profile-nick">&ldquo;{person.nickname}&rdquo;</p>}
            <p className="profile-life num">{lifeLine(person, locale)}</p>
          </div>
          {person._private_redacted && (
            <p className="legacy-note mb-0"><Lock size={15} /> {t("person.privacyHidden")}</p>
          )}
          {tree && <ClaimStrip treeId={treeId} tree={tree} person={person} onChanged={load} />}
          <dl className="pd-facts profile-facts">
            <dt>{t("form.gender")}</dt>
            <dd>{person.gender ? genderLabel(t, person.gender) : "—"}</dd>
            <dt>{t("person.born")}</dt>
            <dd className="num">
              {formatPersonDate(person.birth_date, person.birth_date_precision, locale) || "—"}{" "}
              <ConfidenceTag value={confidenceFor(facts, "birth_date")} />
            </dd>
            {!person.is_living && (
              <>
                <dt>{t("person.died")}</dt>
                <dd className="num">
                  {formatPersonDate(person.death_date, person.death_date_precision, locale) || "—"}{" "}
                  <ConfidenceTag value={confidenceFor(facts, "death_date")} />
                </dd>
              </>
            )}
            {person.birth_order != null && (
              <>
                <dt>{t("pf.birthOrder")}</dt>
                <dd className="num">{person.birth_order}</dd>
              </>
            )}
            {person.birth_place && (
              <>
                <dt>{t("pf.birthPlace")}</dt>
                <dd>{person.birth_place}</dd>
              </>
            )}
            {person.origin_place && (
              <>
                <dt>{t("pf.originPlace")}</dt>
                <dd>{person.origin_place}</dd>
              </>
            )}
            {person.is_living && person.domicile && (
              <>
                <dt>{t("pf.domicile")}</dt>
                <dd>{person.domicile}</dd>
              </>
            )}
            {!person.is_living && person.death_place && (
              <>
                <dt>{t("pf.deathPlace")}</dt>
                <dd>{person.death_place}</dd>
              </>
            )}
            {person.ethnicity && (
              <>
                <dt>{t("pf.ethnicity")}</dt>
                <dd>{person.ethnicity}</dd>
              </>
            )}
            {person.religion && (
              <>
                <dt>{t("pf.religion")}</dt>
                <dd>{person.religion}</dd>
              </>
            )}
            {person.marga && (
              <>
                <dt>{t("pf.marga")}</dt>
                <dd>{person.marga}</dd>
              </>
            )}
            {!!person.other_names?.length && (
              <>
                <dt>{t("pf.otherNames")}</dt>
                <dd>{person.other_names.join(", ")}</dd>
              </>
            )}
            <dt>{t("person.status")}</dt>
            <dd>{person.is_living ? t("person.living") : t("person.deceased")}</dd>
          </dl>
          <div className="profile-actions">
            {canEditThis && !editing && (
              <button
                className={`${canSuggest ? "" : "primary "}grow`}
                onClick={() => {
                  setEditing(true);
                  setTab("overview");
                }}
              >
                <Pencil size={15} /> {canSuggest ? t("suggest.button") : t("person.editDetails")}
              </button>
            )}
            <Link href={`/trees/${treeId}`} className={`btn ${canEditThis && !editing ? "" : "grow"}`} title={t("person.viewInTree")}>
              <Network size={15} /> <span className={canEditThis && !editing ? "sr-only" : ""}>{t("person.viewInTree")}</span>
            </Link>
            {canEdit && (
              <Menu label={t("panel.moreActions")} triggerClassName="icon-btn" trigger={<MoreHorizontal size={18} />}>
                <MenuItem icon={<GitCompareArrows size={16} />} onSelect={() => setTab("family")}>
                  {t("person.relCalc")}
                </MenuItem>
                <MenuSeparator />
                <MenuItem icon={<Archive size={16} />} onSelect={archive} danger>
                  {t("panel.archivePerson")}
                </MenuItem>
              </Menu>
            )}
          </div>
        </aside>

        {/* Story column */}
        <main className="profile-main">
          <Tabs tabs={tabs} active={tab} onChange={setTab} label={t("person.sections")} idPrefix="profile" />

          <TabPanel id="overview" active={tab} idPrefix="profile">
            {editing ? (
              <section className="card">
                <h2 className="card-title">{canSuggest ? t("suggest.title") : t("person.editDetails")}</h2>
                {canSuggest && <p className="hint mt-0">{t("suggest.hint")}</p>}
                <PersonForm
                  treeId={treeId}
                  initial={person}
                  mode={canSuggest ? "suggest" : "edit"}
                  own={isSelf}
                  submitLabel={t("person.saveChanges")}
                  proposing={proposing}
                  onPhotoChange={load}
                  onCancel={() => setEditing(false)}
                  onSubmit={async (values, note) => {
                    const result = await commit(treeId, new ChangeSet().updatePerson(person, { ...values }), note);
                    setEditing(false);
                    await load();
                    if (sentForApproval(result?.applied)) return;
                    toast({ tone: "success", message: t("feedback.saved") });
                  }}
                />
              </section>
            ) : (
              <>
                <section className="card">
                  <h2 className="card-title">{t("person.notes")}</h2>
                  {person.notes ? (
                    <p className="prewrap mb-0 profile-notes">{person.notes}</p>
                  ) : (
                    <p className="muted mb-0">
                      {t("person.noNotes")}{" "}
                      {canEditThis && (
                        <button className="link-btn" onClick={() => setEditing(true)}>{t("person.addNotes")}</button>
                      )}
                    </p>
                  )}
                </section>
                <ContactCard treeId={treeId} person={person} isSelf={isSelf} onChanged={load} />
                <GraveCard person={person} />
                <RemembranceCard person={person} />
                {(facts.length > 0 || canEdit) && (
                  <section className="card">
                    <h2 className="card-title">{t("facts.title")}</h2>
                    <FactsPanel
                      treeId={treeId}
                      personId={personId}
                      facts={facts}
                      canAdd={canEdit}
                      attachLocked={tree?.entitlements?.gallery === false}
                      onChanged={() => api.listFacts(treeId, personId).then(setFacts).catch(() => {})}
                    />
                  </section>
                )}
                <section className="card">
                  <div className="card-head">
                    <h2 className="card-title">{t("person.family")}</h2>
                    <button className="ghost sm" onClick={() => setTab("family")}>
                      {t("person.seeAll")} <ArrowRight size={14} />
                    </button>
                  </div>
                  {relatives ? (
                    <FamilySummary treeId={treeId} relatives={relatives} relationships={relationships} person={person} />
                  ) : (
                    <p className="muted mb-0">{t("common.loading")}</p>
                  )}
                </section>
              </>
            )}
          </TabPanel>

          <TabPanel id="family" active={tab} idPrefix="profile">
            <section className="card">
              <h2 className="card-title">{t("person.family")}</h2>
              {relatives ? (
                <RelativeLinks
                  treeId={treeId}
                  person={person}
                  relatives={relatives}
                  relationships={relationships}
                  canEdit={canEdit}
                  onDisconnect={disconnect}
                />
              ) : (
                <p className="muted">{t("common.loading")}</p>
              )}
            </section>
            <section className="card">
              <h2 className="card-title"><GitCompareArrows size={18} /> {t("person.relCalc")}</h2>
              <RelationshipCalculator treeId={treeId} person={person} kinshipStyle={tree?.kinship_style} />
            </section>
          </TabPanel>

          <TabPanel id="timeline" active={tab} idPrefix="profile">
            <section className="card">
              <h2 className="card-title">{t("person.timeline")}</h2>
              <LifeTimeline treeId={treeId} person={person} canEdit={canEdit} redacted={person._private_redacted} />
            </section>
          </TabPanel>

          <TabPanel id="photos" active={tab} idPrefix="profile">
            <section className="card">
              <h2 className="card-title">{t("person.photos")}</h2>
              <MediaGallery
                treeId={treeId}
                personId={personId}
                canEdit={canEdit}
                redacted={person._private_redacted}
                locked={tree?.entitlements?.gallery === false}
              />
            </section>
          </TabPanel>

          <TabPanel id="stories" active={tab} idPrefix="profile">
            <section className="card">
              <h2 className="card-title">{t("person.stories")}</h2>
              <Comments
                treeId={treeId}
                personId={personId}
                personName={person.name}
                canPost={canEdit || (!person.is_living && !!tree?.my_role)}
              />
            </section>
          </TabPanel>

          <TabPanel id="heritage" active={tab} idPrefix="profile">
            <section className="card">
              <h2 className="card-title">{t("heritage.title.section")}</h2>
              <HeritagePanel
                treeId={treeId}
                personId={personId}
                canAdd={canEdit}
                redacted={person._private_redacted}
                filesLocked={tree?.entitlements?.gallery === false}
              />
            </section>
          </TabPanel>

          {canEditThis && (
            <TabPanel id="history" active={tab} idPrefix="profile">
              <section className="card">
                <h2 className="card-title">{t("proposals.personHistory")}</h2>
                <ProposalsPanel
                  treeId={treeId}
                  people={[person]}
                  canReview={!!tree?.my_can_review}
                  treeName={tree?.name}
                  personId={personId}
                  onChanged={load}
                />
              </section>
              {canEdit && (
                <section className="card">
                  <h2 className="card-title">{t("person.changeHistory")}</h2>
                  {changelog ? <ChangeLog entries={changelog} /> : <p className="muted">{t("common.loading")}</p>}
                </section>
              )}
            </TabPanel>
          )}
        </main>
      </div>
    </>
  );
}

/** Compact family overview: parents, spouses (with years), children. */
function FamilySummary({
  treeId,
  person,
  relatives,
  relationships,
}: {
  treeId: number;
  person: Person;
  relatives: Relatives;
  relationships: Relationship[];
}) {
  const { t } = useI18n();
  const spouseYears = (rid: number) => {
    const r = relationships.find(
      (x) =>
        x.type === "spouse" &&
        ((x.person_a === person.id && x.person_b === rid) || (x.person_a === rid && x.person_b === person.id))
    );
    if (!r || (!r.start_date && !r.end_date)) return "";
    return `${year(r.start_date) || "?"}–${year(r.end_date)}`;
  };
  const groups: [string, Person[], boolean][] = [
    [t("panel.parents"), relatives.parents, false],
    [t("panel.spouses"), relatives.spouses, true],
    [t("panel.children"), relatives.children, false],
  ];
  if (!groups.some(([, l]) => l.length)) return <p className="muted mb-0">{t("person.noRelationships")}</p>;
  return (
    <div className="rel-list">
      {groups.map(([label, list, isSpouse]) =>
        list.length ? (
          <div key={label} className="rel-row">
            <span className="rel-label">{label}</span>
            <div className="rel-people">
              {list.map((p) => (
                <span key={p.id} className="person-chip">
                  <Link href={`/trees/${treeId}/person/${p.id}`} className="person-chip-main">
                    <span className={`avatar xs ${genderClass(p.gender)}`}>{initials(p.name)}</span>
                    <span className="truncate">{p.name}</span>
                    {isSpouse && spouseYears(p.id) && <small className="num">{spouseYears(p.id)}</small>}
                  </Link>
                </span>
              ))}
            </div>
          </div>
        ) : null
      )}
    </div>
  );
}

function RelativeLinks({
  treeId,
  person,
  relatives,
  relationships,
  canEdit,
  onDisconnect,
}: {
  treeId: number;
  person: Person;
  relatives: Relatives;
  relationships: Relationship[];
  canEdit: boolean;
  onDisconnect: (relId: number, otherName: string) => void;
}) {
  const { t } = useI18n();
  const [editing, setEditing] = useState(false);
  type Kind = "parent" | "spouse" | "child" | undefined;
  const groups: { label: string; list: Person[]; kind: Kind }[] = [
    { label: t("panel.parents"), list: relatives.parents, kind: "parent" },
    { label: t("panel.spouses"), list: relatives.spouses, kind: "spouse" },
    { label: t("panel.children"), list: relatives.children, kind: "child" },
    { label: t("panel.fullSiblings"), list: relatives.siblings_full, kind: undefined },
    { label: t("panel.halfSiblings"), list: relatives.siblings_half, kind: undefined },
    { label: t("panel.grandparents"), list: relatives.grandparents, kind: undefined },
  ];

  const findRel = (kind: Kind, rid: number): number | null => {
    if (kind === "parent")
      return relationships.find((r) => r.type === "parent_child" && r.person_a === rid && r.person_b === person.id)?.id ?? null;
    if (kind === "child")
      return relationships.find((r) => r.type === "parent_child" && r.person_a === person.id && r.person_b === rid)?.id ?? null;
    if (kind === "spouse")
      return relationships.find((r) => r.type === "spouse" && ((r.person_a === person.id && r.person_b === rid) || (r.person_a === rid && r.person_b === person.id)))?.id ?? null;
    return null;
  };

  const anyRelatives = groups.some((g) => g.list.length > 0);
  if (!anyRelatives) return <p className="muted mb-0">{t("person.noRelationships")}</p>;
  const anyDirect = groups.some((g) => g.kind && g.list.length > 0);
  return (
    <div className="rel-list">
      {canEdit && anyDirect && (
        <div className="row spread">
          <span className="muted text-sm">{editing ? t("person.disconnectHint") : ""}</span>
          <button className="ghost sm" onClick={() => setEditing((e) => !e)} aria-pressed={editing}>
            {editing ? t("panel.done") : t("person.editConnections")}
          </button>
        </div>
      )}
      {groups.map(({ label, list, kind }) =>
        list.length ? (
          <div key={label} className="rel-row">
            <span className="rel-label">{label}</span>
            <div className="rel-people">
              {list.map((p) => {
                const relId = editing && canEdit && kind ? findRel(kind, p.id) : null;
                return (
                  <span key={p.id} className={`person-chip ${relId != null ? "editing" : ""}`}>
                    <Link href={`/trees/${treeId}/person/${p.id}`} className="person-chip-main">
                      <span className={`avatar xs ${genderClass(p.gender)}`}>{initials(p.name)}</span>
                      <span className="truncate">{p.name}</span>
                    </Link>
                    {relId != null && (
                      <button
                        className="person-chip-x"
                        title={`${t("panel.disconnect")}: ${p.name}`}
                        aria-label={`${t("panel.disconnect")}: ${p.name}`}
                        onClick={() => onDisconnect(relId, p.name)}
                      >
                        <X size={13} />
                      </button>
                    )}
                  </span>
                );
              })}
            </div>
          </div>
        ) : null
      )}
    </div>
  );
}
