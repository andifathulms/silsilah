"use client";

import PersonPicker from "@/components/ui/PersonPicker";
import Skeleton from "@/components/ui/states/Skeleton";
import { I18nExtend, useI18n, type DictSet } from "@/lib/i18n";
import { peopleEn, peopleId } from "@/lib/i18n-people";
import { fullName } from "@/lib/people";
import ShareModal from "./ShareModal";
import { useShare } from "./ShareState";

const PEOPLE: DictSet = { en: peopleEn, id: peopleId };

/** "Yang mana Anda?" (05 Task 18; board Share-phone frame 5): the visitor says once who they are. The choice stays on
 *  this device; it reaches the server only inside a join request the visitor sends. */
export default function PickerSheet() {
  return (
    <I18nExtend dicts={PEOPLE}>
      <Picker />
    </I18nExtend>
  );
}

function Picker() {
  const { t } = useI18n();
  const s = useShare();
  const payload = s.payload;

  const choose = (id: number) => {
    const p = s.graph.byId.get(id);
    s.close();
    s.setMe(id);
    if (s.cover === "open") s.leaveCover();
    s.select(null);
    s.show(id);
    if (p) s.say(t("kin.picked", { name: fullName(p) }));
  };

  return (
    <ShareModal title={t("kin.whoAreYou")} onClose={s.close} closeLabel={t("common.cancel")} width={440} testId="picker-sheet">
      <p className="smod-hint">{t("kin.pickHint")}</p>
      {payload ? (
        <PersonPicker
          inline
          autoFocus
          label={t("kin.nameLabel")}
          placeholder={t("kin.typeName")}
          people={payload.people.filter((p) => !p.is_placeholder) /* nobody is "Ayah Rizal" */}
          relationships={payload.relationships}
          value={null}
          onChange={(id) => id != null && choose(id)}
          minText={t("search.min")}
          emptyText={(q) => (
            <div className="smod-empty">
              <p>{t("kin.notFound")}</p>
              {s.summary.allow_join && (
                <button type="button" className="btn" onClick={() => s.open("join", { notInTree: true, name: q })}>
                  {t("kin.askAdd")}
                </button>
              )}
            </div>
          )}
        />
      ) : (
        <div aria-busy="true"><Skeleton height={48} radius="md" /></div>
      )}
    </ShareModal>
  );
}
