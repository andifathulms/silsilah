"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowRight, GitCompareArrows } from "lucide-react";
import type { Person } from "@/lib/types";
import type { KinshipStyleCode } from "@/lib/types";
import { I18nExtend, useI18n, type DictSet } from "@/lib/i18n";
import { KIN_WORDS } from "@/lib/kin-words";
import { kinLabel, regionalTerm } from "@/lib/kinship";
import { genderClass, initials, lifespan } from "@/lib/people";
import { kinStruct, type ShareGraph } from "@/lib/share-family";

interface Props {
  token: string;
  graph: ShareGraph;
  person: Person;
  kinshipStyle?: KinshipStyleCode;
  /** The page's "Anda" (ShareState), when the page keeps it; told when the visitor picks or changes it. */
  me?: number | null;
  onMe?: (id: number | null) => void;
  /** A new value opens the name picker ("Saya yang mana?" in the chip row). */
  pick?: number;
}

const meKey = (token: string) => `silsilah_share_me_${token}`;

function readMe(token: string): number | null {
  try {
    const v = window.localStorage.getItem(meKey(token));
    return v ? Number(v) : null;
  } catch {
    return null;
  }
}

/**
 * "Bagaimana saya bersaudara dengan …?": the visitor picks their own name
 * once (remembered for this link), and every profile answers in a sentence,
 * with what their family's tradition calls that relative.
 */
/** The share page loads the kinship words with this card, not with the page. */
export default function KinshipCard(props: Props) {
  return (
    <I18nExtend dicts={KIN_WORDS as DictSet}>
      <KinshipAnswer {...props} />
    </I18nExtend>
  );
}

function KinshipAnswer({ token, graph, person, kinshipStyle, me: pageMe, onMe, pick }: Props) {
  const { t, locale } = useI18n();
  const [ownMe, setMe] = useState<number | null>(null);
  const me = pageMe !== undefined ? pageMe : ownMe;
  const [picking, setPicking] = useState(false);
  const [q, setQ] = useState("");

  useEffect(() => {
    const saved = readMe(token);
    if (saved != null && graph.byId.has(saved)) setMe(saved);
  }, [token, graph]);
  useEffect(() => {
    if (pick) setPicking(true);
  }, [pick]);

  function choose(id: number | null) {
    setMe(id);
    onMe?.(id);
    setPicking(false);
    setQ("");
    try {
      if (id == null) window.localStorage.removeItem(meKey(token));
      else window.localStorage.setItem(meKey(token), String(id));
    } catch {
      /* remembered per visitor only */
    }
  }

  const hits = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) return [];
    return [...graph.byId.values()]
      .filter((p) => p.name.toLowerCase().includes(query) || (p.nickname ?? "").toLowerCase().includes(query))
      .sort((a, b) => Number(!a.name.toLowerCase().startsWith(query)) - Number(!b.name.toLowerCase().startsWith(query)) || a.name.localeCompare(b.name))
      .slice(0, 6);
  }, [q, graph]);

  const meP = me != null ? graph.byId.get(me) : undefined;
  const name = person.nickname || person.name;

  if (picking || !meP) {
    if (!picking)
      return (
        <button type="button" className="kin-card kin-ask" onClick={() => setPicking(true)}>
          <GitCompareArrows size={18} />
          <span>
            <strong>{t("kin.ask", { name })}</strong>
            <span className="kin-hint">{t("kin.askHint")}</span>
          </span>
        </button>
      );
    return (
      <div className="kin-card">
        <label className="kin-q" htmlFor="kin-search">{t("kin.whoAreYou")}</label>
        <input
          id="kin-search"
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t("kin.typeName")}
          autoComplete="off"
        />
        {hits.length > 0 && (
          <ul className="kin-hits" role="listbox" aria-label={t("kin.whoAreYou")}>
            {hits.map((p) => (
              <li key={p.id}>
                <button type="button" role="option" aria-selected="false" onClick={() => choose(p.id)}>
                  <span className={`sp-chip-av ${genderClass(p.gender)}`}>{initials(p.name)}</span>
                  <span className="grow truncate">{p.name}</span>
                  <span className="muted text-xs num">{lifespan(p)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {q.trim() && hits.length === 0 && <p className="muted text-sm mb-0">{t("kin.notFound")}</p>}
        <button type="button" className="link-btn text-sm kin-cancel" onClick={() => setPicking(false)}>
          {t("common.cancel")}
        </button>
      </div>
    );
  }

  const s = kinStruct(graph, meP.id, person.id);
  const term = s.kind !== "self" && s.kind !== "unrelated" ? regionalTerm(kinshipStyle ?? "umum", s) : null;
  const answer =
    s.kind === "self"
      ? t("kin.self")
      : s.kind === "unrelated"
        ? t("kin.unrelated", { other: name })
        : t("kin.answer", { other: name, label: kinLabel(locale, t, s) });

  return (
    <div className="kin-card kin-answer">
      <p className="kin-sentence">{answer}</p>
      {term && <p className="kin-term">{t("kin.called", { term })}</p>}
      <div className="kin-foot">
        <span className="muted text-xs">
          {t("kin.asYou", { name: meP.name })}{" "}
          <button type="button" className="link-btn text-xs" onClick={() => setPicking(true)}>
            {t("kin.change")}
          </button>
        </span>
      </div>
      <a href="/" className="kin-cta">
        {t("kin.cta")} <ArrowRight size={13} />
      </a>
    </div>
  );
}
