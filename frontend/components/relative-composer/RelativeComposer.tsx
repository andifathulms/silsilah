"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowLeftRight, ArrowRight, ArrowUp, ChevronDown, CircleAlert, Clock, Heart, Info, Users } from "lucide-react";
import { isPlanLimit } from "@/lib/api";
import type { ChangeSet } from "@/lib/changes";
import {
  buildComposerChanges,
  composerPreview,
  emptySlot,
  excludedPeople,
  familyOf,
  initialState,
  kindReasons,
  marriageEndOf,
  orderPlan,
  parentSides,
  sharedParents,
  siblingParents,
  statusOf,
  type ComposerFamily,
  type ComposerState,
  type LinkKind,
  type MarriageStatus,
  type PersonSlot,
  type RelativeKind,
} from "@/lib/composer";
import { humanizeError } from "@/lib/errors";
import { GATES } from "@/lib/gates";
import { useI18n } from "@/lib/i18n";
import { fullName } from "@/lib/people";
import { normalizeName, type PersonIndex } from "@/lib/person-search";
import type { Entitlements, Person, Relationship, WriteMode } from "@/lib/types";
import { openUpgradeSheet } from "@/components/billing/UpgradeSheet";
import BottomSheet from "@/components/ui/BottomSheet";
import Button from "@/components/ui/Button";
import Chip from "@/components/ui/Chip";
import Field, { Textarea } from "@/components/ui/Field";
import GenderGlyph from "@/components/ui/GenderGlyph";
import IconButton from "@/components/ui/IconButton";
import RadioGroup from "@/components/ui/Radio";
import RadioCardGroup from "@/components/ui/RadioCard";
import SegmentedControl from "@/components/ui/SegmentedControl";
import Switch from "@/components/ui/Switch";
import BirthOrderField from "./BirthOrderField";
import CoParentField from "./CoParentField";
import ComposerFooter from "./ComposerFooter";
import FamilyPreview from "./FamilyPreview";
import KindSwitch, { KINDS } from "./KindSwitch";
import NameOrPerson from "./NameOrPerson";
import NamesField, { DateField } from "./NamesField";
import { registerDraft } from "@/lib/form-draft";
import { RetryAlert } from "@/components/workspace/SaveStatus";

export interface RelativeComposerProps {
  treeId: number;
  anchorId: number;
  /** undefined: ask first ("Tambah keluarga untuk …" with four cards). */
  kind?: RelativeKind;
  context?: { coParentId?: number; side?: "father" | "mother"; position?: number };
  people: Person[];
  relationships: Relationship[];
  index: PersonIndex;
  writeMode: WriteMode;
  entitlements?: Entitlements | null;
  planName?: string;
  peopleCount: number;
  /** false while the family is still loading. */
  ready: boolean;
  phone: boolean;
  /** "Lihat paket" goes to the billing page for the owner, else opens the upgrade sheet. */
  isOwner?: boolean;
  /** `onRetrying`: the workspace calls it when the save waits to be sent again (the form turns read-only). */
  onSubmit(changes: ChangeSet, summary: string, note: string, onRetrying: () => void): Promise<void>;
  /** The values kept across a 401 (lib/form-draft.ts): the form starts from them. */
  initial?: ComposerState;
  onDirty(dirty: boolean): void;
  onCancel(): void;
  onChangeParents(personId: number): void;
  onEditMarriage(relationshipId: number): void;
  /** The chooser starts on the last kind used this session (the key T, spec-editor §8.1). */
  preselect?: boolean;
}

const KIND_KEY = "silsilah_composer_kind";
const ICONS = { parent: ArrowUp, spouse: Heart, child: ArrowDown, sibling: ArrowLeftRight };
const STATUSES: MarriageStatus[] = ["married", "divorce", "death"];

/** Focus the field the composer opens on (phase 04 Task 15 step 14). The workspace calls it inside the tap's own
 *  handler, after mounting with flushSync, so a phone opens its keyboard. */
export function focusComposer(): boolean {
  const root = document.querySelector<HTMLElement>('[data-testid="composer"]');
  if (!root) return false;
  const el =
    root.querySelector<HTMLElement>("[data-autofocus]") ??
    root.querySelector<HTMLElement>(".rc-co input[type=radio]") ??
    root.querySelector<HTMLElement>('.radio-card input:not([aria-disabled="true"]):not(:disabled)');
  // The least scrolling that shows the field: a centred focus would push the title and the kinds out of view.
  el?.focus({ preventScroll: true });
  el?.scrollIntoView({ block: "nearest" });
  return !!el;
}

const filled = (s: PersonSlot) => s.personId !== null || s.name.trim() !== "";
const typedAnything = (s: ComposerState) =>
  [...s.rows, s.father, s.mother, ...(s.coParent?.type === "new" ? [s.coParent.slot] : [])].some(
    (x) => x.name.trim() !== "" || x.personId !== null || !!x.birth.date || !!x.death.date
  ) ||
  s.note.trim() !== "" ||
  !!s.marriageStart.date ||
  !!s.marriageEnd?.date;

