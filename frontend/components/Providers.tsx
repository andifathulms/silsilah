"use client";

import { I18nProvider } from "@/lib/i18n";
import type { Locale } from "@/lib/locale";
import { FeedbackProvider } from "@/components/ui/Feedback";
import ThemeSync from "@/components/chrome/ThemeSync";
import UpgradeSheet from "@/components/billing/UpgradeSheet";

/** Client-side app providers: i18n, then toasts + confirm dialogs. */
export default function Providers({ initialLocale, children }: { initialLocale: Locale; children: React.ReactNode }) {
  return (
    <I18nProvider initialLocale={initialLocale}>
      <FeedbackProvider>
        <ThemeSync />
        <UpgradeSheet />
        {children}
      </FeedbackProvider>
    </I18nProvider>
  );
}
