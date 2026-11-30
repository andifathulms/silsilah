"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  Archive,
  ArchiveRestore,
  CalendarDays,
  CreditCard,
  FolderInput,
  Link2,
  MapPin,
  MoreHorizontal,
  MousePointerClick,
  PanelRightClose,
  PanelRightOpen,
  Pencil,
  Plus,
  Printer,
  Search,
  Share2,
  Sprout,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import { api, isPlanLimit } from "@/lib/api";
import { isAuthenticated } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { genderClass, initials } from "@/lib/people";
import { PHONE_QUERY, useMediaQuery } from "@/lib/useMediaQuery";
import type { Person, Relationship, Tree } from "@/lib/types";
import TopBar from "@/components/TopBar";
import TreeView from "@/components/tree-view/TreeView";
import CommandPalette, { type PaletteAction } from "@/components/tree-view/CommandPalette";
import OnThisDay from "@/components/occasions/OnThisDay";
import DataPanel from "@/components/data/DataPanel";
import PlacesPanel from "@/components/places/PlacesPanel";
import PersonDetailPanel from "@/components/person-detail/PersonDetailPanel";
import Modal from "@/components/Modal";
import Menu, { MenuItem, MenuSeparator } from "@/components/ui/Menu";
import BottomSheet from "@/components/ui/BottomSheet";
import { useFeedback } from "@/components/ui/Feedback";
import PersonForm from "@/components/person-form/PersonForm";
import RelationshipForm from "@/components/relationship-form/RelationshipForm";
import AddRelativeForm, { RelativeKind } from "@/components/relationship-form/AddRelativeForm";
import MembersPanel from "@/components/members/MembersPanel";
import ShareLinksPanel from "@/components/share/ShareLinksPanel";

const PANEL_W = 340;
const PANEL_GAP = 12;
/** Visible height of the phone bottom sheet when collapsed ("peek"). */
const SHEET_PEEK = 176;

type Dialog =
  | "addPerson"
  | "connect"
  | "members"
  | "share"
  | "data"
  | "places"
  | "archived"
  | "rename"
  | null;

