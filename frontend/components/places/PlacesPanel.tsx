"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { MapPin } from "lucide-react";
import Button from "@/components/ui/Button";
import ErrorState from "@/components/ui/states/ErrorState";
import Skeleton, { SkeletonScreen } from "@/components/ui/states/Skeleton";
import { api } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import type { PlaceGroup } from "@/lib/types";

const FIRST = 8;

/** Tempat & asal (07 Task 26.4; spec-pages §1.10): where the family was born, lived, married and moved, from the
 *  people's places and their life events. */
export default function PlacesPanel({ treeId }: { treeId: number }) {
  const { t } = useI18n();
  const [places, setPlaces] = useState<PlaceGroup[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [all, setAll] = useState<string[]>([]);

  const load = useCallback(() => {
    setError(null);
    api.places(treeId).then((r) => setPlaces(r.places), setError);
  }, [treeId]);
  useEffect(load, [load]);

  if (error) return <ErrorState level="section" error={error} onRetry={load} />;
  if (!places)
    return (
      <SkeletonScreen>
        <Skeleton height={72} />
        <Skeleton height={72} />
      </SkeletonScreen>
    );
  if (places.length === 0)
    return (
      <div className="prof-group">
        <p className="prof-answer">{t("places.emptyTitle")}</p>
        <p className="prof-text">{t("places.emptyBody")}</p>
      </div>
    );

  const max = Math.max(...places.map((p) => p.count));
  return (
    <ul className="prof-places">
      {places.map((p) => {
        const open = all.includes(p.place);
        const shown = open ? p.entries : p.entries.slice(0, FIRST);
        return (
          <li key={p.place} className="prof-place">
            <p className="prof-place-head">
              <span className="prof-place-name"><MapPin size={16} aria-hidden /> {p.place}</span>
              <span className="prof-note num">{t("places.count", { n: p.count })}</span>
            </p>
            <span className="prof-place-bar" aria-hidden>
              <span style={{ width: `${(p.count / max) * 100}%` }} />
            </span>
            <div className="prof-chips">
              {shown.map((e, i) => (
                <Link key={i} href={`/trees/${treeId}/person/${e.person}`} className="chip-hit">
                  <span className="chip">{e.name} · {t(`places.kind.${e.kind}`)}</span>
                </Link>
              ))}
              {!open && p.entries.length > FIRST && (
                <Button variant="text" size={40} onClick={() => setAll((list) => [...list, p.place])}>
                  {t("places.more", { n: p.entries.length - FIRST })}
                </Button>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
