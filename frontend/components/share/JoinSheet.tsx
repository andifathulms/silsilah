"use client";

import { useEffect, useRef, useState } from "react";
import { CircleAlert, Hourglass, Info, MessageCircle } from "lucide-react";
import { useFeedback } from "@/components/ui/Feedback";
import Field, { Input, Textarea } from "@/components/ui/Field";
import GenderChoice, { type GenderValue } from "@/components/ui/GenderChoice";
import PersonPicker, { usePersonIndex } from "@/components/ui/PersonPicker";
import RadioCardGroup from "@/components/ui/RadioCard";
import { api } from "@/lib/api";
import { humanizeError } from "@/lib/errors";
import { familyTitle } from "@/lib/family-title";
import { dayLong } from "@/lib/format";
import { I18nExtend, useI18n, type DictSet } from "@/lib/i18n";
import { peopleEn, peopleId } from "@/lib/i18n-people";
import { fullName } from "@/lib/people";
import type { NewPersonInput, ShareJoinResult } from "@/lib/types";
import ShareModal from "./ShareModal";
import { useShare } from "./ShareState";

const PEOPLE: DictSet = { en: peopleEn, id: peopleId };
const DRAFT_KEY = "silsilah_pending_share_join";
const MAX_MESSAGE = 300;
const MAX_NAME = 200;
/** A request older than this was already there: the answer is "you asked on …". */
const FRESH_MS = 60_000;

type Who = "inTree" | "notInTree" | "justLook";
interface Draft {
  token: string;
  tree_name: string;
  person: number | null;
  new_person: NewPersonInput | null;
  message: string;
}

function readDraft(token: string): Draft | null {
  try {
    const v = JSON.parse(window.localStorage.getItem(DRAFT_KEY) ?? "null") as Draft | null;
    return v && v.token === token ? v : null;
  } catch {
    return null;
  }
}
function dropDraft() {
  try {
    window.localStorage.removeItem(DRAFT_KEY);
  } catch {
    /* storage blocked */
  }
  const u = new URL(window.location.href);
  if (u.searchParams.has("gabung")) {
    u.searchParams.delete("gabung");
    window.history.replaceState(window.history.state, "", u.pathname + u.search + u.hash);
  }
}

/** "Minta bergabung" (05 Task 20; spec-share §1.9 A): who the visitor is, a message, then one tap. A guest signs in
 *  first and comes back to the same sheet; it never sends by itself. */
export default function JoinSheet() {
  return (
    <I18nExtend dicts={PEOPLE}>
      <Join />
    </I18nExtend>
  );
}

