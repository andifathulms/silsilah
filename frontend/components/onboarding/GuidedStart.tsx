"use client";

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { api, isPlanLimit } from "@/lib/api";
import { ChangeSet } from "@/lib/changes";
import {
  buildComposerChanges,
  composerPreview,
  emptySlot,
  familyOf,
  initialState,
  orderPlan,
  type ComposerFamily,
  type ComposerState,
  type PersonSlot,
  type RelativeKind,
} from "@/lib/composer";
import { humanizeError } from "@/lib/errors";
import { generationIndex } from "@/lib/generations";
import { guidedSteps, siblingNumbers, type GuidedMode, type GuidedStep } from "@/lib/guided";
import { useI18n } from "@/lib/i18n";
import { pushLayer } from "@/lib/layers";
import GarisKeluarga from "@/components/brand/GarisKeluarga";
import NameOrPerson from "@/components/relative-composer/NameOrPerson";
import NamesField from "@/components/relative-composer/NamesField";
import BottomSheet, { type Detent } from "@/components/ui/BottomSheet";
import Button from "@/components/ui/Button";
import Chip from "@/components/ui/Chip";
import Field, { Input } from "@/components/ui/Field";
import { useFeedback } from "@/components/ui/Feedback";
import GenderChoice, { type GenderValue } from "@/components/ui/GenderChoice";
import { usePersonIndex } from "@/components/ui/PersonPicker";
import Switch from "@/components/ui/Switch";
import type { WorkspaceState } from "@/components/workspace/Workspace";
import { ViewAlert } from "@/components/workspace/views/MarriageView";

type Stage = GuidedStep | "done";
const filled = (s: PersonSlot) => s.personId !== null || s.name.trim() !== "";
const NO_EXCLUDE = new Map<number, string>();

/** What the card remembers between steps: who was made, and what was typed in every step. */
interface Fields {
  name: string;
  gender: GenderValue;
  elderDeceased: boolean;
  father: PersonSlot;
  mother: PersonSlot;
  married: boolean;
  fatherParents: [PersonSlot, PersonSlot];
  motherParents: [PersonSlot, PersonSlot];
  siblings: PersonSlot[];
  nth: string;
  spouse: PersonSlot;
  children: PersonSlot[];
}
const grand = (): [PersonSlot, PersonSlot] => [{ ...emptySlot("male"), deceased: true }, { ...emptySlot("female"), deceased: true }];
const START: Fields = {
  name: "",
  gender: "",
  elderDeceased: true,
  father: emptySlot("male"),
  mother: emptySlot("female"),
  married: true,
  fatherParents: grand(),
  motherParents: grand(),
  siblings: [emptySlot()],
  nth: "",
  spouse: { ...emptySlot(), deceased: true },
  children: [emptySlot()],
};
interface Ids {
  first?: number;
  father?: number;
  mother?: number;
  spouse?: number;
}

/**
 * The first family of an empty tree (spec-editor §9.1; BOARDS Mulai 2-7): one question at a time in a card beside the
 * canvas while the tree grows behind it. Every "Lanjut" is one save through the workspace (one request, one toast with
 * "Urungkan"); undoing the latest step brings the card back to it.
 */
