"use client";

import { useEffect, useState } from "react";
import { CalendarHeart, Cake, Flower2, Heart } from "lucide-react";
import { api } from "@/lib/api";
import type { Occasion } from "@/lib/types";
import { useI18n } from "@/lib/i18n";
import Menu, { MenuItem, MenuLabel } from "@/components/ui/Menu";

const ICON = {
  birthday: <Cake size={16} />,
  anniversary: <Heart size={16} />,
  memorial: <Flower2 size={16} />,
};
const VERB_KEY = {
  birthday: "occasion.birthday",
  anniversary: "occasion.anniversary",
  memorial: "occasion.memorial",
};

/**
 * Upcoming birthdays, anniversaries and memorials as a compact app-bar
 * button + dropdown — useful, but it no longer pushes the tree down.
 */
export default function OnThisDay({ treeId }: { treeId: number }) {
  const { t } = useI18n();
  const [occasions, setOccasions] = useState<Occasion[] | null>(null);

  useEffect(() => {
    api.onThisDay(treeId).then((r) => setOccasions(r.occasions)).catch(() => setOccasions([]));
  }, [treeId]);

  if (!occasions || occasions.length === 0) return null;

  const when = (days: number) =>
    days === 0 ? t("occasion.today") : days === 1 ? t("occasion.tomorrow") : t("occasion.inDays", { n: days });

  const detail = (o: Occasion) => {
    if (o.kind === "birthday" && o.turning) return t("occasion.turning", { n: o.turning });
    if (o.kind === "anniversary" && o.years) return t("occasion.years", { n: o.years });
    if (o.kind === "memorial" && o.years_ago) return t("occasion.yearsAgo", { n: o.years_ago });
    return "";
  };

  const soonest = Math.min(...occasions.map((o) => o.days_until));

  return (
    <Menu
      label={t("occasion.comingUp")}
      triggerClassName={`ghost occasion-trigger ${soonest === 0 ? "today" : ""}`}
      trigger={
        <>
          <CalendarHeart size={18} />
          <span className="occasion-count num">{occasions.length}</span>
        </>
      }
    >
      <MenuLabel>{t("occasion.comingUp")}</MenuLabel>
      {occasions.map((o, i) => (
        <MenuItem key={i} icon={ICON[o.kind]} href={`/trees/${treeId}/person/${o.person}`}>
          <span className="occasion-name">{o.name}</span>
          <span className="occasion-detail">
            {t(VERB_KEY[o.kind])} {when(o.days_until)}
            {detail(o) ? ` · ${detail(o)}` : ""}
          </span>
        </MenuItem>
      ))}
    </Menu>
  );
}