function Join() {
  const { t, locale } = useI18n();
  const { confirm, toast } = useFeedback();
  const s = useShare();
  const payload = s.payload;
  const title = familyTitle(s.summary.tree_name, locale);
  const draft = useRef<Draft | null>(null);
  if (draft.current == null && typeof window !== "undefined") draft.current = readDraft(s.token);
  const d = draft.current;

  const [who, setWho] = useState<Who | null>(
    d ? (d.person != null ? "inTree" : d.new_person ? "notInTree" : "justLook") : s.sheetArg.notInTree ? "notInTree" : s.me != null ? "inTree" : null
  );
  const [person, setPerson] = useState<number | null>(d ? d.person : s.me);
  const [changing, setChanging] = useState(false);
  const [name, setName] = useState(d?.new_person?.name ?? s.sheetArg.name ?? "");
  const [gender, setGender] = useState<GenderValue>((d?.new_person?.gender as GenderValue) ?? "");
  const [parents, setParents] = useState<number[]>(d?.new_person?.parents ?? []);
  const [message, setMessage] = useState(d?.message ?? "");
  const [error, setError] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [pickError, setPickError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ShareJoinResult | null>(null);
  const [userName, setUserName] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const index = usePersonIndex(payload?.people ?? [], payload?.relationships ?? []);

  const guest = s.membership === "guest";
  const known = s.me != null && !changing && !d;
  const chosen = known ? s.me : who === "inTree" ? person : null;

  useEffect(() => {
    if (result) heading.current?.focus();
  }, [result]);

  const close = () => {
    dropDraft();
    s.close();
  };

  const body = (): { person?: number; new_person?: NewPersonInput; message?: string } | null => {
    setNameError(null);
    setPickError(null);
    const msg = message.trim() ? { message: message.trim() } : {};
    if (known) return { person: s.me!, ...msg };
    if (who === "inTree") {
      if (person == null) return setPickError(t("sjoin.pickRequired")), null;
      return { person, ...msg };
    }
    if (who === "notInTree") {
      if (!name.trim()) return setNameError(t("sjoin.nameRequired")), null;
      return { new_person: { name: name.trim(), gender, parents }, ...msg };
    }
    if (who === "justLook") return msg;
    return setPickError(t("sjoin.pickRequired")), null;
  };

  const signIn = () => {
    const b = body();
    if (!b) return;
    const keep: Draft = { token: s.token, tree_name: s.summary.tree_name, person: b.person ?? null, new_person: b.new_person ?? null, message: b.message ?? "" };
    try {
      window.localStorage.setItem(DRAFT_KEY, JSON.stringify(keep));
    } catch {
      /* storage blocked: the visitor fills it in again */
    }
    window.location.assign(`/login?mode=register&next=${encodeURIComponent(`/share/${s.token}?gabung=1`)}`);
  };

  const send = async () => {
    const b = body();
    if (!b) return;
    setBusy(true);
    setError(null);
    try {
      const r = await api.shareJoinRequest(s.token, b);
      dropDraft();
      setResult(r);
      api.me({ redirect: false }).then((u) => setUserName(u.display_name), () => {});
    } catch (e) {
      setError(humanizeError(e, t));
    } finally {
      setBusy(false);
    }
  };

  const withdraw = async (id: number) => {
    const ok = await confirm({ title: t("sjoin.cancel"), body: t("sjoin.cancelBody"), confirmLabel: t("sjoin.cancel"), cancelLabel: t("sjoin.keep"), danger: true });
    if (!ok) return;
    try {
      await api.withdrawJoinRequest(id);
      toast({ message: t("sjoin.cancelled") });
      close();
    } catch (e) {
      setError(humanizeError(e, t));
    }
  };

  if (result) {
    const appHref = `/trees/${s.summary.tree_id}${s.selectedId != null ? `?p=${s.selectedId}` : ""}`;
    if (result.status === "member")
      return (
        <ShareModal title={title} onClose={close} testId="join-sheet" footer={<a className="btn btn-filled" href={appHref}>{t("ask.open")}</a>}>
          <div className="sj-result">
            <h2 ref={heading} tabIndex={-1}>{t("sjoin.member")}</h2>
          </div>
        </ShareModal>
      );
    const old = Date.now() - new Date(result.created_at).getTime() > FRESH_MS;
    const site = typeof window === "undefined" ? "" : window.location.origin;
    const wa = `https://wa.me/?text=${encodeURIComponent(t("sjoin.remindText", { name: userName, familyTitle: title, url: `${site}/trees` }))}`;
    return (
      <ShareModal title={title} onClose={close} testId="join-sheet">
        <div className="sj-result">
          <span className="state-dot is-pending"><Hourglass size={24} aria-hidden /></span>
          <h2 ref={heading} tabIndex={-1}>{t("sjoin.sent")}</h2>
          <p>{old ? t("sjoin.already", { date: dayLong(result.created_at.slice(0, 10), locale) }) : t("sjoin.sentBody", { tree: s.summary.tree_name })}</p>
          {error && <div className="outcome" role="alert"><Info size={20} aria-hidden /><div><p>{error}</p></div></div>}
          <a className="btn btn-block" href={wa} target="_blank" rel="noopener noreferrer">
            <MessageCircle className="icon" aria-hidden />
            {t("sjoin.remind")}
          </a>
          {old && (
            <button type="button" className="btn btn-text" onClick={() => void withdraw(result.request)}>{t("sjoin.cancel")}</button>
          )}
          <button type="button" className="btn btn-text" onClick={close}>{t("common.close")}</button>
        </div>
      </ShareModal>
    );
  }

  const meName = s.me != null && s.graph.byId.get(s.me) ? fullName(s.graph.byId.get(s.me)!) : "";
  const action = guest ? (
    <button type="button" className="btn btn-filled" onClick={signIn}>{t("sjoin.signInFirst")}</button>
  ) : (
    <button type="button" className="btn btn-filled" onClick={() => void send()} disabled={busy} aria-busy={busy || undefined}>
      {t("sjoin.send")}
    </button>
  );
  const footer = action;

  return (
    <ShareModal title={t("sjoin.sheetTitle", { familyTitle: title })} onClose={close} testId="join-sheet" footer={footer} isDirty={() => !!message.trim() || !!name.trim()}>
      <div className="sj">
        {known ? (
          <p className="sj-you">
            {t("kin.asYou", { name: meName })}{" "}
            <button type="button" className="btn btn-text" onClick={() => setChanging(true)}>{t("kin.change")}</button>
          </p>
        ) : (
          <>
            <RadioCardGroup<Who>
              label={t("sjoin.who")}
              name="sjoin-who"
              value={who}
              onChange={(v) => {
                setWho(v);
                setPickError(null);
              }}
              options={[
                { value: "inTree", title: t("sjoin.inTree") },
                { value: "notInTree", title: t("sjoin.notInTree") },
                { value: "justLook", title: t("sjoin.justLook") },
              ]}
            />
            {who === "inTree" && payload && (
              <div className="sj-block">
                <PersonPicker
                  label={t("kin.nameLabel")}
                  placeholder={t("kin.typeName")}
                  people={payload.people}
                  relationships={payload.relationships}
                  index={index}
                  value={person}
                  onChange={(id) => {
                    setPerson(id);
                    setPickError(null);
                  }}
                  minText={t("search.min")}
                />
                {pickError && <p className="sj-error" role="alert"><CircleAlert className="icon" aria-hidden />{pickError}</p>}
              </div>
            )}
            {who == null && pickError && <p className="sj-error" role="alert"><CircleAlert className="icon" aria-hidden />{pickError}</p>}
            {who === "notInTree" && payload && (
              <div className="sj-block">
                <Field label={t("sjoin.fullName")} error={nameError ?? undefined}>
                  <Input value={name} maxLength={MAX_NAME} autoComplete="name" required onChange={(e) => setName(e.target.value)} />
                </Field>
                <GenderChoice label={t("sjoin.gender")} value={gender} onChange={setGender} />
                <PersonPicker
                  label={t("sjoin.childOf")}
                  people={payload.people}
                  relationships={payload.relationships}
                  index={index}
                  value={parents[0] ?? null}
                  onChange={(id) => setParents(id == null ? [] : [id, ...parents.slice(1).filter((x) => x !== id)])}
                  minText={t("search.min")}
                />
                {parents[0] != null && (
                  <PersonPicker
                    label={t("sjoin.otherParent")}
                    people={payload.people}
                    relationships={payload.relationships}
                    index={index}
                    anchorId={parents[0]}
                    exclude={new Map([[parents[0], t("sjoin.chosen")]])}
                    value={parents[1] ?? null}
                    onChange={(id) => setParents(id == null ? [parents[0]] : [parents[0], id])}
                    minText={t("search.min")}
                  />
                )}
                <p className="sj-help">{t("sjoin.newHint")}</p>
              </div>
            )}
          </>
        )}
        <Field label={t("sjoin.message")} help={t("sjoin.counter", { n: message.length })}>
          <Textarea value={message} maxLength={MAX_MESSAGE} placeholder={t("sjoin.messagePh")} onChange={(e) => setMessage(e.target.value)} />
        </Field>
        {guest && <p className="sj-note">{t("sjoin.signInNote")}</p>}
        {error && <div className="outcome" role="alert"><Info size={20} aria-hidden /><div><p>{error}</p></div></div>}
      </div>
    </ShareModal>
  );
}