function writeKind(kind: RelativeKind) {
  try {
    sessionStorage.setItem(KIND_KEY, kind);
  } catch {
    /* private mode */
  }
}

/**
 * The one form for parents, a spouse, children and siblings (spec-editor §5, DECISIONS §12.8): desktop in the 400 px
 * panel beside the live tree, phone in a full sheet. It builds one ChangeSet and hands it to the workspace, which
 * saves it once; the footer says in a sentence what will happen before anything is sent.
 */
export default function RelativeComposer(props: RelativeComposerProps) {
  const {
    treeId, anchorId, kind: startKind, context, people, relationships, index, writeMode, entitlements, planName,
    peopleCount, ready, phone, isOwner, onSubmit, onDirty, onCancel, onChangeParents, onEditMarriage, preselect = false, initial,
  } = props;
  const { t } = useI18n();
  const router = useRouter();
  const uid = useId();
  const rootRef = useRef<HTMLFormElement>(null);
  const alertRef = useRef<HTMLDivElement>(null);
  const family = useMemo(() => familyOf(anchorId, people, relationships), [anchorId, people, relationships]);
  // Saudara for someone without parents: both parents start as "Belum diketahui" (stored as "Ayah {anchor}").
  const start = useMemo(() => ({ ...context, unknownParents: GATES.placeholderPerson }), [context]);

  const [state, setState] = useState<ComposerState | null>(() =>
    initial && family ? initial : startKind && family ? initialState(startKind, family, start) : null
  );
  const [choice, setChoice] = useState<RelativeKind | null>(() => {
    if (!preselect || !family) return null;
    let last: string | null = null;
    try {
      last = sessionStorage.getItem(KIND_KEY);
    } catch {
      /* private mode */
    }
    const kind = KINDS.find((k) => k === last);
    return kind && !kindReasons(family, t)[kind] ? kind : null;
  });
  useEffect(() => {
    if (!state && startKind && family) setState(initialState(startKind, family, start));
  }, [state, startKind, family, start]);
  useEffect(() => {
    if (state?.kind) writeKind(state.kind);
  }, [state?.kind]);

  const update = useCallback((patch: Partial<ComposerState>) => setState((s) => (s ? { ...s, ...patch } : s)), []);
  const changeKind = (kind: RelativeKind) =>
    setState((s) => {
      if (!s || !family) return s;
      const fresh = initialState(kind, family, start);
      return { ...s, kind, linkKind: fresh.linkKind, coParent: fresh.coParent, position: fresh.position };
    });

  const [submitting, setSubmitting] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const busy = useRef(false);
  const [refusal, setRefusal] = useState<string | null>(null);
  useEffect(() => setRefusal(null), [state]);
  useEffect(() => {
    if (refusal) alertRef.current?.focus();
  }, [refusal]);

  const [invalid, setInvalid] = useState<string[]>([]);
  const onValidity = useCallback(
    (key: string, ok: boolean) => setInvalid((v) => (ok ? (v.includes(key) ? v.filter((x) => x !== key) : v) : v.includes(key) ? v : [...v, key])),
    []
  );

  const proposing = writeMode === "propose";
  const endBeforeStart = useMemo(() => {
    if (!state || !family || state.kind !== "spouse") return false;
    const end = marriageEndOf(state, family);
    const start = state.marriageStart;
    return !!start.date && !!end.date && start.precision === "exact" && end.precision === "exact" && end.date < start.date;
  }, [state, family]);
  const preview = useMemo(
    () =>
      state && family
        ? composerPreview(state, family, { t, proposing, ready, entitlements, planName, peopleCount, badDate: invalid.length > 0 || endBeforeStart })
        : null,
    [state, family, t, proposing, ready, entitlements, planName, peopleCount, invalid.length, endBeforeStart]
  );
  const exclude = useMemo(
    () => (state && family ? excludedPeople(state, family, index, t) : new Map<number, string>()),
    // Only the kind and the link decide who is barred.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state?.kind, state?.linkKind, family, index, t]
  );

  // Dirty: something typed, picked or dated.
  const dirty = !!state && typedAnything(state);
  const onDirtyRef = useRef(onDirty);
  onDirtyRef.current = onDirty;
  useEffect(() => onDirtyRef.current(dirty), [dirty]);

  // Focus on opening, and again when the chooser hands over to the form.
  const stage = state ? "form" : "chooser";
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      if (!rootRef.current?.contains(document.activeElement)) focusComposer();
    });
    return () => cancelAnimationFrame(id);
  }, [stage]);

  // Phone: the footer stands on the keyboard (CONTRACTS §2.3 --vv-bottom).
  useEffect(() => {
    if (!phone) return;
    const vv = window.visualViewport;
    const sheet = rootRef.current?.closest<HTMLElement>(".detent-sheet");
    if (!vv || !sheet) return;
    let frame = 0;
    const set = () => {
      frame = 0;
      sheet.style.setProperty("--vv-bottom", `${Math.max(0, window.innerHeight - vv.height - vv.offsetTop)}px`);
    };
    const on = () => {
      if (!frame) frame = requestAnimationFrame(set);
    };
    vv.addEventListener("resize", on);
    vv.addEventListener("scroll", on);
    set();
    return () => {
      vv.removeEventListener("resize", on);
      vv.removeEventListener("scroll", on);
      cancelAnimationFrame(frame);
      sheet.style.removeProperty("--vv-bottom");
    };
  }, [phone]);

  // "Batal" while the save is retrying asks first, and "Buang" stops it (the workspace's leaveView).
  const cancel = () => {
    if (!busy.current || retrying) onCancel();
  };

  // A session that ends keeps what was typed (lib/form-draft.ts); files and photos are not kept.
  const draftRef = useRef<ComposerState | null>(null);
  draftRef.current = dirty ? state : null;
  useEffect(
    () =>
      registerDraft(() =>
        draftRef.current ? { view: { view: "composer", anchorId, kind: draftRef.current.kind, context }, values: draftRef.current } : null
      ),
    [anchorId, context]
  );

  async function submit() {
    if (!state || !family || !preview || !preview.canSubmit || refusal || busy.current) return;
    const changes = buildComposerChanges(state, family);
    busy.current = true;
    setSubmitting(true);
    try {
      await onSubmit(changes, preview.summary, proposing ? state.note.trim() : "", () => setRetrying(true));
    } catch (err) {
      // A 402 already opened the upgrade sheet over the intact form.
      if (!isPlanLimit(err)) setRefusal(humanizeError(err, t));
    } finally {
      busy.current = false;
      setSubmitting(false);
      setRetrying(false);
    }
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLFormElement>) {
    if (e.key !== "Enter" || e.defaultPrevented || e.nativeEvent.isComposing) return;
    const el = e.target as HTMLElement;
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      if (state) submit();
      return;
    }
    if (el.tagName !== "INPUT") return; // a textarea adds a line; buttons do their own thing
    const type = (el as HTMLInputElement).type;
    if (type !== "text" && type !== "search" && type !== "") return;
    e.preventDefault();
    const next = el.dataset.next ? document.getElementById(el.dataset.next) : null;
    if (next) next.focus();
    else if (state) submit();
  }

  function seePlans() {
    if (!preview?.limit) return;
    if (isOwner) router.push(`/trees/${treeId}/billing`);
    else openUpgradeSheet({ limit: preview.limit.kind, allowed: preview.limit.kind === "people" ? entitlements?.max_people ?? null : entitlements?.max_generations ?? null });
  }

  if (!family) return null;
  const anchor = fullName(family.anchor);

  // ---------------------------------------------------------------- chooser
  if (!state) {
    const reasons = kindReasons(family, t);
    const cards = (
      <RadioCardGroup
        label={t("composer.kindLabel")}
        name={`${uid}-kind`}
        value={choice}
        onChange={setChoice}
        options={KINDS.map((k) => ({
          value: k,
          title: t(`composer.tab.${k}`),
          text: t(`composer.choose.${k}`, { name: anchor }),
          icon: ICONS[k],
          disabled: !!reasons[k],
          reason: reasons[k],
        }))}
      />
    );
    const go = () => {
      if (!choice) return;
      setState(initialState(choice, family, start));
    };
    const foot = (
      <div className={`rc-foot${phone ? " is-phone" : ""}`}>
        <div className="rc-foot-row">
          <span className="rc-hint" />
          <div className="rc-foot-buttons">
            <Button size={phone ? 56 : 48} onClick={cancel}>{t("common.cancel")}</Button>
            <Button size={phone ? 56 : 48} variant="filled" iconEnd={ArrowRight} disabled={!choice} onClick={go} data-testid="composer-submit">
              {t("composer.next")}
            </Button>
          </div>
        </div>
      </div>
    );
    const body = (
      <form ref={rootRef} className={`rc rc-chooser${phone ? " is-phone" : ""}`} data-testid="composer" onSubmit={(e) => (e.preventDefault(), go())}>
        {phone && (
          <div className="rc-ptop">
            <PhoneHead anchor={family.anchor} onClose={cancel} />
          </div>
        )}
        <div className="rc-scroll">
          {!phone && <h3 className="h3 rc-title">{t("composer.title", { name: anchor })}</h3>}
          {cards}
        </div>
        {!phone && foot}
      </form>
    );
    return phone ? (
      <BottomSheet detent="full" onDetentChange={(d) => d !== "full" && cancel()} label={t("composer.titleShort")} modal onClose={cancel} footer={foot}>
        {body}
      </BottomSheet>
    ) : body;
  }

  // ------------------------------------------------------------------ form
  const p = preview!;
  const plan = orderPlan(state, family);
  const filledCount = state.rows.filter(filled).length;
  const thisYear = new Date().getFullYear();
  const yearOf = (x?: Person | null) => (x?.birth_date ? Number(x.birth_date.slice(0, 4)) : null);
  const parentsForHint =
    state.kind === "child"
      ? [family.anchor, state.coParent?.type === "person" ? family.people.find((x) => x.id === (state.coParent as { id: number }).id) : null]
      : sharedParents(family);
  const parentYears = parentsForHint.map(yearOf).filter((y): y is number => y !== null);
  const hintYear = parentYears.length ? Math.max(...parentYears) + 25 : thisYear - 40;
  const parentsFull = state.kind === "parent" && state.linkKind === "bio" && parentSides(state, family).free === 0;

  const common = { state, family, update, index, exclude, onValidity, anchor };
  let fields: React.ReactNode = null;
  if (state.kind === "parent")
    fields = <ParentFields {...common} side={context?.side} onChangeParents={() => onChangeParents(family.anchor.id)} />;
  else if (state.kind === "spouse") fields = <SpouseFields {...common} onEditMarriage={onEditMarriage} />;
  else {
    const names = (
      <NamesField
        key={state.kind}
        kind={state.kind}
        rows={state.rows}
        onRows={(rows) => update({ rows })}
        index={index}
        anchorId={family.anchor.id}
        anchorName={anchor}
        exclude={exclude}
        first={plan.plan.first}
        hintYear={hintYear}
        twinChip={GATES.kembar && state.linkKind === "bio"}
        onChangeParents={onChangeParents}
        onValidity={onValidity}
        autoFocus={!(state.kind === "child" && state.coParent === null)}
      />
    );
    const order = (
      <BirthOrderField count={filledCount} existing={plan.existing} position={plan.position} first={plan.plan.first} onPosition={(position) => update({ position })} />
    );
    fields =
      state.kind === "child" ? (
        <>
          <CoParentField family={family} value={state.coParent} onChange={(coParent) => update({ coParent })} ready={ready} index={index} exclude={exclude} />
          <LinkKindField label={t("composer.relationTo", { name: anchor })} value={state.linkKind} onChange={(linkKind) => update({ linkKind })} />
          {names}
          {order}
        </>
      ) : (
        <>
          <SiblingParents {...common} />
          {names}
          <RadioGroup
            label={t("composer.sib.age")}
            options={(["older", "younger", "unknown"] as const).map((v) => ({ value: v, label: t(v === "unknown" ? "composer.sib.ageUnknown" : `composer.sib.${v}`) }))}
            value={state.siblingAge}
            onChange={(siblingAge) => update({ siblingAge, position: null })}
          />
          {order}
        </>
      );
  }

  const note = proposing && (
    <Field label={t("proposals.noteLabel")}>
      <Textarea rows={3} value={state.note} placeholder={t("proposals.notePlaceholder")} onChange={(e) => update({ note: e.target.value })} />
    </Field>
  );
  const limitNotice = p.limit && (
    <div className="rc-info">
      <Info size={20} aria-hidden />
      <p>{p.limit.notice}</p>
    </div>
  );
  const previewCard = (
    <section className="rc-preview" aria-labelledby={`${uid}-pv`}>
      <h4 id={`${uid}-pv`}>{t("composer.preview")}</h4>
      <FamilyPreview diagram={p.diagram} label={p.sentence || t("composer.hint")} />
      <p className={p.sentence ? undefined : "is-hint"}>{p.sentence || t("composer.hint")}</p>
    </section>
  );
  const alert = refusal && (
    <div ref={alertRef} className="rc-alert" role="alert" tabIndex={-1}>
      <CircleAlert size={20} aria-hidden />
      <p>{refusal}</p>
    </div>
  );
  const footer = (
    <>
      {retrying ? <RetryAlert phone={phone} /> : alert}
      <ComposerFooter
        preview={p}
        proposing={proposing}
        phone={phone}
        submitting={submitting}
        retrying={retrying}
        refusal={refusal}
        cancelOnly={parentsFull}
        onCancel={cancel}
        onSeePlans={seePlans}
        onSubmit={submit}
      />
    </>
  );
  const pendingNotice = proposing && (
    <p className="rc-notice">
      <Clock size={20} aria-hidden />
      <span>{t("edit.reviewedTop")}</span>
    </p>
  );

  const form = (
    <form
      ref={rootRef}
      className={`rc${phone ? " is-phone" : ""}`}
      data-testid="composer"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      onKeyDown={onKeyDown}
    >
      {phone && (
        <div className="rc-ptop">
          <PhoneHead anchor={family.anchor} onClose={cancel} />
          <KindSwitch value={state.kind} onChange={changeKind} />
          <PhonePreview caption={p.caption} diagram={p.diagram} sentence={p.sentence || t("composer.hint")} />
        </div>
      )}
      <div className="rc-scroll">
        <fieldset className="rc-fields" disabled={submitting}>
          {pendingNotice}
          {!phone && <h3 className="h3 rc-title">{t("composer.title", { name: anchor })}</h3>}
          {!phone && <KindSwitch value={state.kind} onChange={changeKind} />}
          {fields}
          {note}
          {limitNotice}
          {!phone && previewCard}
        </fieldset>
      </div>
      {!phone && footer}
    </form>
  );

  return phone ? (
    <BottomSheet detent="full" onDetentChange={(d) => d !== "full" && cancel()} label={t("composer.titleShort")} modal onClose={cancel} footer={footer}>
      {form}
    </BottomSheet>
  ) : form;
}

