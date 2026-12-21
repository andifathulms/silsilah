"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CalendarDays, CalendarHeart, Cake, ChevronDown, Flower2, Heart } from "lucide-react";
import { api } from "@/lib/api";
import type { Occasion } from "@/lib/types";
import { useI18n } from "@/lib/i18n";
import Menu, { MenuItem, MenuLabel } from "@/components/ui/Menu";
import Dialog from "@/components/ui/Dialog";

const ICON = {
  birthday: <Cake size={20} aria-hidden />,
  anniversary: <Heart size={20} aria-hidden />,
  memorial: <Flower2 size={20} aria-hidden />,
};
const VERB_KEY = {
  birthday: "occasion.birthday",
  anniversary: "occasion.anniversary",
  memorial: "occasion.memorial",
};

/** The tree's coming birthdays, anniversaries and memorials (null while loading). */
export function useOccasions(treeId: number): Occasion[] | null {
  const [occasions, setOccasions] = useState<Occasion[] | null>(null);
  useEffect(() => {
    api.onThisDay(treeId).then((r) => setOccasions(r.occasions)).catch(() => setOccasions([]));
  }, [treeId]);
  return occasions;
}

function useLine() {
  const { t } = useI18n();
  const when = (days: number) =>
    days === 0 ? t("occasion.today") : days === 1 ? t("occasion.tomorrow") : t("occasion.inDays", { n: days });
  const detail = (o: Occasion) => {
    if (o.kind === "birthday" && o.turning) return t("occasion.turning", { n: o.turning });
    if (o.kind === "anniversary" && o.years) return t("occasion.years", { n: o.years });
    if (o.kind === "memorial" && o.years_ago) return t("occasion.yearsAgo", { n: o.years_ago });
    return "";
  };
  return (o: Occasion) => `${t(VERB_KEY[o.kind])} ${when(o.days_until)}${detail(o) ? ` · ${detail(o)}` : ""}`;
}

/**
 * "Akan datang" in the top bar (spec-editor §2.2 item 7): an outline button with `calendar` and the menu of today;
 * nothing when there is nothing, and no badge.
 */
export default function OnThisDay({ treeId, occasions }: { treeId: number; occasions: Occasion[] | null }) {
  const { t } = useI18n();
  const line = useLine();
  if (!occasions || occasions.length === 0) return null;
  const label = t("occasion.comingUp");
  return (
    <Menu
      label={label}
      triggerClassName="btn btn-dense"
      trigger={
        <>
          <CalendarDays className="icon" aria-hidden />
          <span>{label}</span>
          <ChevronDown className="icon" aria-hidden />
        </>
      }
    >
      <MenuLabel>{label}</MenuLabel>
      {occasions.map((o, i) => (
        <MenuItem key={i} icon={ICON[o.kind]} href={`/trees/${treeId}/person/${o.person}`}>
          <span style={{ display: "grid" }}>
            <span>{o.name}</span>
            <span className="menu-hint">{line(o)}</span>
          </span>
        </MenuItem>
      ))}
    </Menu>
  );
}

/** The same list when "Akan datang" sits in the ⋯ menu. */
export function OccasionsDialog({ open, onClose, treeId, occasions }: { open: boolean; onClose: () => void; treeId: number; occasions: Occasion[] }) {
  const { t } = useI18n();
  const line = useLine();
  return (
    <Dialog open={open} onClose={onClose} title={t("occasion.comingUp")} width={440}>
      <ul className="inbox">
        {occasions.map((o, i) => (
          <li key={i}>
            {ICON[o.kind] ?? <CalendarHeart size={20} aria-hidden />}
            <Link className="what" href={`/trees/${treeId}/person/${o.person}`} onClick={onClose}>
              {o.name}
              <small>{line(o)}</small>
            </Link>
          </li>
        ))}
      </ul>
    </Dialog>
  );
}
