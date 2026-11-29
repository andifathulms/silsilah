"use client";

import { I18nProvider } from "@/lib/i18n";
import { FeedbackProvider } from "@/components/ui/Feedback";

/** Client-side app providers: i18n, then toasts + confirm dialogs. */
export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <I18nProvider>
      <FeedbackProvider>{children}</FeedbackProvider>
    </I18nProvider>
  );
}