/* ------------------------------------------------------------------ parts */

function PhoneHead({ anchor, onClose }: { anchor: Person; onClose: () => void }) {
  const { t } = useI18n();
  return (
    <div className="rc-phead">
      <IconButton kind="close" label={t("common.close")} onClick={onClose} />
      <h2>{t("composer.titleShort")}</h2>
      <span className="rc-anchor">
        <GenderGlyph gender={anchor.gender} size={16} />
        <span>{fullName(anchor)}</span>
      </span>
    </div>
  );
}

function PhonePreview({ caption, diagram, sentence }: { caption: string; diagram: Parameters<typeof FamilyPreview>[0]["diagram"]; sentence: string }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className="rc-pvrow">
      <button
        type="button"
        className="rc-pvtoggle"
        aria-expanded={open}
        aria-controls={id}
        aria-label={`${caption}, ${t(open ? "composer.collapse" : "composer.expand")}`}
        onClick={() => setOpen((o) => !o)}
      >
        <span>{caption}</span>
        <ChevronDown size={20} aria-hidden />
      </button>
      <div id={id} hidden={!open} className="rc-pvbody">
        {open && <FamilyPreview diagram={diagram} label={sentence} phone />}
      </div>
    </div>
  );
}

function LinkKindField({ label, value, onChange }: { label: string; value: LinkKind; onChange: (v: LinkKind) => void }) {
  const { t } = useI18n();
  const kinds: LinkKind[] = GATES.asuh ? ["bio", "adopted", "raised"] : ["bio", "adopted"];
  return (
    <div className="rc-group">
      <span className="rc-label">{label}</span>
      <SegmentedControl label={label} options={kinds.map((k) => ({ value: k, label: t(`composer.seg.${k}`) }))} value={value} onChange={onChange} />
    </div>
  );
}

