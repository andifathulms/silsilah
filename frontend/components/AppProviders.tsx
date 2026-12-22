"use client";

import { I18nExtend, type DictSet } from "@/lib/i18n";
import { appEn, appId } from "@/lib/i18n-app";
import { authEn, authId } from "@/lib/i18n-auth";
import { collabEn, collabId } from "@/lib/i18n-collab";
import { editorEn, editorId } from "@/lib/i18n-editor";
import { familyEn, familyId } from "@/lib/i18n-family";
import { joinEn, joinId } from "@/lib/i18n-join";
import { peopleEn, peopleId } from "@/lib/i18n-people";
import { shareEn, shareId } from "@/lib/i18n-share";
import { workspaceEn, workspaceId } from "@/lib/i18n-workspace";
import { KIN_WORDS } from "@/lib/kin-words";
import ThemeSync from "@/components/chrome/ThemeSync";
import { MeProvider } from "@/components/chrome/useMe";
import UpgradeSheet from "@/components/billing/UpgradeSheet";

/** Every dictionary but the common one (components/Providers.tsx), in the order they were always merged. */
const DICTS: DictSet = {
  en: { ...appEn, ...KIN_WORDS.en, ...collabEn, ...authEn, ...shareEn, ...workspaceEn, ...familyEn, ...editorEn, ...peopleEn, ...joinEn },
  id: { ...appId, ...KIN_WORDS.id, ...collabId, ...authId, ...shareId, ...workspaceId, ...familyId, ...editorId, ...peopleId, ...joinId },
};

/** The app's own providers (every page but the public share page): all its words, the signed-in account (`useMe`),
 *  the theme and the plan sheet. */
export default function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <I18nExtend dicts={DICTS}>
      <ThemeSync />
      <UpgradeSheet />
      <MeProvider>{children}</MeProvider>
    </I18nExtend>
  );
}
