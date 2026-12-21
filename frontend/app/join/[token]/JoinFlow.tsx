"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Clock, Info, MessageCircle } from "lucide-react";
import FoundersLine from "@/components/share/FoundersLine";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Field, { Input } from "@/components/ui/Field";
import GenderChoice, { type GenderValue } from "@/components/ui/GenderChoice";
import GenderGlyph from "@/components/ui/GenderGlyph";
import IconButton from "@/components/ui/IconButton";
import Skeleton from "@/components/ui/states/Skeleton";
import { api } from "@/lib/api";
import { clearToken, isAuthenticated } from "@/lib/auth";
import { humanizeError } from "@/lib/errors";
import { familyTitle } from "@/lib/family-title";
import { dayLong } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import { prefersReducedMotion } from "@/lib/motion";
import type { InvitePreview, JoinMatch, JoinResult, JoinSummary } from "@/lib/types";

const PENDING_INVITE = "silsilah_pending_invite";
const RANK: Record<string, number> = { viewer: 1, editor: 2, owner: 3 };

type View =
  | { kind: "step1" }
  | { kind: "step3" }
  | { kind: "pending"; id: number; createdAt: string; personName: string | null }
  | { kind: "done"; result: JoinResult; person: number | null };

/** Who to pick on step 3: a person's id, "new" (add me) or "skip"; null = nothing chosen, which counts as skipping. */
type Choice = number | "new" | "skip" | null;

function keepInvite(code: string, treeName: string) {
  try {
    window.localStorage.setItem(PENDING_INVITE, JSON.stringify({ code, tree_name: treeName }));
  } catch {
    /* storage blocked: the next= parameter still brings them back */
  }
}

function dropInvite() {
  try {
    window.localStorage.removeItem(PENDING_INVITE);
  } catch {
    /* storage blocked */
  }
}

/** Names in the tree that match, for a code holder, from 3 letters, 250 ms after typing; the latest answer wins. */
function useJoinSearch(code: string, query: string, on: boolean) {
  const [state, setState] = useState<{ q: string; matches: JoinMatch[] | null }>({ q: "", matches: null });
  const latest = useRef(0);
  const q = query.trim();
  useEffect(() => {
    if (!on || q.length < 3) return;
    const ticket = ++latest.current;
    const id = setTimeout(() => {
      api.joinPeople(code, q).then(
        (found) => ticket === latest.current && setState({ q, matches: found }),
        () => ticket === latest.current && setState({ q, matches: [] })
      );
    }, 250);
    return () => clearTimeout(id);
  }, [code, q, on]);
  const status: "short" | "searching" | "done" = q.length < 3 ? "short" : state.q === q && state.matches ? "done" : "searching";
  return { status, matches: status === "done" ? state.matches ?? [] : [], q };
}

/**
 * From an invitation to the tree in three calm steps (board Gabung frames 2-7; spec-share §3.2): the invitation, an
 * account, who you are; then waiting for the admin or welcome. The page renders step 1 from the summary until the
 * preview arrives. A used-up or cancelled code renders its problem state, unless the visitor already waits or belongs.
 */