export default function GuidedStart({ ws, mode: startMode, onClose }: { ws: WorkspaceState; mode: GuidedMode; onClose: () => void }) {
  const { t } = useI18n();
  const { confirm } = useFeedback();
  const uid = useId();
  const index = usePersonIndex(ws.people, ws.relationships);
  const [mode, setMode] = useState<GuidedMode>(startMode);
  const [stage, setStage] = useState<Stage>("first");
  const [named, setNamed] = useState<{ father: boolean | null; mother: boolean | null }>({ father: null, mother: null });
  const [ids, setIds] = useState<Ids>({});
  const [f, setF] = useState<Fields>(START);
  const [busy, setBusy] = useState(false);
  const [alert, setAlert] = useState<string | null>(null);
  const [badDates, setBadDates] = useState<string[]>([]);
  const [detent, setDetent] = useState<Detent>("half");
  const cardRef = useRef<HTMLElement>(null);

  const steps = guidedSteps(mode, named.father, named.mother);
  const at = stage === "done" ? steps.length : steps.indexOf(stage);
  const last = at === steps.length - 1;
  const set = (patch: Partial<Fields>) => {
    setAlert(null);
    setF((x) => ({ ...x, ...patch }));
  };
  const nameOf = (id?: number) => (id != null ? (index.byId.get(id)?.name ?? "") : "");
  const firstName = nameOf(ids.first) || f.name.trim();

  // The anchor of each step, and the composer state it is built from.
  const anchorOf: Partial<Record<GuidedStep, number | undefined>> = {
    parents: ids.first,
    fatherParents: ids.father,
    motherParents: ids.mother,
    siblings: ids.first,
    spouse: ids.first,
    children: ids.first,
  };
  const anchorId = stage === "done" ? undefined : anchorOf[stage];
  const family: ComposerFamily | null = useMemo(
    () => (anchorId != null ? familyOf(anchorId, ws.people, ws.relationships) : null),
    [anchorId, ws.people, ws.relationships]
  );
  const KIND: Partial<Record<GuidedStep, RelativeKind>> = {
    parents: "parent",
    fatherParents: "parent",
    motherParents: "parent",
    siblings: "sibling",
    spouse: "spouse",
    children: "child",
  };
  function stateFor(step: GuidedStep, fam: ComposerFamily): ComposerState {
    const kind = KIND[step]!;
    const s = initialState(kind, fam);
    if (step === "parents") return { ...s, father: f.father, mother: f.mother, parentsMarried: f.married };
    if (step === "fatherParents" || step === "motherParents") {
      const [gf, gm] = step === "fatherParents" ? f.fatherParents : f.motherParents;
      return { ...s, father: gf, mother: gm, parentsMarried: true };
    }
    if (step === "siblings") return { ...s, rows: f.siblings };
    if (step === "spouse") return { ...s, rows: [f.spouse] };
    return { ...s, rows: f.children, coParent: ids.spouse != null ? { type: "person", id: ids.spouse } : s.coParent };
  }

  // Something typed in this step: the filled button waits until there is.
  const typed =
    stage === "first"
      ? f.name.trim() !== ""
      : stage === "parents"
        ? filled(f.father) || filled(f.mother)
        : stage === "fatherParents"
          ? f.fatherParents.some(filled)
          : stage === "motherParents"
            ? f.motherParents.some(filled)
            : stage === "siblings"
              ? f.siblings.some(filled)
              : stage === "spouse"
                ? filled(f.spouse)
                : stage === "children"
                  ? f.children.some(filled)
                  : false;
  const nth = f.nth.trim() === "" ? null : Number(f.nth);
  const nthBad = nth !== null && (!Number.isInteger(nth) || nth < 1 || nth > 30);

  // Escape (and Back) closes the card; with something typed it asks first.
  const askClose = useRef<() => void>(() => {});
  askClose.current = async () => {
    if (busy) return;
    if (typed && stage !== "done") {
      const ok = await confirm({ title: t("dirty.title"), body: t("dirty.body"), cancelLabel: t("dirty.keep"), confirmLabel: t("dirty.discard"), danger: true });
      if (!ok) return;
    }
    onClose();
  };
  useEffect(() => (ws.isPhone ? undefined : pushLayer(() => void askClose.current())), [ws.isPhone]);

  // Each step takes the focus on its first field (the done card on its first button).
  // On a phone the sheet keeps its question in view: the reader taps the field (which opens the keyboard).
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const el = cardRef.current?.querySelector<HTMLElement>("[data-autofocus], input:not([type=hidden]):not(:disabled), textarea, .btn");
      if (!ws.isPhone) el?.focus({ preventScroll: true });
      else cardRef.current?.closest(".detent-body, .sheet-body")?.scrollTo?.({ top: 0 });
    });
    return () => cancelAnimationFrame(id);
  }, [stage, mode, ws.isPhone]);

  /** The step's change, built as the composer builds it (`buildComposerChanges`). */
  function changesFor(step: GuidedStep, fam: ComposerFamily): { changes: ChangeSet; summary: string } {
    const s = stateFor(step, fam);
    const changes = buildComposerChanges(s, fam);
    const ctx = { t, proposing: ws.proposing, ready: true, entitlements: ws.tree?.entitlements, planName: ws.tree?.plan?.name, peopleCount: ws.people.length };
    const summary = composerPreview(s, fam, ctx).summary;
    if (step === "siblings" && nth !== null && !nthBad) {
      // "Anda anak ke-2": every new sibling, and the first person, get their number.
      const created = changes.ops.filter((o) => o.action === "create_person");
      const numbers = siblingNumbers(created.length, nth) ?? [];
      changes.ops = changes.ops.filter((o) => !(o.action === "update_person" && o.target_person === fam.anchor.id));
      created.forEach((o, i) => {
        o.payload = { ...(o.payload ?? {}), birth_order: numbers[i] };
      });
      changes.updatePerson(fam.anchor, { birth_order: nth });
    }
    return { changes, summary };
  }

  /** Back to a step after "Urungkan" took it away. */
  const restore = (step: GuidedStep, before: { named: typeof named; ids: Ids }) => () => {
    setNamed(before.named);
    setIds(before.ids);
    setStage(step);
  };

  async function next() {
    if (busy || !typed || stage === "done" || nthBad) return;
    const step = stage;
    const before = { named, ids };
    setBusy(true);
    setAlert(null);
    try {
      if (step === "first") {
        const name = f.name.trim();
        const changes = new ChangeSet();
        changes.createPerson({ name, gender: f.gender, is_living: !(mode === "elder" && f.elderDeceased) });
        const result = await ws.saveChanges(changes, { summary: t("guided.done.me", { name }), onUndo: restore(step, before) });
        const id = result?.applied ? result.refs["new:1"] : undefined;
        if (id == null) return onClose(); // waiting for the admin: nothing to build on yet
        if (mode === "me") {
          // An owner's claim applies at once; a refused or waiting claim is not an error here.
          await api.claimPerson(ws.treeId, id).catch(() => null);
          await ws.refresh();
        }
        // The first person stays selected while the card is open: the tree keeps them still and shows each new family
        // beside them (the card stands where the panel would).
        ws.select(id);
        setIds({ first: id });
        go(step, named);
        return;
      }
      if (!family) return;
      const { changes, summary } = changesFor(step, family);
      const result = await ws.saveChanges(changes, { summary, onUndo: restore(step, before) });
      const refs = result?.applied ? Object.values(result.refs) : [];
      let nextNamed = named;
      if (step === "parents") {
        const fatherOn = filled(f.father);
        const motherOn = filled(f.mother);
        const order = [fatherOn ? "father" : null, motherOn ? "mother" : null].filter(Boolean) as ("father" | "mother")[];
        const made: Ids = { ...ids };
        order.forEach((side, i) => {
          const slot = side === "father" ? f.father : f.mother;
          made[side] = slot.personId ?? refs[i];
        });
        setIds(made);
        nextNamed = { father: fatherOn && made.father != null, mother: motherOn && made.mother != null };
        setNamed(nextNamed);
      }
      if (step === "spouse") setIds({ ...ids, spouse: f.spouse.personId ?? refs[0] });
      go(step, nextNamed);
    } catch (err) {
      if (isPlanLimit(err)) return; // the upgrade sheet opens; the card stays
      setAlert(humanizeError(err, t));
    } finally {
      setBusy(false);
    }
  }

  /** The step after `step` with these parents named; past the last, the done card. */
  function go(step: GuidedStep, n: typeof named) {
    const list = guidedSteps(mode, n.father, n.mother);
    const i = list.indexOf(step);
    setStage(i >= 0 && i + 1 < list.length ? list[i + 1] : "done");
  }

  function skip() {
    if (busy || stage === "done" || stage === "first") return;
    setAlert(null);
    let n = named;
    if (stage === "parents") {
      n = { father: false, mother: false };
      setNamed(n);
    }
    go(stage, n);
  }

  // ---- what the card says ----
  const other = mode !== "me";
  const question = (() => {
    switch (stage) {
      case "first":
        return t(mode === "me" ? "guided.q.me" : mode === "other" ? "guided.q.other" : "guided.q.elder");
      case "parents":
        return other ? t("guided.q.parentsOf", { name: firstName }) : t("guided.q.parents");
      case "fatherParents":
        return other ? t("guided.q.parentsOf", { name: nameOf(ids.father) }) : t("guided.q.fatherParents");
      case "motherParents":
        return other ? t("guided.q.parentsOf", { name: nameOf(ids.mother) }) : t("guided.q.motherParents");
      case "siblings":
        return other ? t("guided.q.siblingsOf", { name: firstName }) : t("guided.q.siblings");
      case "spouse":
        return t("guided.q.spouseOf", { name: firstName });
      case "children":
        return t("guided.q.childrenOf", { name: firstName });
      default:
        return t("guided.doneCount", { n: ws.people.length, g: generationIndex(ws.people.map((p) => p.id), ws.relationships).total });
    }
  })();
  const titleKey = mode === "me" ? "guided.title" : mode === "other" ? "guided.titleOther" : "guided.titleElder";
  const bodyKey = mode === "me" ? "guided.body" : mode === "other" ? "guided.bodyOther" : "guided.bodyElder";
  const titleId = `${uid}-title`;
  const qId = `${uid}-q`;

  function slotField(label: string, slot: PersonSlot, onSlot: (s: PersonSlot) => void, chip: string, key: string, autoFocus = false) {
    return (
      <div className="rc-side">
        <NameOrPerson id={`${uid}-${key}`} label={label} slot={slot} onChange={onSlot} index={index} anchorId={anchorId ?? 0} exclude={NO_EXCLUDE} autoFocus={autoFocus && !ws.isPhone} />
        {slot.personId == null && (
          <div className="rc-toggles">
            <Chip selected={slot.deceased} onClick={() => onSlot({ ...slot, deceased: !slot.deceased })}>{chip}</Chip>
          </div>
        )}
      </div>
    );
  }
  const onValidity = (key: string, ok: boolean) => setBadDates((v) => (ok ? v.filter((x) => x !== key) : v.includes(key) ? v : [...v, key]));

  function fields() {
    switch (stage) {
      case "first":
        return (
          <>
            <Field label={t("edit.name")} id={`${uid}-name`}>
              <Input id={`${uid}-name`} data-autofocus="" value={f.name} autoComplete="off" onChange={(e) => set({ name: e.target.value })}
                onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), void next())} />
            </Field>
            <GenderChoice value={f.gender} onChange={(gender) => set({ gender })} />
            {mode === "elder" && (
              <div className="rc-group">
                <div className="rc-toggles">
                  <Chip selected={f.elderDeceased} onClick={() => set({ elderDeceased: !f.elderDeceased })}>{t("composer.deceased")}</Chip>
                </div>
                <p className="rc-muted">{t("guided.assumedDeceased")}</p>
              </div>
            )}
          </>
        );
      case "parents":
        return (
          <>
            {slotField(t("composer.father"), f.father, (father) => set({ father }), t("composer.deceased.father"), "father", true)}
            {slotField(t("composer.mother"), f.mother, (mother) => set({ mother }), t("composer.deceased.mother"), "mother")}
            <Switch checked={f.married} onChange={(married) => set({ married })} label={t("composer.married")} />
          </>
        );
      case "fatherParents":
      case "motherParents": {
        const key = stage;
        const [gf, gm] = f[key];
        return (
          <>
            {slotField(t("guided.grandfather"), gf, (s) => set({ [key]: [s, gm] } as Partial<Fields>), t("composer.deceased"), `${key}-gf`, true)}
            {slotField(t("guided.grandmother"), gm, (s) => set({ [key]: [gf, s] } as Partial<Fields>), t("composer.deceased"), `${key}-gm`)}
            <p className="rc-muted">{t("guided.assumedDeceased")}</p>
          </>
        );
      }
      case "siblings":
      case "children": {
        const kind = stage === "siblings" ? "sibling" : "child";
        const rows = stage === "siblings" ? f.siblings : f.children;
        const first = family ? orderPlan(stateFor(stage, family), family).plan.first : 1;
        return (
          <>
            <NamesField
              kind={kind}
              rows={rows}
              onRows={(r) => set(stage === "siblings" ? { siblings: r } : { children: r })}
              index={index}
              anchorId={anchorId ?? 0}
              anchorName={firstName}
              exclude={NO_EXCLUDE}
              first={first}
              hintYear={new Date().getFullYear() - 30}
              onChangeParents={() => {}}
              onValidity={onValidity}
              autoFocus={!ws.isPhone}
            />
            {stage === "siblings" && (
              <Field label={other ? t("guided.nthOf", { name: firstName }) : t("guided.nth")} id={`${uid}-nth`}>
                <Input id={`${uid}-nth`} className="input gs-nth" inputMode="numeric" value={f.nth} invalid={nthBad}
                  onChange={(e) => set({ nth: e.target.value.replace(/\D/g, "").slice(0, 2) })} />
              </Field>
            )}
          </>
        );
      }
      case "spouse":
        return slotField(t("composer.spouseName"), f.spouse, (spouse) => set({ spouse }), t("composer.deceased"), "spouse", true);
      default:
        return null;
    }
  }

  const done = stage === "done";
  const actions = done ? (
    <div className="gs-actions">
      <Button href={`/trees/${ws.treeId}/anggota?tab=undangan`}>{t("guided.invite")}</Button>
      <Button variant="filled" onClick={() => {
        onClose();
        if (ids.first != null) ws.select(ids.first);
      }}>{t("guided.openTree")}</Button>
    </div>
  ) : (
    <div className="gs-actions">
      {stage === "first" && mode === "me" ? (
        <Button variant="text" onClick={() => setMode("other")}>{t("guided.startOther")}</Button>
      ) : stage !== "first" ? (
        <Button onClick={skip}>{t("guided.skip")}</Button>
      ) : null}
      <Button variant="filled" disabled={!typed || nthBad || badDates.length > 0} loading={busy} onClick={() => void next()}>
        {last ? t("guided.finish") : ws.proposing ? t("composer.submit.propose") : t("guided.next")}
      </Button>
    </div>
  );

  const content = (
    <>
      {stage === "first" && (
        <div className="gs-intro">
          <h2 className="h2" id={titleId}>{t(titleKey)}</h2>
          <p>{t(bodyKey)}</p>
        </div>
      )}
      <div key={`${stage}-${mode}`} className="gs-step anim-fade-in">
        {!done && <p className="gs-count">{t("guided.step", { n: at + 1, of: steps.length })}</p>}
        <h3 className="h3" id={qId}>{question}</h3>
        {done && <p>{t("guided.doneBody")}</p>}
        <fieldset className="dlg-fields" disabled={busy}>{fields()}</fieldset>
        <ViewAlert text={alert} />
        {actions}
      </div>
    </>
  );

  if (ws.isPhone)
    return (
      <BottomSheet detent={detent} onDetentChange={(d) => (d === "peek" ? void askClose.current() : setDetent(d))} label={question} testId="guided-sheet">
        <section ref={cardRef} className="gs-card is-sheet" role="region" aria-labelledby={stage === "first" ? titleId : qId}>
          {content}
        </section>
      </BottomSheet>
    );
  return (
    <>
      {stage === "first" && <Fragment cardRef={cardRef} />}
      <section ref={cardRef} className={`gs-card ${stage === "first" ? "is-centre" : "is-side"}`} role="region" aria-labelledby={stage === "first" ? titleId : qId}>
        {content}
      </section>
    </>
  );
}

/** The Garis Keluarga fragment at the canvas's top right, only where it stays 24 px clear of the card. */
function Fragment({ cardRef }: { cardRef: React.RefObject<HTMLElement | null> }) {
  const ref = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState(false);
  useLayoutEffect(() => {
    const canvas = ref.current?.parentElement;
    if (!canvas) return;
    const check = () => {
      const card = cardRef.current?.getBoundingClientRect();
      const box = canvas.getBoundingClientRect();
      if (!card) return setRoom(false);
      // 360 x 240 at 24 px from the top right corner.
      const frag = { left: box.right - 24 - 360, right: box.right - 24, top: box.top + 24, bottom: box.top + 24 + 240 };
      const apart = frag.left - card.right >= 24 || card.left - frag.right >= 24 || card.top - frag.bottom >= 24 || frag.top - card.bottom >= 24;
      setRoom(apart);
    };
    check();
    const ro = new ResizeObserver(check);
    ro.observe(canvas);
    if (cardRef.current) ro.observe(cardRef.current);
    return () => ro.disconnect();
  }, [cardRef]);
  return (
    <div ref={ref} className="gs-fragment" aria-hidden hidden={!room}>
      <GarisKeluarga on="light" size="cover-desktop" />
    </div>
  );
}