interface CommonProps {
  state: ComposerState;
  family: ComposerFamily;
  update: (patch: Partial<ComposerState>) => void;
  index: PersonIndex;
  exclude: Map<number, string>;
  onValidity: (key: string, ok: boolean) => void;
  anchor: string;
}

/** One parent place: the name or a person already in the tree, "Ayah sudah wafat" and the date of death. */
function SideField({
  side, label, slot, onSlot, common, next, id, autoFocus, unknown = false,
}: { side: "father" | "mother"; label: string; slot: PersonSlot; onSlot: (s: PersonSlot) => void; common: CommonProps; next?: string; id: string; autoFocus?: boolean; unknown?: boolean }) {
  const { t } = useI18n();
  return (
    <div className="rc-side">
      <NameOrPerson
        id={id}
        label={label}
        slot={slot}
        onChange={onSlot}
        index={common.index}
        anchorId={common.family.anchor.id}
        exclude={common.exclude}
        next={next}
        enterKeyHint={next ? "next" : "done"}
        autoFocus={autoFocus}
        unknownToggle={unknown}
      />
      {slot.personId == null && (
        <div className="rc-toggles">
          <Chip selected={slot.deceased} onClick={() => onSlot({ ...slot, deceased: !slot.deceased })}>{t(`composer.deceased.${side}`)}</Chip>
        </div>
      )}
      {slot.personId == null && slot.deceased && (
        <DateField vkey={`${id}-death`} label={t("composer.deathDate")} value={slot.death} onChange={(death) => onSlot({ ...slot, death })} onValidity={common.onValidity} />
      )}
    </div>
  );
}