export default function JoinFlow({ code, summary }: { code: string; summary: JoinSummary }) {
  const router = useRouter();
  const { t, locale } = useI18n();
  const uid = useId();
  const [preview, setPreview] = useState<InvitePreview | null>(null);
  const [myName, setMyName] = useState("");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [view, setView] = useState<View>({ kind: "step1" });
  const [moves, setMoves] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const authed = isAuthenticated();
    Promise.all([api.previewJoin(code), authed ? api.me().catch(() => null) : Promise.resolve(null)])
      .then(([p, me]) => {
        setPreview(p);
        setMyName(me?.display_name || me?.first_name || "");
        if (p.already_member && p.my_role && RANK[p.my_role] >= RANK[p.role]) {
          setView({ kind: "done", result: { status: "member", tree: p.tree.id, role: p.my_role }, person: null });
        } else if (p.my_request) {
          setView({ kind: "pending", id: p.my_request.id, createdAt: p.my_request.created_at, personName: p.my_request.person_name });
        } else if (!p.problem) setView({ kind: authed ? "step3" : "step1" });
      })
      .catch((err) => setLoadError(humanizeError(err, t)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  function go(next: View) {
    setView(next);
    setMoves((n) => n + 1);
  }

  // A new step takes the focus to its heading (the success state focuses its button itself).
  useEffect(() => {
    if (moves > 0 && view.kind !== "done") heading.current?.focus();
  }, [moves, view.kind]);

  const treeName = preview?.tree.name ?? summary.tree_name;
  const stepClass = `flow${moves > 0 ? " is-step" : ""}`;

  if (view.kind === "pending" && preview) {
    return (
      <main className={`${stepClass} is-state`} key={`pending-${moves}`}>
        <Pending
          preview={preview}
          view={view}
          headingRef={heading}
          onWithdrawn={() => {
            setPreview({ ...preview, my_request: null });
            go({ kind: "step3" });
          }}
        />
      </main>
    );
  }
  if (view.kind === "done" && preview) {
    return (
      <main className={`${stepClass} is-state`} key={`done-${moves}`}>
        <Welcome treeName={treeName} result={view.result} person={view.person} onOpen={(href) => router.push(href)} />
      </main>
    );
  }
  // A used-up or cancelled code still shows its holder's waiting request or membership (above); otherwise the reason.
  if (!summary.usable) {
    return <InviteProblem treeName={treeName} problem={summary.problem === "revoked" ? "revoked" : "used_up"} />;
  }
  if (view.kind === "step3" && preview) {
    return (
      <main className={stepClass} key={`step3-${moves}`}>
        <Steps n={3} />
        <Who
          code={code}
          preview={preview}
          myName={myName}
          headingRef={heading}
          uid={uid}
          onSwitch={async () => {
            try {
              await api.logout();
            } catch {
              /* the token goes either way */
            }
            clearToken();
            keepInvite(code, treeName);
            window.location.assign(`/login?next=${encodeURIComponent(`/join/${code}`)}`);
          }}
          onResult={(result, person, personName) =>
            result.status === "pending"
              ? go({ kind: "pending", id: result.request ?? 0, createdAt: new Date().toISOString(), personName })
              : go({ kind: "done", result, person })
          }
        />
      </main>
    );
  }

  // Step 1: the invitation, from the summary until the preview arrives.
  const facts = summary.since != null
    ? t("joinflow.facts", { people: summary.people, gens: summary.generations, since: summary.since })
    : t("joinflow.factsNoSince", { people: summary.people, gens: summary.generations });
  const p = preview;
  return (
    <main className={stepClass} key={`step1-${moves}`}>
      <Steps n={1} />
      <div className="flow-head join-head">
        <p className="label">{t("joinflow.invited")}</p>
        <h1 className="h1" ref={heading} tabIndex={-1}>{treeName}</h1>
      </div>
      <Card className="join-family">
        <p className="join-facts num">{facts}</p>
        {(!p || p.family.founders.length > 0) && (
          <>
            <hr />
            <p className="label">{t("joinflow.from")}</p>
            {p ? (
              <FoundersLine founders={p.family.founders} more={p.family.more_founders} years={false} locale={locale} />
            ) : (
              <Skeleton width="70%" height={24} />
            )}
          </>
        )}
      </Card>
      {loadError ? (
        <>
          <div className="outcome" role="status">
            <Info size={20} aria-hidden />
            <div><p>{loadError}</p></div>
          </div>
          <Button variant="filled" size={56} fullWidth href="/join">{t("joinflow.another")}</Button>
        </>
      ) : p ? (
        <>
          <div className="join-words">
            <p>
              {p.inviter_name
                ? t("joinflow.by", { name: p.inviter_name, role: t(`role.${p.effective_role}`) })
                : t("joinflow.byNobody", { role: t(`role.${p.effective_role}`) })}
            </p>
            <RoleWords preview={p} />
          </div>
          <div className="join-words">
            <p className="join-then">{t("joinflow.then")}</p>
            <ol>
              <li>{t("joinflow.then1")}</li>
              <li>{t("joinflow.then2")}</li>
              <li>{t(p.needs_approval ? "joinflow.then3" : "joinflow.then3now")}</li>
            </ol>
          </div>
          <Button
            variant="filled"
            size={56}
            fullWidth
            onClick={() => {
              keepInvite(code, treeName);
              router.push(`/login?mode=register&next=${encodeURIComponent(`/join/${code}`)}`);
            }}
          >
            {t("joinflow.signIn")}
          </Button>
        </>
      ) : (
        <div className="join-words" aria-busy="true">
          <Skeleton height={24} />
          <Skeleton width="80%" height={24} />
          <Skeleton height={56} radius="md" />
        </div>
      )}
    </main>
  );
}

/** "Langkah 1 dari 3 · Undangan" with three dots: done filled, now a ring, next an outline; never colour alone. */
function Steps({ n }: { n: 1 | 3 }) {
  const { t } = useI18n();
  const dot = (i: number) => (i < n ? "done" : i === n ? "now" : undefined);
  return (
    <p className="steps">
      <span aria-hidden>
        <i className={dot(1)} />
        <i className={dot(2)} />
        <i className={dot(3)} />
      </span>
      {t("joinflow.step", { n, name: t(`joinflow.step${n}`) })}
    </p>
  );
}

/** The role in plain words, from the role the invitation gives today (spec-share §3.2 table). */
function RoleWords({ preview: p }: { preview: InvitePreview }) {
  const { t } = useI18n();
  const noSlot = p.role === "editor" && p.effective_role === "viewer";
  const head = noSlot ? t("joinflow.noSlot") : t(`role.${p.effective_role}`);
  const checked = p.effective_role === "editor" && p.approval_mode === "contributors";
  return (
    <p className="join-can">
      <strong>{head}:</strong> {t(`joinflow.can.${p.effective_role}`)}
      {checked && <> {t("joinflow.can.checked")}</>}
    </p>
  );
}

/** Step 3: who you are in the tree, or nobody yet. */
function Who({ code, preview: p, myName, headingRef, uid, onSwitch, onResult }: {
  code: string;
  preview: InvitePreview;
  myName: string;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  uid: string;
  onSwitch: () => void;
  onResult: (result: JoinResult, person: number | null, personName: string | null) => void;
}) {
  const { t } = useI18n();
  const [notForMe, setNotForMe] = useState(false);
  const [choice, setChoice] = useState<Choice>(null);
  const [query, setQuery] = useState("");
  const [fullName, setFullName] = useState("");
  const [nameError, setNameError] = useState<string | undefined>();
  const [gender, setGender] = useState<GenderValue>("");
  const [parentQuery, setParentQuery] = useState("");
  const [parents, setParents] = useState<JoinMatch[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const forPerson = p.for_person && !notForMe ? p.for_person : null;
  const adding = choice === "new";
  const search = useJoinSearch(code, query, !forPerson && !adding);
  const parentSearch = useJoinSearch(code, parentQuery, adding && parents.length < 2);

  async function accept(person: number | null, personName: string | null) {
    const newPerson = !person && adding ? { name: fullName.trim(), gender, parents: parents.map((x) => x.id) } : null;
    if (newPerson && !newPerson.name) {
      setNameError(t("error.auth.required", { field: t("joinflow.fullName") }));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await api.joinWithCode(code, person, newPerson);
      dropInvite();
      onResult(res, person, personName ?? newPerson?.name ?? null);
    } catch (err) {
      dropInvite();
      setBusy(false);
      setError(humanizeError(err, t));
    }
  }

  const ask = p.needs_approval || !!p.my_role || adding;
  const outcome = error && (
    <div className="outcome" role="alert">
      <Info size={20} aria-hidden />
      <div><p>{error}</p></div>
    </div>
  );

  const signedAs = (
    <div className="join-as">
      <p>
        {t("joinflow.asUser", { name: "\u0000" }).split("\u0000").map((part, i) => (
          <span key={i}>{i > 0 && <strong>{myName}</strong>}{part}</span>
        ))}
      </p>
      <Button variant="text" onClick={onSwitch}>{t("joinflow.switch")}</Button>
    </div>
  );

  if (forPerson) {
    return (
      <>
        {signedAs}
        <div className="flow-head join-head">
          <h1 className="label join-tree">{p.tree.name}</h1>
          <h2 className="h2" ref={headingRef} tabIndex={-1}>{t("joinflow.forYou", { name: forPerson.name })}</h2>
        </div>
        <Card className="join-person">
          <GenderGlyph gender={forPerson.gender} />
          <span className="join-person-words">
            <strong>{forPerson.name}</strong>
            {forPerson.hint && <span>{forPerson.hint}</span>}
          </span>
        </Card>
        <RoleWords preview={p} />
        {outcome}
        <Button variant="filled" size={56} fullWidth loading={busy} onClick={() => void accept(forPerson.id, forPerson.name)}>
          {t("joinflow.yes")}
        </Button>
        <div>
          <Button variant="text" onClick={() => setNotForMe(true)}>{t("joinflow.no")}</Button>
        </div>
      </>
    );
  }

  const radio = (value: Choice, label: React.ReactNode, opts: { glyph?: string; sub?: string; taken?: boolean; id: string }) => (
    <label key={opts.id} className="pick" aria-disabled={opts.taken || undefined}>
      <span className="choice-control">
        <input
          type="radio"
          name={`${uid}-who`}
          checked={choice === value}
          disabled={opts.taken}
          aria-describedby={opts.sub ? `${uid}-${opts.id}` : undefined}
          onChange={() => {
            setChoice(value);
            setError(null);
            if (value === "new" && !fullName) setFullName(myName);
          }}
        />
        <span className="choice-dot" aria-hidden />
      </span>
      {opts.glyph != null && <GenderGlyph gender={opts.glyph} />}
      <span className="pick-words">
        <span className="pick-name">{label}</span>
        {opts.sub && <span className="pick-sub" id={`${uid}-${opts.id}`}>{opts.sub}</span>}
      </span>
    </label>
  );

  const live =
    search.status === "short" ? t("joinflow.min")
      : search.status === "searching" ? t("joinflow.searching")
        : search.matches.length === 0 ? t("joinflow.none", { q: search.q })
          : null;

  return (
    <>
      {signedAs}
      <div className="flow-head join-head">
        <h1 className="label join-tree">{p.tree.name}</h1>
        <h2 className="h2" ref={headingRef} tabIndex={-1}>{t("joinflow.who")}</h2>
        <p>{t("joinflow.whoText")}</p>
      </div>
      {adding ? (
        <div className="join-addme">
          <Field label={t("joinflow.fullName")} error={nameError} id={`${uid}-full`}>
            <Input value={fullName} onChange={(e) => { setFullName(e.target.value); setNameError(undefined); }} autoComplete="name" />
          </Field>
          <GenderChoice value={gender} onChange={setGender} label={t("joinflow.gender")} />
          <div className="join-parents">
            <Field label={t("joinflow.parents")} id={`${uid}-parents`}>
              <Input
                type="search"
                value={parentQuery}
                onChange={(e) => setParentQuery(e.target.value)}
                placeholder={t("joinflow.parentsPh")}
                autoComplete="off"
                disabled={parents.length >= 2}
              />
            </Field>
            {parents.length > 0 && (
              <ul className="join-chips">
                {parents.map((x) => (
                  <li key={x.id} className="join-chip">
                    <GenderGlyph gender={x.gender} size={16} />
                    {x.name}
                    <IconButton kind="close" size={40} label={t("picker.clear", { name: x.name })} onClick={() => setParents(parents.filter((y) => y.id !== x.id))} />
                  </li>
                ))}
              </ul>
            )}
            {parentSearch.status === "done" && parentSearch.matches.length > 0 && parents.length < 2 && (
              <ul className="join-found">
                {parentSearch.matches.filter((m) => !parents.some((x) => x.id === m.id)).map((m) => (
                  <li key={m.id}>
                    <button
                      type="button"
                      className="pick"
                      onClick={() => {
                        setParents([...parents, m]);
                        setParentQuery("");
                      }}
                    >
                      <GenderGlyph gender={m.gender} />
                      <span className="pick-words">
                        <span className="pick-name">{m.name}</span>
                        {(m.hint || m.years) && <span className="pick-sub">{m.hint || m.years}</span>}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <p className="help">
              {parents.length
                ? t("joinflow.childOf", { parents: parents.map((x) => x.name).join(" & ") })
                : t("joinflow.added")}
            </p>
          </div>
          <div>
            <Button variant="text" onClick={() => setChoice(null)}>{t("joinflow.backToPick")}</Button>
          </div>
        </div>
      ) : (
        <>
          <Field label={t("joinflow.name")} id={`${uid}-name`}>
            <Input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                if (typeof choice === "number") setChoice(null);
              }}
              placeholder={t("joinflow.namePh")}
              autoComplete="off"
              aria-describedby={`${uid}-live`}
            />
          </Field>
          <p className="join-live" id={`${uid}-live`} aria-live="polite">
            {live ?? <span className="sr-only">{t("joinflow.found", { n: search.matches.length })}</span>}
          </p>
          <div className="join-picks" role="radiogroup" aria-label={t("joinflow.who")}>
            {search.matches.map((m) =>
              radio(m.id, m.name, {
                id: `p${m.id}`,
                glyph: m.gender,
                sub: m.claimed ? t("joinflow.taken") : m.hint || m.years || undefined,
                taken: m.claimed,
              })
            )}
            <hr />
            {radio("new", t("joinflow.notIn"), { id: "new" })}
            {radio("skip", t("joinflow.skip"), { id: "skip" })}
          </div>
        </>
      )}
      {outcome}
      <Button
        variant="filled"
        size={56}
        fullWidth
        loading={busy}
        onClick={() => {
          const person = typeof choice === "number" ? choice : null;
          const match = person != null ? search.matches.find((m) => m.id === person) : null;
          void accept(person, match?.name ?? null);
        }}
      >
        {t(ask ? "joinflow.ask" : "joinflow.now")}
      </Button>
    </>
  );
}

/** Waiting for the admin (frame 6). */
function Pending({ preview: p, view, headingRef, onWithdrawn }: {
  preview: InvitePreview;
  view: Extract<View, { kind: "pending" }>;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  onWithdrawn: () => void;
}) {
  const { t, locale } = useI18n();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const date = dayLong(view.createdAt, locale);
  const site = typeof window === "undefined" ? "" : window.location.origin;
  const wa = `https://wa.me/?text=${encodeURIComponent(t("joinflow.remindText", { title: familyTitle(p.tree.name, locale), url: `${site}/trees` }))}`;

  async function withdraw() {
    setBusy(true);
    setError(null);
    try {
      await api.withdrawJoinRequest(view.id);
      onWithdrawn();
    } catch (err) {
      setBusy(false);
      setError(humanizeError(err, t));
    }
  }

  return (
    <>
      <span className="state-dot is-pending"><Clock size={24} aria-hidden /></span>
      <div className="flow-head">
        <h1 className="h1" ref={headingRef} tabIndex={-1}>{t("joinflow.sent")}</h1>
        <p>{t("joinflow.sentText", { tree: p.tree.name })}</p>
        <p className="join-meta">
          {view.personName ? t("joinflow.sentAs", { date, name: view.personName }) : t("joinflow.sentOn", { date })}
        </p>
      </div>
      <a className="btn btn-block" href={wa} target="_blank" rel="noopener noreferrer">
        <MessageCircle className="icon" aria-hidden />
        {t("joinflow.remind")}
      </a>
      {error && (
        <div className="outcome" role="alert">
          <Info size={20} aria-hidden />
          <div><p>{error}</p></div>
        </div>
      )}
      <div className="join-links">
        <Button variant="text" href="/trees">{t("joinflow.toTrees")}</Button>
        {asking ? (
          <p className="join-confirm" role="group" aria-label={t("joinflow.cancelAsk")}>
            <span>{t("joinflow.cancelAsk")}</span>
            <Button variant="text" loading={busy} onClick={() => void withdraw()}>{t("joinflow.cancelYes")}</Button>
            <Button variant="text" onClick={() => setAsking(false)} data-autofocus>{t("joinflow.cancelNo")}</Button>
          </p>
        ) : (
          <Button variant="text" onClick={() => setAsking(true)}>{t("joinflow.cancel")}</Button>
        )}
      </div>
    </>
  );
}

/** Welcome (frame 7). Opens the tree by itself after 1.2 s, unless something needs reading, motion is reduced, or the
 *  visitor has already pressed a key or touched the page. */
function Welcome({ treeName, result, person, onOpen }: {
  treeName: string;
  result: JoinResult;
  person: number | null;
  onOpen: (href: string) => void;
}) {
  const { t } = useI18n();
  const button = useRef<HTMLDivElement>(null);
  const open = useRef(onOpen);
  useEffect(() => {
    open.current = onOpen;
  });
  const href = `/trees/${result.tree}${person ? `?p=${person}` : ""}`;
  const extra = [
    result.claim_pending ? t("joinflow.claimWaits") : null,
    result.downgraded ? t("joinflow.downgraded") : null,
    result.warning === "already_claimed" ? t("joinflow.claimTaken") : null,
  ].filter((x): x is string => !!x);
  const quiet = extra.length > 0;

  useEffect(() => {
    button.current?.querySelector<HTMLElement>("a, button")?.focus();
    if (quiet || prefersReducedMotion()) return;
    let stopped = false;
    const stop = () => { stopped = true; };
    window.addEventListener("keydown", stop, { once: true });
    window.addEventListener("pointerdown", stop, { once: true });
    const id = setTimeout(() => { if (!stopped) open.current(href); }, 1200);
    return () => {
      clearTimeout(id);
      window.removeEventListener("keydown", stop);
      window.removeEventListener("pointerdown", stop);
    };
  }, [href, quiet]);

  return (
    <>
      <span className="state-dot is-success"><Check size={24} aria-hidden /></span>
      <div className="flow-head">
        <h1 className="h1">{t("joinflow.welcome", { tree: treeName })}</h1>
        <p>{t("joinflow.joinedAs", { role: t(`role.${result.role ?? "viewer"}`) })}</p>
        {extra.map((line) => <p key={line}>{line}</p>)}
      </div>
      <div ref={button}>
        <Button variant="filled" size={56} fullWidth href={href}>{t("joinflow.open")}</Button>
      </div>
    </>
  );
}

/** A known code that no longer works (frame 9): the family's name, the reason, and the way to another code. */
export function InviteProblem({ treeName, problem }: { treeName: string; problem: "used_up" | "revoked" }) {
  const { t } = useI18n();
  return (
    <main className="flow">
      <div className="flow-head">
        <h1 className="h1">{treeName}</h1>
      </div>
      <div className="outcome" role="status">
        <Info size={20} aria-hidden />
        <div><p>{t(problem === "revoked" ? "error.code_revoked" : "error.code_used_up")}</p></div>
      </div>
      <Button variant="filled" size={56} fullWidth href="/join">{t("joinflow.another")}</Button>
    </main>
  );
}
