"use client";

import { ArrowRight } from "lucide-react";
import Skeleton from "@/components/ui/states/Skeleton";
import { useI18n } from "@/lib/i18n";
import { fullName } from "@/lib/people";
import type { Person } from "@/lib/types";
import { useKin, useShare } from "./ShareState";

/**
 * "Bagaimana saya bersaudara?" (05 Task 18; boards Kekerabatan section 3, Share-desktop frame 2): the answer for the
 * selected person, with the visitor picked as "Anda". Words from lib/kin-words.ts, names as stored (BOARDS §7.3).
 */
export default function KinshipCard({ person }: { person: Person }) {
  const { t, locale } = useI18n();
  const s = useShare();
  const kin = useKin();
  const me = s.me != null ? s.graph.byId.get(s.me) : undefined;
  if (!me) return null;
  const k = kin.kinOf(person.id);
  const L = kin.lib;
  if (!k || !L)
    return (
      <section className="kin-block" aria-busy="true">
        <Skeleton width={160} height={14} />
        <Skeleton height={26} />
      </section>
    );

  const opts = { people: kin.people };
  const name = fullName(person);
  const answer = L.kinAnswer(k, name, locale, opts);
  const shown = L.kinShown(k, opts);
  const term = shown && k.type !== "self" ? L.kinTerm(k, { gender: k.gender }, locale, opts) : "";
  const at = term ? answer.indexOf(term, answer.startsWith(name) ? name.length : 0) : -1;
  const sentence =
    at >= 0 ? (
      <>
        {answer.slice(0, at)}
        <b>{term}</b>
        {answer.slice(at + term.length)}
      </>
    ) : (
      answer
    );
  const asYou = (
    <p className="kin-you">
      {t("kin.asYou", { name: fullName(me) })} ·{" "}
      <button type="button" className="btn btn-text" onClick={() => s.setMe(null)}>{t("kin.notMe")}</button>
    </p>
  );

  if (!shown)
    return (
      <section className="kin-block" aria-labelledby={`kin-${person.id}`}>
        <h3 id={`kin-${person.id}`}>{t("kin.blockTitle")}</h3>
        <p className="kin-answer">{sentence}</p>
        <p><button type="button" className="btn btn-text" onClick={() => s.open("fix")}>{t("fix.menu")}</button></p>
        {asYou}
        <p className="kin-cta">
          <a href={locale === "en" ? "/en" : "/"}>{t("kin.cta")} <ArrowRight size={14} aria-hidden /></a>
        </p>
      </section>
    );

  const detail = k.type === "self" ? null : L.kinDetailLine(k, kin.people, locale, opts);
  const calls = k.type === "self" ? [] : L.kinCallTerms(k, person, s.summary.kinship_style, locale, opts);
  const also = k.also ? L.kinTerm(k.also, person, locale, opts) : "";
  const steps = k.type === "self" ? [] : L.kinPathSteps(k, kin.people, locale);

  return (
    <section className="kin-block" aria-labelledby={`kin-${person.id}`}>
      <h3 id={`kin-${person.id}`}>{t("kin.blockTitle")}</h3>
      <p className="kin-answer">{sentence}</p>
      {detail && <p className="kin-detail">{detail}</p>}
      {calls.length > 0 && <p className="kin-detail">{t("kin.called", { term: calls.join(", ") })}</p>}
      {steps.length > 0 && (
        <div className="kin-path">
          <p>{t("kin.path")} {t("kin.youTag")}</p>
          {steps.map((st, i) => {
            const nm = st.id != null ? kin.people.get(st.id)?.name ?? "" : "";
            const cut = nm ? st.text.lastIndexOf(`, ${nm}`) : -1;
            return (
              <p key={i}>
                {"→ "}
                {st.id == null || cut < 0 ? (
                  st.text
                ) : (
                  <>
                    {st.text.slice(0, cut + 2)}
                    <button type="button" className="btn btn-text" onClick={() => s.select(st.id!, { centre: true })}>{nm}</button>
                  </>
                )}
              </p>
            );
          })}
        </div>
      )}
      {also && <p className="kin-detail">{t("kin.also", { label: also })}</p>}
      {asYou}
    </section>
  );
}