/** "Mereka menikah" and its status, when the form ends with two parents. */
function Married({ common, dead }: { common: CommonProps; dead: boolean }) {
  const { t } = useI18n();
  const { state, update } = common;
  return (
    <div className="rc-group">
      <Switch checked={state.parentsMarried} onChange={(parentsMarried) => update({ parentsMarried })} label={t("composer.married")} />
      {state.parentsMarried && (
        <>
          <span className="rc-label">{t("composer.marriageStatus")}</span>
          <SegmentedControl
            label={t("composer.marriageStatus")}
            options={STATUSES.map((v) => ({ value: v, label: t(`composer.status.${v}`) }))}
            value={statusOf(state.parentsStatus, dead)}
            onChange={(parentsStatus) => update({ parentsStatus })}
          />
        </>
      )}
    </div>
  );
}

/** Orang tua (spec-editor §4.1). */
function ParentFields({ side, onChangeParents, ...common }: CommonProps & { side?: "father" | "mother"; onChangeParents: () => void }) {
  const { t } = useI18n();
  const uid = useId();
  const { state, family, update, index, anchor } = common;
  const sides = parentSides(state, family);
  const count = (k: LinkKind) => family.parents.filter((x) => x.kind === k).length;
  const [noAsk, setNoAsk] = useState(false);
  const [looseSide, setLooseSide] = useState<"father" | "mother">(sides.loose?.gender === "female" ? "father" : "mother");
  const fatherId = `${uid}-father`;
  const motherId = `${uid}-mother`;

  const counts = (
    <>
      <p className="rc-muted num">{t("composer.parentCount", { kind: t("composer.kind.bio"), name: anchor, n: count("bio") })}</p>
      {count("adopted") > 0 && <p className="rc-muted num">{t("composer.parentCount", { kind: t("composer.kind.adopted"), name: anchor, n: count("adopted") })}</p>}
    </>
  );
  const linkKind = (
    <LinkKindField
      label={t("composer.linkLabel")}
      value={state.linkKind}
      onChange={(linkKind) => update({ linkKind })}
    />
  );
  const known = sides.known.map((person) => (
    <p key={person.id} className="rc-known">
      <GenderGlyph gender={person.gender} />
      <span>
        {t("composer.knownParent", {
          side: person.gender === "male" ? t("composer.father") : person.gender === "female" ? t("composer.mother") : t("composer.otherParent"),
          name: fullName(person),
        })}
      </span>
    </p>
  ));

  if (sides.free === 0) {
    const [a, b] = sides.known;
    return (
      <>
        {counts}
        {linkKind}
        {state.linkKind === "bio" && a && b ? (
          <div className="rc-group">
            <p>{t("composer.bothParents", { name: anchor, a: fullName(a), b: fullName(b) })}</p>
            <div className="rc-info-actions">
              <Button onClick={() => update({ linkKind: "adopted" })}>{t("composer.addAdoptive")}</Button>
              <Button onClick={onChangeParents}>{t("composer.changeParents")}</Button>
            </div>
          </div>
        ) : known}
      </>
    );
  }

  // Which places are open: both, the one the known parent leaves, or one place that the reader names.
  const open: ("father" | "mother")[] =
    sides.free === 2 ? ["father", "mother"] : sides.father ? ["mother"] : sides.mother ? ["father"] : [looseSide];
  const slotOf = (s: "father" | "mother") => (s === "father" ? state.father : state.mother);
  const setSlot = (s: "father" | "mother", slot: PersonSlot) => update(s === "father" ? { father: slot } : { mother: slot });
  const focusSide = side && open.includes(side) ? side : open.find((s) => !filled(slotOf(s))) ?? open[0];

  // "Apakah Rina, istri Ahmad, juga ibu kandung Gita?": one known parent with exactly one marriage that did not start after the birth.
  let ask: React.ReactNode = null;
  if (sides.known.length === 1 && !noAsk) {
    const kp = sides.known[0];
    const spouses = index.spouses.get(kp.id) ?? [];
    const sp = spouses.length === 1 ? index.byId.get(spouses[0]) ?? null : null;
    const rel = sp && family.relationships.find((r) => r.type === "spouse" && [r.person_a, r.person_b].includes(kp.id) && [r.person_a, r.person_b].includes(sp.id));
    const birth = family.anchor.birth_date;
    const target: "father" | "mother" = sp?.gender === "male" ? "father" : sp?.gender === "female" ? "mother" : open[0];
    if (sp && rel && open.includes(target) && !filled(slotOf(target)) && !common.exclude.has(sp.id) && !(rel.start_date && birth && rel.start_date > birth)) {
      const g = sp.gender === "male" || sp.gender === "female" ? sp.gender : "none";
      ask = (
        <div className="rc-info">
          <Users size={20} aria-hidden />
          <div>
            <p>{t("composer.askSpouse", { spouse: fullName(sp), role: t(`composer.spouseWord.${g}`), parent: fullName(kp), word: t(`composer.parentWord.${g}`), name: anchor })}</p>
            <div className="rc-info-actions">
              <Button size={40} onClick={() => setSlot(target, { ...emptySlot(target === "father" ? "male" : "female"), personId: sp.id, name: sp.name })}>{t("composer.yes")}</Button>
              <Button size={40} variant="text" onClick={() => setNoAsk(true)}>{t("composer.no")}</Button>
            </div>
          </div>
        </div>
      );
    }
  }

  const typed = open.filter((s) => filled(slotOf(s)));
  const two = sides.known.length + typed.length === 2;
  const dead = typed.some((s) => {
    const slot = slotOf(s);
    return slot.personId === null ? slot.deceased : !family.people.find((x) => x.id === slot.personId)?.is_living;
  }) || sides.known.some((x) => !x.is_living);

  return (
    <>
      {counts}
      {linkKind}
      {known}
      {ask}
      {sides.free === 1 && !sides.father && !sides.mother && (
        <SegmentedControl
          label={t("composer.otherParent")}
          options={[{ value: "father" as const, label: t("composer.father") }, { value: "mother" as const, label: t("composer.mother") }]}
          value={looseSide}
          onChange={(s) => {
            const from = slotOf(looseSide);
            setLooseSide(s);
            update(s === "father" ? { father: { ...from, gender: "male" }, mother: emptySlot("female") } : { mother: { ...from, gender: "female" }, father: emptySlot("male") });
          }}
        />
      )}
      {open.map((s, i) => (
        <SideField
          key={s}
          side={s}
          id={s === "father" ? fatherId : motherId}
          label={sides.free === 1 && !sides.father && !sides.mother ? t("composer.otherParent") : t(`composer.${s}`)}
          slot={slotOf(s)}
          onSlot={(slot) => setSlot(s, slot)}
          common={common}
          next={i < open.length - 1 ? (open[i + 1] === "father" ? fatherId : motherId) : undefined}
          autoFocus={s === focusSide}
        />
      ))}
      {two && <Married common={common} dead={dead} />}
    </>
  );
}

