"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Check, Hourglass } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { isAuthenticated } from "@/lib/auth";
import type { InvitePreview, JoinMatch, JoinResult } from "@/lib/types";
import { useI18n } from "@/lib/i18n";
import Logo from "@/components/Logo";

/**
 * Joining with an invite code (or a link that carries one):
 * preview → sign in if needed (the code is kept) → "Yang mana Anda?" →
 * join now, or wait for the admin.
 */
export default function JoinPage() {
  const params = useParams();
  const router = useRouter();
  const { t } = useI18n();
  const uid = useId();
  const token = String(params.token);

  const [preview, setPreview] = useState<InvitePreview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");
  const [matches, setMatches] = useState<JoinMatch[]>([]);
  const [person, setPerson] = useState<number | null>(null);
  // "Saya belum ada di pohon": add me, as a child of up to two people.
  const [addMe, setAddMe] = useState(false);
  const [myName, setMyName] = useState("");
  const [myGender, setMyGender] = useState("");
  const [parentQuery, setParentQuery] = useState("");
  const [parentMatches, setParentMatches] = useState<JoinMatch[]>([]);
  const [parents, setParents] = useState<JoinMatch[]>([]);
  const [result, setResult] = useState<JoinResult | null>(null);
  const authed = typeof window !== "undefined" && isAuthenticated();

  useEffect(() => {
    api
      .previewJoin(token)
      .then((p) => {
        setPreview(p);
        if (p.for_person) setPerson(p.for_person.id);
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : t("join.invalid")));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  // "Yang mana Anda?": search names in the tree once signed in.
  useEffect(() => {
    if (!authed || !preview || preview.for_person || query.trim().length < 3) {
      setMatches([]);
      return;
    }
    const h = setTimeout(() => {
      api.joinPeople(token, query.trim()).then(setMatches).catch(() => setMatches([]));
    }, 250);
    return () => clearTimeout(h);
  }, [query, token, authed, preview]);

  useEffect(() => {
    if (!addMe || parentQuery.trim().length < 3) {
      setParentMatches([]);
      return;
    }
    const h = setTimeout(() => {
      api.joinPeople(token, parentQuery.trim()).then(setParentMatches).catch(() => setParentMatches([]));
    }, 250);
    return () => clearTimeout(h);
  }, [parentQuery, token, addMe]);

  function toggleParent(m: JoinMatch) {
    setParents((list) =>
      list.some((p) => p.id === m.id) ? list.filter((p) => p.id !== m.id) : list.length >= 2 ? list : [...list, m]
    );
  }

  function signIn() {
    window.localStorage.setItem("silsilah_pending_invite", token);
    router.push("/login?mode=register");
  }

  async function join() {
    setBusy(true);
    setError(null);
    try {
      const res = await api.joinWithCode(
        token,
        addMe ? null : person,
        addMe && myName.trim() ? { name: myName.trim(), gender: myGender, parents: parents.map((p) => p.id) } : null
      );
      if (res.status === "pending") {
        setResult(res);
        setBusy(false);
      } else {
        router.push(`/trees/${res.tree}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t("join.error"));
      setBusy(false);
    }
  }

  const roleLabel = preview ? t(preview.role === "editor" ? "codes.roleEditor" : "codes.roleViewer") : "";

  let body: React.ReactNode;
  if (error && !preview) {
    body = (
      <>
        <h2>{t("join.unavailable")}</h2>
        <p className="muted">{error}</p>
        <Link href="/join" className="btn">{t("joincode.tryAnother")}</Link>
      </>
    );
  } else if (!preview) {
    body = <p className="muted">{t("join.loading")}</p>;
  } else if (result) {
    body = (
      <>
        <div className="join-state"><Hourglass size={22} /></div>
        <h2 className="join-title">{t("joincode.sentTitle")}</h2>
        <p className="muted">{t("joincode.sentText", { tree: preview.tree.name })}</p>
        {result.warning === "already_claimed" && <p className="hint">{t("joincode.claimedNote")}</p>}
        <a
          className="btn full"
          href={`https://wa.me/?text=${encodeURIComponent(t("joincode.remind", { tree: preview.tree.name }))}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          {t("joincode.remindBtn")}
        </a>
        <Link href="/trees" className="btn primary full">{t("join.goHome")}</Link>
      </>
    );
  } else if (preview.problem) {
    body = (
      <>
        <h2 className="join-title">{preview.tree.name}</h2>
        <p className="muted">{t(`joincode.problem.${preview.problem}`)}</p>
        <Link href="/join" className="btn">{t("joincode.tryAnother")}</Link>
      </>
    );
  } else {
    body = (
      <>
        <div className="eyebrow">{t("join.invited")}</div>
        <h2 className="join-title">{preview.tree.name}</h2>
        <p className="muted">
          {preview.invited_by ? t("join.invitedBy", { who: preview.invited_by }) : t("join.invitedGeneric")}{" "}
          {t("join.toJoinAs")} <strong>{roleLabel}</strong>.
          {preview.needs_approval && ` ${t("joincode.adminConfirms")}`}
        </p>

        {preview.already_member && preview.my_role && (preview.my_role === "owner" || preview.my_role === "editor" || preview.role === "viewer") ? (
          <Link href={`/trees/${preview.tree.id}`} className="btn primary full">{t("join.openTree")}</Link>
        ) : !authed ? (
          <>
            <button className="primary full" onClick={signIn}>{t("join.signInJoin")}</button>
            <p className="hint mb-0">{t("joincode.keepCode")}</p>
          </>
        ) : (
          <>
            <div className="join-who">
              <div className="label">{t("joincode.whoTitle")}</div>
              {preview.for_person ? (
                <p className="join-for"><Check size={15} /> {t("joincode.forYou", { name: preview.for_person.name })}</p>
              ) : (
                <>
                  <input
                    id={`${uid}-who`}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={t("joincode.whoPlaceholder")}
                    aria-label={t("joincode.whoTitle")}
                    autoComplete="off"
                  />
                  {matches.length > 0 && (
                    <div className="join-matches" role="radiogroup" aria-label={t("joincode.whoTitle")}>
                      {matches.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          role="radio"
                          aria-checked={person === m.id}
                          disabled={m.claimed}
                          className={`join-match${person === m.id ? " on" : ""}`}
                          onClick={() => setPerson(person === m.id ? null : m.id)}
                        >
                          <span className="grow">{m.name}{m.years ? <span className="muted"> ({m.years})</span> : null}</span>
                          {m.claimed ? <span className="muted text-xs">{t("joincode.taken")}</span> : person === m.id ? <Check size={15} /> : null}
                        </button>
                      ))}
                    </div>
                  )}
                  <p className="hint">{t("joincode.whoHint")}</p>
                  {!addMe ? (
                    <button type="button" className="link-btn text-sm" onClick={() => { setAddMe(true); setPerson(null); }}>
                      {t("joincode.notInTree")}
                    </button>
                  ) : (
                    <div className="join-addme">
                      <div className="label">{t("joincode.addMeTitle")}</div>
                      <input
                        value={myName}
                        onChange={(e) => setMyName(e.target.value)}
                        placeholder={t("joincode.myName")}
                        aria-label={t("joincode.myName")}
                        autoComplete="name"
                      />
                      <div className="chips-row">
                        {["male", "female"].map((g) => (
                          <button key={g} type="button" className={`chip-btn${myGender === g ? " on" : ""}`} onClick={() => setMyGender(myGender === g ? "" : g)}>
                            {t(`gender.${g}`)}
                          </button>
                        ))}
                      </div>
                      <input
                        value={parentQuery}
                        onChange={(e) => setParentQuery(e.target.value)}
                        placeholder={t("joincode.parentsSearch")}
                        aria-label={t("joincode.parentsSearch")}
                        autoComplete="off"
                      />
                      {parentMatches.length > 0 && (
                        <div className="join-matches">
                          {parentMatches.map((m) => {
                            const on = parents.some((p) => p.id === m.id);
                            return (
                              <button key={m.id} type="button" aria-pressed={on} className={`join-match${on ? " on" : ""}`} onClick={() => toggleParent(m)}>
                                <span className="grow">{m.name}{m.years ? <span className="muted"> ({m.years})</span> : null}</span>
                                {on && <Check size={15} />}
                              </button>
                            );
                          })}
                        </div>
                      )}
                      <p className="hint mb-0">
                        {parents.length
                          ? t("joincode.childOf", { parents: parents.map((p) => p.name).join(" & ") })
                          : t("joincode.parentsHint")}
                      </p>
                      <button type="button" className="link-btn text-sm" onClick={() => setAddMe(false)}>
                        {t("joincode.backToPick")}
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
            {error && <div className="error">{error}</div>}
            <button className="primary full" onClick={join} disabled={busy || (addMe && !myName.trim())}>
              {busy ? t("join.joining") : preview.needs_approval || preview.my_role ? t("joincode.request") : t("join.acceptJoin")}
            </button>
          </>
        )}
      </>
    );
  }

  return (
    <div className="container join-wrap">
      <div className="card join-card animate-in">
        <div className="empty-icon"><Logo size={28} /></div>
        {body}
      </div>
    </div>
  );
}
