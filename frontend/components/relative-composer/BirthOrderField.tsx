"use client";

import { useId, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { fullName } from "@/lib/people";
import type { Person } from "@/lib/types";
import Button from "@/components/ui/Button";
import { Select } from "@/components/ui/Field";

export interface BirthOrderFieldProps {
  /** Filled names; nothing shows while it is 0. */
  count: number;
  /** The children the new ones join, in order (orderPlan().existing). */
  existing: Person[];
  position: number;
  /** "ke-{n}" of the first new name (orderPlan().plan.first). */
  first: number;
  onPosition: (position: number) => void;
}

/** "Urutan lahir" (spec-editor §4.2 item 6): where the new names land, and "Ubah" for another place. */
export default function BirthOrderField({ count, existing, position, first, onPosition }: BirthOrderFieldProps) {
  const { t } = useI18n();
  const uid = useId();
  const [choosing, setChoosing] = useState(false);
  if (count === 0) return null;
  const last = position > 0 ? existing[position - 1] : null;
  const to = first + count - 1;
  const line =
    count > 1
      ? last
        ? t("composer.order.rangeAfter", { from: first, to, last: fullName(last) })
        : t("composer.order.range", { from: first, to })
      : last
        ? t("composer.order.after", { n: first, last: fullName(last) })
        : t("composer.order.first", { n: first });
  // "Setelah {the youngest}" and "Paling muda" are one place: the select shows "Paling muda" for it.
  const key = position <= 0 ? "e" : position >= existing.length ? "y" : `a${position - 1}`;
  return (
    <div className="rc-order">
      <span className="rc-label" id={`${uid}-label`}>{t("composer.order.label")}</span>
      {choosing ? (
        <Select
          aria-labelledby={`${uid}-label`}
          value={key}
          onChange={(e) => {
            const v = e.target.value;
            onPosition(v === "e" ? 0 : v === "y" ? existing.length : Number(v.slice(1)) + 1);
          }}
        >
          <option value="e">{t("composer.order.eldest")}</option>
          {existing.slice(0, -1).map((c, i) => (
            <option key={c.id} value={`a${i}`}>{t("composer.order.afterOne", { name: fullName(c) })}</option>
          ))}
          <option value="y">{t("composer.order.youngest")}</option>
        </Select>
      ) : (
        <p className="rc-order-line num">
          <span>{line}</span>
          <Button size={40} variant="text" onClick={() => setChoosing(true)}>{t("composer.order.change")}</Button>
        </p>
      )}
    </div>
  );
}
