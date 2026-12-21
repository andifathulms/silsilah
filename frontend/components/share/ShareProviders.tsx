"use client";

import { I18nExtend, type DictSet } from "@/lib/i18n";
import { shareEn, shareId } from "@/lib/i18n-share";

const DICTS: DictSet = { en: shareEn, id: shareId };

/** The public share page's providers: its own words over the common ones (components/Providers.tsx). No plan sheet
 *  and no theme choice: the page follows the device (DECISIONS §3.1). The kinship words come with KinshipCard. */
export default function ShareProviders({ children }: { children: React.ReactNode }) {
  return <I18nExtend dicts={DICTS}>{children}</I18nExtend>;
}
