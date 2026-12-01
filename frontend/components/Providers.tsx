"use client";

import { I18nProvider } from "@/lib/i18n";
import { FeedbackProvider } from "@/components/ui/Feedback";
import UpgradeSheet from "@/components/billing/UpgradeSheet";

/** Client-side app providers: i18n, then toasts + confirm dialogs. */
export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <I18nProvider>
      <FeedbackProvider>
        <UpgradeSheet />
        {children}
      </FeedbackProvider>
    </I18nProvider>
  );
}
