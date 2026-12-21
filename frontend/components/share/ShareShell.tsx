import type { Locale } from "@/lib/locale";
import type { PublicShareSummary } from "@/lib/types";
import { PrivacyDialog } from "./CoverActions";
import ShareCover from "./ShareCover";
import ShareState, { ShareFrame } from "./ShareState";

/** Before paint: the share tree follows the device's colour scheme, never the stored theme choice (DECISIONS §3.1). Set on the
 *  wrapper and on <html>, so dialogs and toasts follow too. */
const THEME = `(function(s){var d=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";s.dataset.theme=d;document.documentElement.setAttribute("data-theme",d)})(document.currentScript.parentElement)`;

export interface ShareShellProps {
  token: string;
  summary: PublicShareSummary;
  locale: Locale;
  cover: boolean;
  person: number | null;
  list: boolean;
  join: boolean;
  children: React.ReactNode;
}

/** The share page's wrapper (server): the theme script, the page state, the cover and the frame. */
export default function ShareShell({ token, summary, locale, cover, person, list, join, children }: ShareShellProps) {
  return (
    <div className="share" data-theme="light" suppressHydrationWarning>
      <script dangerouslySetInnerHTML={{ __html: THEME }} />
      <ShareState token={token} summary={summary} person={person} list={list} join={join} cover={cover}>
        {cover && <ShareCover summary={summary} locale={locale} />}
        <ShareFrame>{children}</ShareFrame>
        <PrivacyDialog />
      </ShareState>
    </div>
  );
}
