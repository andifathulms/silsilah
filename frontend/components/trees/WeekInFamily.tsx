"use client";

import { useEffect, useState } from "react";
import { Cake, Flower2, Heart } from "lucide-react";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { api } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import type { Occasion, Tree } from "@/lib/types";

const ICON = { birthday: Cake, anniversary: Heart, memorial: Flower2 };

type Row = Occasion & { tree: Tree };

/** "Minggu ini di keluarga" (07 Task 10): the occasions of the next seven days in the first three trees, loaded after
 *  the cards are drawn. Hidden when there are none or the load failed: it is a reminder, never the page's content. */
export default function WeekInFamily({ trees }: { trees: Tree[] }) {
  const { t } = useI18n();
  const [rows, setRows] = useState<Row[]>([]);
  const first = trees.slice(0, 3);
  const ids = first.map((tr) => tr.id).join(",");

  useEffect(() => {
    let alive = true;
    const picked = trees.slice(0, 3);
    if (!picked.length) return;
    Promise.allSettled(picked.map((tree) => api.onThisDay(tree.id).then((r) => r.occasions.map((o) => ({ ...o, tree })))))
      .then((results) => {
        if (!alive) return;
        const all = results.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
        setRows(all.filter((o) => o.days_until <= 7).sort((a, b) => a.days_until - b.days_until).slice(0, 5));
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids]);

  if (!rows.length) return null;
  const several = new Set(rows.map((r) => r.tree.id)).size > 1;

  const when = (d: number) => (d === 0 ? t("home.week.today") : d === 1 ? t("home.week.tomorrow") : t("home.week.inDays", { n: d }));
  const sentence = (o: Row) => {
    if (o.kind === "birthday") return o.turning ? t("home.week.turning", { name: o.name, n: o.turning }) : t("home.week.birthdayPlain", { name: o.name });
    if (o.kind === "anniversary") return o.years ? t("home.week.wedding", { name: o.name, n: o.years }) : t("home.week.weddingPlain", { name: o.name });
    return o.years_ago ? t("home.week.memorialYears", { name: o.name, n: o.years_ago }) : t("home.week.memorialPlain", { name: o.name });
  };
  const wish = (o: Row) =>
    o.kind === "birthday"
      ? t("home.week.wishBirthday", { name: o.name })
      : o.years
        ? t("home.week.wishWedding", { name: o.name, n: o.years })
        : t("home.week.wishWeddingPlain", { name: o.name });

  return (
    <Card as="section" className="home-list" aria-labelledby="week-title">
      <h2 id="week-title" className="home-list-title">{t("home.week.title")}</h2>
      <ul className="home-rows">
        {rows.map((o) => {
          const Icon = ICON[o.kind];
          return (
            <li key={`${o.tree.id}-${o.kind}-${o.person}`} className="home-row">
              <Icon className="icon home-row-icon" aria-hidden />
              <div className="home-row-words">
                <p className="home-row-kicker">
                  {t(`home.week.${o.kind}`)} · {when(o.days_until)}
                  {several && ` · ${o.tree.name}`}
                </p>
                <p>{sentence(o)}</p>
              </div>
              <div className="home-row-actions">
                {o.kind === "memorial" ? (
                  <Button size={40} href={`/trees/${o.tree.id}/person/${o.person}`}>{t("home.week.see")}</Button>
                ) : (
                  <a className="btn btn-dense" href={`https://wa.me/?text=${encodeURIComponent(wish(o))}`} target="_blank" rel="noopener noreferrer">
                    {t("home.week.send")}
                  </a>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
