"use client";

import { useI18n } from "@/lib/i18n";
import type { RelativeKind } from "@/lib/composer";
import SegmentedControl from "@/components/ui/SegmentedControl";

export const KINDS: RelativeKind[] = ["parent", "spouse", "child", "sibling"];

/** "Orang tua · Pasangan · Anak · Saudara": four equal segments, never disabled (phase 04 Task 15 step 5). */
export default function KindSwitch({ value, onChange }: { value: RelativeKind; onChange: (kind: RelativeKind) => void }) {
  const { t } = useI18n();
  return (
    <div className="rc-kinds">
      <SegmentedControl
        label={t("composer.kindLabel")}
        options={KINDS.map((k) => ({ value: k, label: t(`composer.tab.${k}`) }))}
        value={value}
        onChange={onChange}
      />
    </div>
  );
}