/** Pasangan (spec-editor §4.3). */
function SpouseFields({ onEditMarriage, ...common }: CommonProps & { onEditMarriage: (relationshipId: number) => void }) {
  const { t } = useI18n();
  const uid = useId();
  const { state, family, update, index, exclude, onValidity, anchor } = common;
  const slot = state.rows[0] ?? emptySlot();
  const setSlot = (next: PersonSlot) => update({ rows: [next, ...state.rows.slice(1)] });
  const chosen = slot.personId != null ? family.people.find((x) => x.id === slot.personId) ?? null : null;
  const dead = (chosen ? !chosen.is_living : slot.deceased) || !family.anchor.is_living;
  const status = statusOf(state.marriageStatus, dead);
  const end = marriageEndOf(state, family);
  const start = state.marriageStart;
  const endError = !!start.date && !!end.date && start.precision === "exact" && end.precision === "exact" && end.date < start.date;
  const anchorYear = family.anchor.birth_date ? Number(family.anchor.birth_date.slice(0, 4)) + 25 : undefined;
  const whoDied = chosen && !chosen.is_living ? chosen : slot.personId == null && slot.deceased ? null : !family.anchor.is_living ? family.anchor : null;
  const ongoing = family.spouses.filter((s) => !s.ended);
  const already = slot.personId == null && slot.name.trim() ? family.spouses.find((s) => normalizeName(s.person.name) === normalizeName(slot.name) || normalizeName(fullName(s.person)) === normalizeName(slot.name)) : undefined;
  const opposite = slot.gender === "male" ? "female" : "male";

  return (
    <>
      <NameOrPerson id={`${uid}-name`} label={t("composer.spouseName")} slot={slot} onChange={setSlot} index={index} anchorId={family.anchor.id} exclude={exclude} autoFocus />
      {already && (
        <div className="rc-info">
          <Info size={20} aria-hidden />
          <div>
            <p>{t("marriage.already", { a: anchor, b: fullName(already.person) })}</p>
            <div className="rc-info-actions">
              <Button size={40} variant="text" onClick={() => onEditMarriage(already.rel.id)}>{t("marriage.open")}</Button>
            </div>
          </div>
        </div>
      )}
      {slot.personId == null && (
        <div className="rc-group">
          <span className="rc-label">{t("composer.spouseRole")}</span>
          <SegmentedControl
            label={t("composer.spouseRole")}
            options={[{ value: "male" as const, label: t("composer.husband") }, { value: "female" as const, label: t("composer.wife") }]}
            value={slot.gender as "male" | "female"}
            onChange={(gender) => setSlot({ ...slot, gender })}
          />
          {!family.anchor.gender && slot.gender && (
            <p className="rc-muted">{t("composer.anchorGender", { name: anchor, gender: t(`gender.${opposite}`).toLowerCase() })}</p>
          )}
          <div className="rc-toggles">
            <Chip selected={slot.deceased} onClick={() => setSlot({ ...slot, deceased: !slot.deceased })}>{t("composer.deceased")}</Chip>
          </div>
          {slot.deceased && (
            <DateField vkey={`${uid}-death`} label={t("composer.deathDate")} value={slot.death} onChange={(death) => setSlot({ ...slot, death })} onValidity={onValidity} />
          )}
        </div>
      )}
      <DateField vkey={`${uid}-start`} label={t("composer.marriedOn")} value={start} hintYear={anchorYear} onChange={(marriageStart) => update({ marriageStart })} onValidity={onValidity} />
      <div className="rc-group">
        <span className="rc-label">{t("composer.status")}</span>
        <SegmentedControl
          label={t("composer.status")}
          options={STATUSES.map((v) => ({ value: v, label: t(`composer.status.${v}`) }))}
          value={status}
          onChange={(marriageStatus) => update({ marriageStatus, marriageEnd: null })}
        />
      </div>
      {status === "divorce" && (
        <DateField
          vkey={`${uid}-end`}
          label={t("composer.divorcedOn")}
          value={end}
          error={endError ? t("marriage.endBeforeStart") : undefined}
          onChange={(marriageEnd) => update({ marriageEnd })}
          onValidity={onValidity}
        />
      )}
      {status === "death" && (
        <div className="rc-group">
          <DateField
            vkey={`${uid}-end`}
            label={t("composer.endedOn")}
            value={end}
            error={endError ? t("marriage.endBeforeStart") : undefined}
            onChange={(marriageEnd) => update({ marriageEnd })}
            onValidity={onValidity}
          />
          {state.marriageEnd === null && end.date && (
            <p className="rc-muted">{t("composer.sameAsDeath", { name: whoDied ? fullName(whoDied) : slot.name.trim() })}</p>
          )}
        </div>
      )}
      {ongoing.length > 0 && (
        <div className="rc-others">
          <span className="rc-label">{t("composer.others", { name: anchor })}</span>
          {ongoing.map((o) => {
            const year = o.rel.start_date ? o.rel.start_date.slice(0, 4) : "";
            return (
              <div key={o.rel.id} className="rc-group">
                <p className="rc-known">
                  <GenderGlyph gender={o.person.gender} />
                  <span className="num">{year ? t("composer.others.row", { name: fullName(o.person), year }) : t("composer.others.rowNoYear", { name: fullName(o.person) })}</span>
                </p>
                <SegmentedControl
                  label={t("composer.others.row", { name: fullName(o.person), year })}
                  options={STATUSES.map((v) => ({ value: v, label: t(`composer.status.${v}`) }))}
                  value={state.otherMarriages[o.rel.id] as MarriageStatus}
                  onChange={(v) => update({ otherMarriages: { ...state.otherMarriages, [o.rel.id]: v } })}
                />
                <p className="rc-muted">{t("composer.others.ask", { name: fullName(o.person) })}</p>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}

/** The parents a new sibling shares (spec-editor §4.4 item 1). */
function SiblingParents(common: CommonProps) {
  const { t } = useI18n();
  const uid = useId();
  const { state, family, update, anchor } = common;
  const shared = sharedParents(family);
  const { added } = siblingParents(state, family);

  if (shared.length === 2)
    return (
      <div className="rc-group">
        <span className="rc-label">{t("composer.sib.label")}</span>
        <SegmentedControl
          label={t("composer.sib.label")}
          options={(["full", "father", "mother"] as const).map((v) => ({ value: v, label: t(`composer.sib.${v}`) }))}
          value={state.siblingKind}
          onChange={(siblingKind) => update({ siblingKind, position: null })}
        />
      </div>
    );

  if (shared.length === 1) {
    const one = shared[0];
    const missing: "father" | "mother" = one.gender === "female" ? "father" : "mother";
    return (
      <>
        <div className="rc-group">
          <p>{t("composer.sib.from", { name: fullName(one) })}</p>
          <p className="rc-muted">{t("composer.sib.oneParent", { anchor, name: fullName(one) })}</p>
        </div>
        <SideField
          side={missing}
          id={`${uid}-${missing}`}
          label={t("composer.otherParent")}
          slot={missing === "father" ? state.father : state.mother}
          onSlot={(slot) => update(missing === "father" ? { father: slot } : { mother: slot })}
          common={common}
        />
      </>
    );
  }

  return (
    <>
      <div className="rc-info">
        <Info size={20} aria-hidden />
        <p>{t("composer.sib.noParents", { anchor })}</p>
      </div>
      <SideField side="father" id={`${uid}-father`} label={t("composer.father")} slot={state.father} onSlot={(father) => update({ father })} common={common} next={`${uid}-mother`} unknown={GATES.placeholderPerson} />
      <SideField side="mother" id={`${uid}-mother`} label={t("composer.mother")} slot={state.mother} onSlot={(mother) => update({ mother })} common={common} unknown={GATES.placeholderPerson} />
      {added.length === 2 && !added.some((x) => x.unknown) && <Married common={common} dead={added.some((x) => x.deceased)} />}
    </>
  );
}
