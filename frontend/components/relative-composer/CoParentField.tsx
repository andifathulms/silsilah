"use client";

import { useI18n } from "@/lib/i18n";
import { fullName } from "@/lib/people";
import type { PersonIndex } from "@/lib/person-search";
import { emptySlot, type CoParent, type ComposerFamily, type FamilySpouse } from "@/lib/composer";
import RadioGroup from "@/components/ui/Radio";
import Skeleton from "@/components/ui/states/Skeleton";
import Switch from "@/components/ui/Switch";
import NameOrPerson from "./NameOrPerson";

export interface CoParentFieldProps {
  family: ComposerFamily;
  value: CoParent | null;
  onChange: (v: CoParent) => void;
  /** false while the family is loading: two skeleton rows. */
  ready: boolean;
  index: PersonIndex;
  exclude: Map<number, string>;
}

const year = (d: string | null | undefined) => (d ? d.slice(0, 4) : "");

/** "Orang tua lainnya" (spec-editor §4.2 item 1): one row per marriage in order, "Orang lain…", "Belum diketahui". */
export default function CoParentField({ family, value, onChange, ready, index, exclude }: CoParentFieldProps) {
  const { t } = useI18n();
  const anchor = fullName(family.anchor);

  if (!ready) {
    return (
      <div className="rc-co" aria-busy>
        <span className="rc-label">{t("composer.co.label")}</span>
        <Skeleton height={56} width="100%" radius="md" />
        <Skeleton height={56} width="100%" radius="md" />
      </div>
    );
  }

  const describe = (s: FamilySpouse) => {
    const from = year(s.rel.start_date);
    const to = year(s.rel.end_date);
    if (!s.ended) return from ? t("composer.co.ongoing", { year: from }) : t("composer.co.ongoingNoYear");
    const status = t(s.rel.end_reason === "death" ? "composer.co.death" : "composer.co.divorce");
    return from && to ? t("composer.co.ended", { from, to, status }) : t("composer.co.endedNoYear", { status });
  };
  const unknownWord = t("composer.unknown");
  const options = [
    ...family.spouses.map((s) => ({ value: `p${s.person.id}`, label: `${fullName(s.person)} · ${describe(s)}` })),
    { value: "other", label: t("composer.co.other") },
    { value: "unknown", label: unknownWord.charAt(0).toUpperCase() + unknownWord.slice(1) },
  ];
  const key = value == null ? null : value.type === "person" ? `p${value.id}` : value.type === "new" ? "other" : "unknown";

  return (
    <div className="rc-co">
      <RadioGroup
        label={t("composer.co.label")}
        options={options}
        value={key}
        onChange={(v) => {
          if (v === "other") onChange(value?.type === "new" ? value : { type: "new", slot: emptySlot(), married: false });
          else if (v === "unknown") onChange({ type: "unknown" });
          else onChange({ type: "person", id: Number(v.slice(1)) });
        }}
      />
      {value == null && <p className="rc-muted">{t("composer.reason.coParent")}</p>}
      {value?.type === "new" && (
        <div className="rc-sub">
          <NameOrPerson
            label={t("composer.co.otherName")}
            slot={value.slot}
            onChange={(slot) => onChange({ ...value, slot })}
            index={index}
            anchorId={family.anchor.id}
            exclude={exclude}
          />
          <Switch checked={value.married} onChange={(married) => onChange({ ...value, married })} label={t("composer.co.marry", { name: anchor })} />
        </div>
      )}
    </div>
  );
}
