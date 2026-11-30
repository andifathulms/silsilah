"use client";

import { I18nProvider } from "@/lib/i18n";
import { FeedbackProvider } from "@/components/ui/Feedback";
import PlanLimitListener from "@/components/billing/PlanLimitListener";

/** Client-side app providers: i18n, then toasts + confirm dialogs. */
export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <I18nProvider>
      <FeedbackProvider>
        <PlanLimitListener />
        {children}
      </FeedbackProvider>
    </I18nProvider>
  );
}
