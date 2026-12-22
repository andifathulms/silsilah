import SiteHeader from "@/components/chrome/SiteHeader";

interface Props {
  /** Page context (e.g. the tree name and the page), shown under the header from 1024 px. */
  context?: React.ReactNode;
  /** Page-level actions, at the right of that row. */
  actions?: React.ReactNode;
  /** Kept for old callers; the app header is never full width. */
  wide?: boolean;
  /** Below 1024 px, the header's "‹ {label}" link. */
  back?: { label: string; href: string };
}

/** For the pages phase 07 has not rebuilt yet (reunions until phase 09): `SiteHeader variant="app"`, then the page's
 *  own context row. */
export default function TopBar({ context, actions, back }: Props) {
  return (
    <>
      <SiteHeader variant="app" back={back} />
      {(context || actions) && (
        <div className="page-content topbar-row">
          <div className="topbar-row-context">{context}</div>
          {actions && <div className="topbar-row-actions">{actions}</div>}
        </div>
      )}
    </>
  );
}
