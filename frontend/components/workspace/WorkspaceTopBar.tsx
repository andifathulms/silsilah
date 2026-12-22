"use client";

import { useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Archive,
  CalendarDays,
  Clock,
  CreditCard,
  Ellipsis,
  FolderInput,
  Gauge,
  Home,
  Inbox,
  Info,
  Keyboard,
  Link2,
  Lock,
  LogOut,
  MapPin,
  Pencil,
  Plus,
  Printer,
  Share2,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useBreakpoint } from "@/lib/breakpoints";
import type { Occasion, User } from "@/lib/types";
import Wordmark from "@/components/brand/Wordmark";
import Mark from "@/components/brand/Mark";
import Button from "@/components/ui/Button";
import IconButton from "@/components/ui/IconButton";
import SearchField from "@/components/ui/SearchField";
import Menu, { MenuItem, MenuSeparator } from "@/components/ui/Menu";
import PlanMeter from "@/components/billing/PlanMeter";
import TreeSwitcher from "@/components/tree-view/TreeSwitcher";
import OnThisDay from "@/components/occasions/OnThisDay";
import ThemeChoice from "@/components/chrome/ThemeChoice";
import LanguageChoice from "@/components/chrome/LanguageChoice";
import AccountMenu, { useSignOut } from "./AccountMenu";
import Skeleton from "@/components/ui/states/Skeleton";
import SaveStatus from "./SaveStatus";
import type { WorkspaceState } from "./Workspace";

/** Fit steps (spec-editor §11.4, BOARDS §12 G6): 1 search 240; 2 no key hint; 3 "Akan datang" → ⋯; 4 "Undang" → ⋯;
 *  5 "Bagikan" → ⋯; 6 no count; 7 the mark alone; 8 search as an icon; 9 "Usulan" → ⋯ and the name may shorten. */
const LAST_STEP = 9;

/** What the bar reads of the workspace; the Usulan page passes the same from what it loaded (07 Task 15). */
export type TopBarState = Pick<WorkspaceState, "tree" | "treeId" | "people" | "archived" | "status" | "canEdit" | "isOwner" | "openDialog">;

export interface WorkspaceTopBarProps {
  ws: TopBarState;
  /** "usulan": on the Usulan page, "Usulan" is the current page and "Tambah orang" is outline (BOARDS §12 G2). */
  page?: "tree" | "usulan";
  user: User | null;
  occasions: Occasion[] | null;
  /** The generations the tree has (the plan chip at the last allowed one). */
  generations: number;
  inboxCount: number;
  inboxAnchor: React.RefObject<HTMLSpanElement | null>;
  onInbox: () => void;
  onSearch: () => void;
  onShare: () => void;
  onOccasions: () => void;
  onKeys?: () => void;
  onAdd: () => void;
  /** At the people limit: "Tambah orang" shows `lock` and opens the upgrade sheet. */
  addLocked: boolean;
  /** Outline while the panel shows a proposal or a form ("Setujui" is the filled one then, G2). */
  addOutline: boolean;
  onDeleteTree: () => void;
  onOnline: () => void;
}

