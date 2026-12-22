"use client";

import dynamic from "next/dynamic";
import PersonPicker from "@/components/ui/PersonPicker";
import { I18nExtend, useI18n, type DictSet } from "@/lib/i18n";
import { peopleEn, peopleId } from "@/lib/i18n-people";
import ShareModal, { useWide } from "./ShareModal";
import { useShare } from "./ShareState";

const PEOPLE: DictSet = { en: peopleEn, id: peopleId };
const CommandPalette = dynamic(() => import("@/components/tree-view/CommandPalette"), { ssr: false });

/** "Cari nama" (05 Task 19; spec-share §1.7): below 760 a full sheet over PersonPicker, from 760 phase 03's palette. A pick
 *  selects and centres the person; in Daftar the list scrolls to their row. */
export default function SearchSheet() {
  return (
    <I18nExtend dicts={PEOPLE}>
      <Search />
    </I18nExtend>
  );
}

function Search() {
  const { t } = useI18n();
  const s = useShare();
  const wide = useWide();
  const payload = s.payload;
  if (!payload) return null;
  const pick = (id: number) => {
    s.close();
    s.select(id, { centre: true });
    if (s.view === "daftar")
      requestAnimationFrame(() => document.querySelector(`.sl [data-row="${id}"]`)?.scrollIntoView({ block: "center" }));
  };
  const none = (q: string) => t("spub.none", { q });
  // People not yet identified ("Ayah Rizal") are nobody to look for.
  const known = payload.people.filter((p) => !p.is_placeholder);
  if (wide)
    return (
      <CommandPalette
        open
        onClose={s.close}
        people={known}
        relationships={payload.relationships}
        onPickPerson={pick}
        title={t("spub.search")}
        placeholder={t("search.placeholder")}
        meId={s.me}
        emptyText={none}
        selectedId={s.selectedId}
      />
    );
  return (
    <ShareModal title={t("spub.search")} onClose={s.close} testId="search-sheet">
      <PersonPicker
        inline
        hideLabel
        autoFocus
        label={t("spub.search")}
        placeholder={t("spub.searchPlaceholder")}
        people={known}
        relationships={payload.relationships}
        youId={s.me}
        value={null}
        onChange={(id) => id != null && pick(id)}
        minText={t("search.min")}
        emptyText={none}
      />
    </ShareModal>
  );
}
