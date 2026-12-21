"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowRight } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { shareGraph } from "@/lib/share-family";
import type { PublicPerson, PublicShare } from "@/lib/types";
import KinshipCard from "./KinshipCard";
import PublicProfile from "./PublicProfile";
import { useShare } from "./ShareState";

/** The person column's content until 05 Part D: today's profile and kinship card, and the footer line. Loaded with the
 *  first selection, not with the page. */
export default function SharePerson({ payload, personId, pick }: { payload: PublicShare; personId: number; pick?: number }) {
  const { t, locale } = useI18n();
  const s = useShare();
  const graph = useMemo(() => shareGraph(payload.people, payload.relationships), [payload]);
  const [origin, setOrigin] = useState(""); // after mount: the server's HTML and the first client render agree
  useEffect(() => setOrigin(window.location.origin), []);
  const person: PublicPerson | undefined = payload.people.find((p) => p.id === personId);
  if (!person) return null;
  return (
    <>
      <PublicProfile
        person={person}
        graph={graph}
        treeName={payload.tree.name}
        personUrl={`${origin}/share/${s.token}?p=${person.id}`}
        onSelect={(id) => s.select(id, { centre: true })}
        noShare={!!s.support}
        kinship={
          !s.support && payload.people.length > 1 ? (
            <KinshipCard token={s.token} graph={graph} person={person} kinshipStyle={payload.tree.kinship_style} me={s.me} onMe={s.setMe} pick={pick} />
          ) : undefined
        }
      />
      {!s.support && (
        <p className="share-foot">
          {t("pub.madeWith")} · <a href={locale === "en" ? "/en" : "/"}>{t("pub.makeYours")} <ArrowRight size={14} aria-hidden /></a>
        </p>
      )}
    </>
  );
}