/** The workspace top bar (DECISIONS §9.2): 64 px from 1024, 56 below. Nothing named falls off: it moves into ⋯. */
export default function WorkspaceTopBar(props: WorkspaceTopBarProps) {
  const { ws, user, occasions, inboxCount, inboxAnchor, page = "tree" } = props;
  const onUsulan = page === "usulan";
  const { t, locale } = useI18n();
  const signOut = useSignOut();
  const desktop = useBreakpoint() === "desktop";
  const { tree, treeId, people, archived } = ws;
  const role = tree?.my_role;
  const mode = tree?.my_write_mode ?? null;
  const writes = mode != null;
  const member = role === "owner" || role === "editor";
  const showUsulan = member || inboxCount > 0;
  const hasOccasions = !!occasions && occasions.length > 0;
  const ent = tree?.entitlements;

  const chip =
    mode === "propose"
      ? { icon: Clock, text: t("workspace.chip.propose"), title: t("workspace.chip.proposeHint") }
      : role === "editor" && mode == null
        ? { icon: Info, text: t("workspace.chip.suggest") }
        : role === "viewer"
          ? { icon: Info, text: t("workspace.chip.viewer") }
          : null;

  // The plan chip: from 90 % of the people, or at the last allowed generation.
  const peopleNear = ent?.max_people != null && people.length >= ent.max_people * 0.9;
  const gensAtLast = ent?.max_generations != null && props.generations >= ent.max_generations;
  const planChip = peopleNear ? (
    <PlanMeter compact kind="people" used={people.length} max={ent!.max_people ?? null} href={`/trees/${treeId}/billing`} />
  ) : gensAtLast ? (
    <PlanMeter compact kind="generations" used={props.generations} max={ent!.max_generations ?? null} href={`/trees/${treeId}/billing`} />
  ) : null;

  // ---- fit: the bar measures itself and gives up items one step at a time ----
  const bar = useRef<HTMLElement>(null);
  const [step, setStep] = useState(0);
  useLayoutEffect(() => {
    const el = bar.current;
    if (!el?.parentElement) return;
    const ro = new ResizeObserver(() => setStep(0)); // start again, then shrink until it fits
    ro.observe(el.parentElement);
    // The save status grows while a save is retrying ("Belum tersimpan, mencoba lagi" + "Coba sekarang").
    const save = el.querySelector(".wk-save-slot");
    if (save) ro.observe(save);
    // Widths change once the faces are in: measure again from the start.
    let alive = true;
    document.fonts?.ready.then(() => alive && setStep(0));
    return () => {
      alive = false;
      ro.disconnect();
    };
  }, []);
  const name = tree?.name ?? "…";
  useLayoutEffect(() => setStep(0), [name, people.length, role, mode, locale, desktop, inboxCount, hasOccasions]);
  useLayoutEffect(() => {
    const el = bar.current;
    if (el && step < LAST_STEP && el.scrollWidth > el.clientWidth) setStep(step + 1);
  });

  const moved = {
    occasions: !desktop || step >= 3,
    invite: !desktop || step >= 4,
    share: !desktop || step >= 5,
    usulan: !desktop || step >= 9,
  };

  const usulanLabel = t("workspace.usulan");
  const more = (
    <Menu
      label={t("workspace.menu")}
      testId="more-button"
      triggerClassName={desktop ? "icon-btn" : "icon-btn is-48"}
      trigger={<Ellipsis className="icon" aria-hidden />}
      footer={
        <>
          <ThemeChoice />
          <LanguageChoice variant="segmented" />
          <button type="button" className="menu-row" onClick={signOut}>
            <LogOut size={20} aria-hidden />
            <span className="menu-words">{t("nav.logout")}</span>
          </button>
        </>
      }
    >
      {!desktop && chip && (
        <MenuItem icon={<chip.icon size={20} aria-hidden />} disabled>
          {chip.text}
        </MenuItem>
      )}
      {showUsulan && moved.usulan && (
        <MenuItem icon={<Inbox size={20} aria-hidden />} onSelect={props.onInbox} testId="inbox-button">
          {t("workspace.usulanN", { n: inboxCount })}
        </MenuItem>
      )}
      {hasOccasions && moved.occasions && (
        <MenuItem icon={<CalendarDays size={20} aria-hidden />} onSelect={props.onOccasions}>
          {t("occasion.comingUp")}
        </MenuItem>
      )}
      {member && moved.invite && (
        <MenuItem icon={<UserPlus size={20} aria-hidden />} href={`/trees/${treeId}/anggota?tab=undangan`}>
          {t("workspace.invite")}
        </MenuItem>
      )}
      {member && moved.share && (
        <MenuItem icon={<Share2 size={20} aria-hidden />} onSelect={props.onShare}>
          {t("tree.share")}
        </MenuItem>
      )}
      {(chip && !desktop) || (showUsulan && moved.usulan) || (hasOccasions && moved.occasions) || (member && (moved.invite || moved.share)) ? (
        <MenuSeparator />
      ) : null}
      {writes && (
        <>
          <MenuItem icon={<UserPlus size={20} aria-hidden />} onSelect={() => ws.openDialog("addPerson")}>
            {t("workspace.addUnlinked")}
          </MenuItem>
          <MenuItem icon={<Link2 size={20} aria-hidden />} onSelect={() => ws.openDialog("connect")} disabled={people.length < 2}>
            {t("tree.connectTwo")}
          </MenuItem>
          <MenuSeparator />
        </>
      )}
      <MenuItem icon={<MapPin size={20} aria-hidden />} onSelect={() => ws.openDialog("places")}>{t("tree.placesTitle")}</MenuItem>
      <MenuItem icon={<Printer size={20} aria-hidden />} href={`/trees/${treeId}/print`}>{t("tree.print")}</MenuItem>
      {ws.canEdit && (
        <MenuItem icon={<FolderInput size={20} aria-hidden />} onSelect={() => ws.openDialog("data")}>{t("tree.dataTitle")}</MenuItem>
      )}
      {ws.canEdit && archived.length > 0 && (
        <MenuItem icon={<Archive size={20} aria-hidden />} onSelect={() => ws.openDialog("archived")} hint={archived.length}>
          {t("tree.archivedTitle")}
        </MenuItem>
      )}
      <MenuItem icon={<CalendarDays size={20} aria-hidden />} href={`/trees/${treeId}/reunions`}>{t("reunion.title")}</MenuItem>
      <MenuItem
        icon={<CreditCard size={20} aria-hidden />}
        href={`/trees/${treeId}/billing`}
        hint={!desktop && ent?.max_people != null ? t("meter.people", { used: people.length, max: ent.max_people }) : undefined}
      >
        {t("billing.title")}
      </MenuItem>
      {desktop && props.onKeys && (
        <MenuItem icon={<Keyboard size={20} aria-hidden />} onSelect={props.onKeys}>{t("keys.title")}</MenuItem>
      )}
      <MenuSeparator />
      <MenuItem icon={<Users size={20} aria-hidden />} href={`/trees/${treeId}/anggota`}>{t("tree.members")}</MenuItem>
      {ws.isOwner && (
        <>
          <MenuItem icon={<Pencil size={20} aria-hidden />} onSelect={() => ws.openDialog("rename")}>{t("tree.rename")}</MenuItem>
          <MenuItem icon={<Trash2 size={20} aria-hidden />} onSelect={props.onDeleteTree} danger>{t("tree.deleteTree")}</MenuItem>
        </>
      )}
      {!desktop && (
        <>
          <MenuSeparator />
          <MenuItem icon={<Home size={20} aria-hidden />} href="/trees">{t("nav.myTrees")}</MenuItem>
          {user?.is_staff && <MenuItem icon={<Gauge size={20} aria-hidden />} href="/staf">{t("nav.staff")}</MenuItem>}
        </>
      )}
    </Menu>
  );

  // Loading and no access: the wordmark, a place for the tree's name while it loads, and the account (Task B5).
  if (ws.status === "loading" || ws.status === "denied") {
    return (
      <header className="wk-top" data-testid="top-bar" ref={bar}>
        <Link href="/trees" className="wk-home" aria-label={t("workspace.home")}>
          {desktop ? <Wordmark /> : <Mark size={28} />}
        </Link>
        {ws.status === "loading" && (
          <>
            {desktop && <span className="wk-rule" aria-hidden />}
            <span className="wk-switch-slot"><Skeleton width={160} height={20} /></span>
          </>
        )}
        <span className="wk-grow" />
        <AccountMenu user={user} gender="" />
      </header>
    );
  }

  if (!desktop) {
    return (
      <header className="wk-top" data-testid="top-bar" ref={bar}>
        <Link href="/trees" className="wk-home" aria-label={t("workspace.home")}>
          <Mark size={28} />
        </Link>
        <div className="wk-switch-slot">
          <TreeSwitcher currentId={treeId} name={name} />
        </div>
        <SaveStatus iconOnly onOnline={props.onOnline} />
        <IconButton kind="search" label={t("search.label")} onClick={props.onSearch} data-testid="search" />
        {more}
      </header>
    );
  }

  const addLabel = t("tree.addPerson");
  return (
    <header className="wk-top" data-testid="top-bar" data-tight={step >= 9 || undefined} ref={bar}>
      <Link href="/trees" className="wk-home" aria-label={t("workspace.home")}>
        {step >= 7 ? <Mark size={28} /> : <Wordmark />}
      </Link>
      <span className="wk-rule" aria-hidden />
      <div className="wk-switch-slot">
        <TreeSwitcher currentId={treeId} name={name} />
      </div>
      {step < 6 && <span className="wk-count">{t("tree.people", { count: people.length })}</span>}
      {chip && (
        <span className="wk-chip" title={chip.title}>
          <chip.icon size={16} aria-hidden />
          {chip.text}
        </span>
      )}
      {planChip}
      <span className="wk-save-slot">
        <SaveStatus onOnline={props.onOnline} />
      </span>
      <span className="wk-grow" />
      {step >= 8 ? (
        <IconButton kind="search" size={40} label={t("search.label")} onClick={props.onSearch} data-testid="search" />
      ) : (
        <SearchField placeholder={t("search.placeholder")} kbd={step < 2} narrow={step >= 1} onOpen={props.onSearch} />
      )}
      {showUsulan && !moved.usulan && (
        <span ref={inboxAnchor} style={{ display: "inline-flex" }}>
          {onUsulan ? (
            <span className="btn btn-dense wk-current" aria-current="page" data-testid="inbox-button">
              <Inbox className="icon" aria-hidden />
              {inboxCount > 0 ? `${usulanLabel} ` : usulanLabel}
              {inboxCount > 0 && <span className="count">{inboxCount}</span>}
            </span>
          ) : (
            <Button
              size={40}
              icon={Inbox}
              count={inboxCount > 0 ? inboxCount : undefined}
              onClick={props.onInbox}
              data-testid="inbox-button"
              aria-label={t("workspace.usulanAria", { n: inboxCount })}
            >
              {/* The space keeps "Usulan 2" one phrase for the accessible-name match. */}
              {inboxCount > 0 ? `${usulanLabel} ` : usulanLabel}
            </Button>
          )}
        </span>
      )}
      {!moved.occasions && <OnThisDay treeId={treeId} occasions={occasions} />}
      {member && !moved.invite && (
        <Button size={40} href={`/trees/${treeId}/anggota?tab=undangan`}>{t("workspace.invite")}</Button>
      )}
      {member && !moved.share && (
        <Button size={40} icon={Share2} onClick={props.onShare}>{t("tree.share")}</Button>
      )}
      {writes && ws.status === "ready" && (
        <Button size={40} variant={props.addOutline || onUsulan ? "outline" : "filled"} icon={props.addLocked ? Lock : Plus} onClick={props.onAdd}>
          {addLabel}
        </Button>
      )}
      {more}
      <AccountMenu user={user} gender={ws.people.find((p) => p.id === tree?.my_person)?.gender ?? ""} />
    </header>
  );
}

