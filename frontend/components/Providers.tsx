"use client";

import dynamic from "next/dynamic";
import { useSelectedLayoutSegment } from "next/navigation";
import { I18nProvider, type DictSet } from "@/lib/i18n";
import { commonEn, commonId } from "@/lib/i18n-common";
import type { Locale } from "@/lib/locale";
import { FeedbackProvider } from "@/components/ui/Feedback";

const COMMON: DictSet = { en: commonEn, id: commonId };

// The rest of the words come in a chunk of their own, and a page downloads only the set it renders
// (02-guides/lazy-loading.md): the public share page, the family's showcase, stays within its 170 KB without the
// app's dictionaries, plan sheet and theme choice.
const AppProviders = dynamic(() => import("./AppProviders"));
const ShareProviders = dynamic(() => import("./share/ShareProviders"));

/** Client-side providers of the root layout: the common words, toasts and confirm dialogs, then the set of the
 *  top-level segment. */
export default function Providers({ initialLocale, children }: { initialLocale: Locale; children: React.ReactNode }) {
  const Words = useSelectedLayoutSegment() === "share" ? ShareProviders : AppProviders;
  return (
    <I18nProvider initialLocale={initialLocale} dicts={COMMON}>
      <FeedbackProvider>
        <Words>{children}</Words>
      </FeedbackProvider>
    </I18nProvider>
  );
}