export default function TreePage() {
  const params = useParams();
  const router = useRouter();
  const { t } = useI18n();
  const { toast, confirm } = useFeedback();
  const treeId = Number(params.treeId);
  const isPhone = useMediaQuery(PHONE_QUERY);
  const compact = useMediaQuery("(max-width: 820px)");

  const [tree, setTree] = useState<Tree | null>(null);
  const [people, setPeople] = useState<Person[]>([]);
  const [relationships, setRelationships] = useState<Relationship[]>([]);
  const [archived, setArchived] = useState<Person[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [mainId, setMainId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  const [dialog, setDialog] = useState<Dialog>(null);
  const [addRelative, setAddRelative] = useState<RelativeKind | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [panelOpen, setPanelOpen] = useState(true);
  const [sheetExpanded, setSheetExpanded] = useState(false);

  const canEdit = tree?.my_role === "owner" || tree?.my_role === "editor";
  const isOwner = tree?.my_role === "owner";

  const reload = useCallback(async () => {
    try {
      const [tr, ppl, rels, all] = await Promise.all([
        api.getTree(treeId),
        api.listPeople(treeId),
        api.listRelationships(treeId),
        api.listPeople(treeId, true),
      ]);
      setTree(tr);
      setPeople(ppl);
      setRelationships(rels);
      setArchived(all.filter((p) => p.is_archived));
      setSelectedId((cur) => (cur != null && ppl.some((p) => p.id === cur) ? cur : ppl[0]?.id ?? null));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load tree");
    } finally {
      setLoaded(true);
    }
  }, [treeId]);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.replace("/login");
      return;
    }
    reload();
  }, [treeId, reload, router]);

  // ⌘K / Ctrl+K (and "/") open the command bar from anywhere on the page.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const typing =
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      } else if (e.key === "/" && !typing && !dialog) {
        e.preventDefault();
        setPaletteOpen(true);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dialog]);

  const selected = people.find((p) => p.id === selectedId) || null;

  // A parent's spouse who isn't ALSO a parent of the selected person is a
  // likely missing co-parent (the exact "marriage ≠ parenthood" gap).
  const coParentSuggestions: Person[] = useMemo(() => {
    if (!selected) return [];
    const parentIds = relationships
      .filter((r) => r.type === "parent_child" && r.person_b === selected.id)
      .map((r) => r.person_a);
    const parentSet = new Set(parentIds);
    const found = new Set<number>();
    for (const pid of parentIds) {
      for (const r of relationships) {
        if (r.type !== "spouse") continue;
        const other = r.person_a === pid ? r.person_b : r.person_b === pid ? r.person_a : null;
        if (other != null && other !== selected.id && !parentSet.has(other)) found.add(other);
      }
    }
    return [...found].map((id) => people.find((p) => p.id === id)).filter(Boolean) as Person[];
  }, [selected, relationships, people]);

  function focusPerson(id: number) {
    setMainId(id);
    setSelectedId(id);
    setPanelOpen(true);
  }

  async function linkParent(parentId: number) {
    if (!selected) return;
    await api.createRelationship(treeId, {
      type: "parent_child",
      person_a: parentId,
      person_b: selected.id,
    });
    await reload();
  }

  // Run an action; surface failures as an error toast instead of throwing.
  async function attempt(fn: () => Promise<void>) {
    try {
      await fn();
    } catch (err) {
      // Plan limits already get their own toast (with an upgrade action).
      if (isPlanLimit(err)) return;
      toast({ tone: "error", message: err instanceof Error ? err.message : t("feedback.failed") });
    }
  }

  // Reversible: apply immediately, offer Undo.
  async function toggleLiving() {
    if (!selected) return;
    const p = selected;
    await attempt(async () => {
      await api.updatePerson(treeId, p.id, { is_living: !p.is_living });
      await reload();
      toast({
        message: t(p.is_living ? "feedback.markedDeceased" : "feedback.markedLiving", { name: p.name }),
        action: {
          label: t("common.undo"),
          onAction: () =>
            attempt(async () => {
              await api.updatePerson(treeId, p.id, { is_living: p.is_living });
              await reload();
            }),
        },
      });
    });
  }

  // Permanent: in-app dialog stating what will be lost; type the name.
  async function handleDeleteTree() {
    if (!tree) return;
    const ok = await confirm({
      title: t("tree.deleteTitle", { name: tree.name }),
      body: t("tree.deleteBody", { people: people.length + archived.length, rels: relationships.length }),
      confirmLabel: t("tree.deleteTree"),
      danger: true,
      requireText: tree.name,
    });
    if (!ok) return;
    await attempt(async () => {
      await api.deleteTree(treeId);
      toast({ tone: "success", message: t("feedback.treeDeleted", { name: tree.name }) });
      router.push("/trees");
    });
  }

  async function removePerson() {
    if (!selected) return;
    const p = selected;
    await attempt(async () => {
      await api.archivePerson(treeId, p.id);
      setSelectedId(null);
      await reload();
      toast({
        message: t("feedback.archived", { name: p.name }),
        action: { label: t("common.undo"), onAction: () => restorePerson(p.id, true) },
      });
    });
  }

  async function disconnectRel(relId: number, otherName: string) {
    if (!selected) return;
    const rel = relationships.find((r) => r.id === relId);
    const name = selected.name;
    await attempt(async () => {
      await api.deleteRelationship(treeId, relId);
      await reload();
      toast({
        message: t("feedback.disconnected", { a: name, b: otherName }),
        action: rel
          ? {
              label: t("common.undo"),
              onAction: () =>
                attempt(async () => {
                  await api.createRelationship(treeId, {
                    type: rel.type,
                    person_a: rel.person_a,
                    person_b: rel.person_b,
                    start_date: rel.start_date,
                    end_date: rel.end_date,
                    is_biological: rel.is_biological,
                  });
                  await reload();
                }),
            }
          : undefined,
      });
    });
  }

  async function restorePerson(id: number, reselect = false) {
    await attempt(async () => {
      await api.updatePerson(treeId, id, { is_archived: false });
      await reload();
      if (reselect) setSelectedId(id);
    });
  }

  async function deleteForever(id: number, name: string) {
    const ok = await confirm({
      title: t("tree.deleteForeverTitle", { name }),
      body: t("tree.deleteForeverConfirm", { name }),
      confirmLabel: t("tree.deleteForever"),
      danger: true,
    });
    if (!ok) return;
    await attempt(async () => {
      await api.deletePerson(treeId, id);
      await reload();
    });
  }

  const paletteActions: PaletteAction[] = useMemo(() => {
    const list: PaletteAction[] = [];
    if (canEdit) {
      list.push({ id: "add", label: t("tree.addPerson"), icon: <UserPlus size={16} />, run: () => setDialog("addPerson") });
      if (people.length >= 2)
        list.push({ id: "connect", label: t("tree.connect"), icon: <Link2 size={16} />, run: () => setDialog("connect") });
      if (selected) {
        (["parent", "sibling", "spouse", "child"] as RelativeKind[]).forEach((k) =>
          list.push({
            id: `rel-${k}`,
            label: t("palette.addRelTo", { kind: t(`kind.${k}`), name: selected.name }),
            icon: <Plus size={16} />,
            run: () => setAddRelative(k),
            keywords: t(`panel.${k}`),
          })
        );
      }
    }
    if (people.length) {
      list.push({ id: "places", label: t("tree.placesTitle"), icon: <MapPin size={16} />, run: () => setDialog("places") });
      list.push({ id: "print", label: t("tree.print"), icon: <Printer size={16} />, run: () => router.push(`/trees/${treeId}/print`) });
    }
    if (isOwner) {
      list.push({ id: "members", label: t("tree.members"), icon: <Users size={16} />, run: () => setDialog("members") });
      list.push({ id: "share", label: t("tree.share"), icon: <Share2 size={16} />, run: () => setDialog("share") });
    }
    return list;
  }, [canEdit, isOwner, people.length, selected, t, router, treeId]);

  const docked = !isPhone && panelOpen && people.length > 0;

  const panelContent = selected ? (
    <PersonDetailPanel
      treeId={treeId}
      person={selected}
      canEdit={canEdit}
      relationships={relationships}
      coParentSuggestions={coParentSuggestions}
      onLinkParent={linkParent}
      onToggleLiving={toggleLiving}
      onRemove={removePerson}
      onDisconnect={disconnectRel}
      onAddRelative={(kind) => setAddRelative(kind)}
      onRecenter={focusPerson}
      onSelectPerson={focusPerson}
    />
  ) : (
    <div className="panel-empty">
      <div className="empty-icon"><MousePointerClick size={24} /></div>
      <p className="muted mb-0">{t("tree.selectEmpty")}</p>
    </div>
  );
  const closeDialog = () => setDialog(null);

  const context = (
    <nav className="ws-crumbs" aria-label="Breadcrumb">
      <Link href="/trees" className="ws-crumb hide-sm">{t("tree.crumbMyTrees")}</Link>
      <span className="ws-sep hide-sm" aria-hidden>/</span>
      <h1 className="ws-title truncate" title={tree?.name}>{tree?.name ?? "…"}</h1>
      {tree && (() => {
        const max = tree.entitlements?.max_people ?? null;
        const near = max != null && people.length >= max - 10;
        return near ? (
          <Link
            href={`/trees/${treeId}/billing`}
            className={`ws-count num near-limit ${people.length >= max! ? "full" : ""}`}
            title={t("billing.seePlans")}
          >
            {people.length} / {max} · {tree.plan?.name}
          </Link>
        ) : (
          <span className="ws-count num hide-sm">{t("tree.people", { count: people.length })}</span>
        );
      })()}
    </nav>
  );

  const actions = (
    <div className="ws-actions">
      <button className="ws-search" onClick={() => setPaletteOpen(true)} aria-label={t("palette.label")}>
        <Search size={16} />
        <span className="hide-md">{t("palette.trigger")}</span>
        <kbd className="hide-md">⌘K</kbd>
      </button>
      <OnThisDay treeId={treeId} />
      {canEdit && (
        <>
          <button className="hide-sm" onClick={() => setDialog("connect")} disabled={people.length < 2}>
            <Link2 size={16} /> <span className="hide-md">{t("tree.connect")}</span>
          </button>
          <button className="primary hide-phone" onClick={() => setDialog("addPerson")} aria-label={t("tree.addPerson")}>
            <Plus size={16} /> <span className="hide-sm">{t("tree.addPerson")}</span>
          </button>
        </>
      )}
      <Menu
        label={t("common.more")}
        triggerClassName="icon-btn ghost"
        trigger={<MoreHorizontal size={18} />}
      >
        {canEdit && compact && (
          <MenuItem icon={<Link2 size={16} />} onSelect={() => setDialog("connect")} disabled={people.length < 2}>
            {t("tree.connect")}
          </MenuItem>
        )}
        {people.length > 0 && (
          <>
            <MenuItem icon={<MapPin size={16} />} onSelect={() => setDialog("places")}>{t("tree.places")}</MenuItem>
            <MenuItem icon={<Printer size={16} />} href={`/trees/${treeId}/print`}>{t("tree.print")}</MenuItem>
          </>
        )}
        {canEdit && (
          <MenuItem icon={<FolderInput size={16} />} onSelect={() => setDialog("data")}>{t("tree.dataTitle")}</MenuItem>
        )}
        {canEdit && archived.length > 0 && (
          <MenuItem icon={<Archive size={16} />} onSelect={() => setDialog("archived")} hint={archived.length}>
            {t("tree.archivedTitle")}
          </MenuItem>
        )}
        <MenuItem icon={<CalendarDays size={16} />} href={`/trees/${treeId}/reunions`}>{t("reunion.title")}</MenuItem>
        <MenuItem icon={<CreditCard size={16} />} href={`/trees/${treeId}/billing`} hint={tree?.plan?.name}>
          {t("billing.title")}
        </MenuItem>
        {isOwner && (
          <>
            <MenuSeparator />
            <MenuItem icon={<Users size={16} />} onSelect={() => setDialog("members")}>{t("tree.members")}</MenuItem>
            <MenuItem icon={<Share2 size={16} />} onSelect={() => setDialog("share")}>{t("tree.share")}</MenuItem>
            <MenuItem icon={<Pencil size={16} />} onSelect={() => setDialog("rename")}>{t("tree.rename")}</MenuItem>
            <MenuSeparator />
            <MenuItem icon={<Trash2 size={16} />} onSelect={handleDeleteTree} danger>{t("tree.deleteTree")}</MenuItem>
          </>
        )}
      </Menu>
    </div>
  );

  return (
    <div className="workspace">
      <TopBar wide context={context} actions={actions} />

      {error && <div className="error ws-error">{error}</div>}

      <main className="ws-body">
        <div className="ws-canvas">
          {loaded && people.length === 0 ? (
            <div className="onboarding">
              <div className="empty-icon"><Sprout size={26} /></div>
              <h2 className="onboarding-title">{canEdit ? t("tree.onboardTitle") : t("tree.emptyPeople")}</h2>
              {canEdit && (
                <>
                  <p className="muted onboarding-text">{t("tree.onboardText")}</p>
                  <button className="primary" onClick={() => setDialog("addPerson")}>
                    <UserPlus size={16} /> {t("tree.startSelf")}
                  </button>
                  <ol className="onboarding-steps">
                    <li>{t("tree.step1")}</li>
                    <li>{t("tree.step2")}</li>
                    <li>{t("tree.step3")}</li>
                  </ol>
                </>
              )}
            </div>
          ) : (
            <TreeView
              people={people}
              relationships={relationships}
              mainId={mainId}
              selectedId={selectedId}
              onSelect={(id) => {
                setSelectedId(id);
                setPanelOpen(true);
              }}
              onOpen={(id) => router.push(`/trees/${treeId}/person/${id}`)}
              insetRight={docked ? PANEL_W + PANEL_GAP * 2 : 0}
              insetBottom={isPhone ? SHEET_PEEK : 0}
            />
          )}
        </div>

        {people.length > 0 && !isPhone && !panelOpen && (
          <button
            className="ws-panel-reopen tree-float"
            onClick={() => setPanelOpen(true)}
            title={t("tree.showPanel")}
            aria-label={t("tree.showPanel")}
          >
            <PanelRightOpen size={18} />
          </button>
        )}

        {people.length > 0 && isPhone && (
          <BottomSheet
            expanded={sheetExpanded}
            onExpandedChange={setSheetExpanded}
            label={t("tree.panelLabel")}
            expandLabel={t("tree.showPanel")}
            collapseLabel={t("tree.hidePanel")}
          >
            {panelContent}
          </BottomSheet>
        )}

        {people.length > 0 && !isPhone && panelOpen && (
          <aside className="ws-panel" aria-label={t("tree.panelLabel")}>
            <button
              className="icon-btn sm ghost ws-panel-close"
              onClick={() => setPanelOpen(false)}
              title={t("tree.hidePanel")}
              aria-label={t("tree.hidePanel")}
            >
              <PanelRightClose size={16} />
            </button>
            {panelContent}
          </aside>
        )}

        {isPhone && canEdit && people.length > 0 && !sheetExpanded && (
          <button
            className="fab primary"
            style={{ bottom: SHEET_PEEK + 64 }}
            onClick={() => setDialog("addPerson")}
            aria-label={t("tree.addPerson")}
            title={t("tree.addPerson")}
          >
            <Plus size={22} />
          </button>
        )}
      </main>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        people={people}
        actions={paletteActions}
        onPickPerson={focusPerson}
      />

      {dialog === "addPerson" && (
        <Modal title={t("tree.addPerson")} subtitle={t("tree.addPersonSub")} onClose={closeDialog}>
          <PersonForm
            submitLabel={t("tree.addPerson")}
            onCancel={closeDialog}
            onSubmit={async (values) => {
              const created = await api.createPerson(treeId, {
                ...values,
                birth_date: values.birth_date || null,
                death_date: values.death_date || null,
              });
              closeDialog();
              await reload();
              focusPerson(created.id);
            }}
          />
        </Modal>
      )}

      {dialog === "connect" && (
        <Modal title={t("tree.connect")} subtitle={t("tree.connectSub")} onClose={closeDialog}>
          <RelationshipForm
            people={people}
            anchorId={selectedId ?? undefined}
            onCancel={closeDialog}
            onSubmit={async (body) => {
              await api.createRelationship(treeId, body);
              closeDialog();
              await reload();
            }}
          />
        </Modal>
      )}

      {dialog === "archived" && (
        <Modal title={t("tree.archivedTitle")} subtitle={t("tree.archivedSub")} onClose={closeDialog}>
          {archived.length === 0 ? (
            <p className="muted mb-0">{t("tree.noArchived")}</p>
          ) : (
            <div className="member-list">
              {archived.map((p) => (
                <div key={p.id} className="member-row">
                  <span className={`avatar ${genderClass(p.gender)}`}>{initials(p.name)}</span>
                  <span className="grow truncate">{p.name}</span>
                  {isOwner && (
                    <button
                      className="icon-btn sm danger"
                      onClick={() => deleteForever(p.id, p.name)}
                      title={t("tree.deleteForever")}
                      aria-label={`${t("tree.deleteForever")}: ${p.name}`}
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                  <button className="sm" onClick={() => restorePerson(p.id)}>
                    <ArchiveRestore size={15} /> {t("tree.restore")}
                  </button>
                </div>
              ))}
            </div>
          )}
        </Modal>
      )}

      {dialog === "rename" && tree && (
        <Modal title={t("tree.rename")} onClose={closeDialog}>
          <RenameForm
            initial={tree.name}
            onCancel={closeDialog}
            onSave={async (name) => {
              await api.updateTree(treeId, { name });
              closeDialog();
              await reload();
            }}
          />
        </Modal>
      )}

      {dialog === "members" && tree && (
        <Modal title={t("tree.members")} subtitle={t("tree.membersSub")} onClose={closeDialog} size="lg">
          <MembersPanel treeId={treeId} />
        </Modal>
      )}

      {dialog === "share" && tree && (
        <Modal title={t("tree.share")} subtitle={t("tree.shareSub")} onClose={closeDialog} size="lg">
          <ShareLinksPanel treeId={treeId} people={people} />
        </Modal>
      )}

      {dialog === "places" && tree && (
        <Modal title={t("tree.placesTitle")} subtitle={t("tree.placesSub")} onClose={closeDialog} size="lg">
          <PlacesPanel treeId={treeId} />
        </Modal>
      )}

      {dialog === "data" && tree && (
        <Modal title={t("tree.dataTitle")} subtitle={t("tree.dataSub")} onClose={closeDialog}>
          <DataPanel treeId={treeId} treeName={tree.name} onImported={() => reload()} />
        </Modal>
      )}

      {addRelative && selected && (
        <Modal
          title={t("addrel.addKind", { kind: t(`kind.${addRelative}`) })}
          subtitle={t("tree.addPersonSub")}
          onClose={() => setAddRelative(null)}
        >
          <AddRelativeForm
            treeId={treeId}
            anchor={selected}
            kind={addRelative}
            people={people}
            onCancel={() => setAddRelative(null)}
            onDone={async (createdId) => {
              setAddRelative(null);
              await reload();
              setSelectedId(createdId);
            }}
          />
        </Modal>
      )}
    </div>
  );
}

function RenameForm({
  initial,
  onSave,
  onCancel,
}: {
  initial: string;
  onSave: (name: string) => Promise<void>;
  onCancel: () => void;
}) {
  const { t } = useI18n();
  const [name, setName] = useState(initial);
  const [busy, setBusy] = useState(false);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (!name.trim()) return;
        setBusy(true);
        try {
          await onSave(name.trim());
        } finally {
          setBusy(false);
        }
      }}
    >
      <label htmlFor="tree-name">{t("tree.nameLabel")}</label>
      <input id="tree-name" value={name} onChange={(e) => setName(e.target.value)} required />
      <div className="form-actions">
        <button type="button" onClick={onCancel}>{t("common.cancel")}</button>
        <button className="primary" type="submit" disabled={busy || !name.trim()}>
          {busy ? t("common.saving") : t("common.save")}
        </button>
      </div>
    </form>
  );
}
