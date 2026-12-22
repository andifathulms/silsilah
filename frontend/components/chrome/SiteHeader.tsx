import FocusedHeader from "@/components/chrome/FocusedHeader";
import HeaderClose from "@/components/chrome/HeaderClose";
import PublicHeader, { type PublicHeaderProps } from "@/components/chrome/PublicHeader";
import AppHeaderLazy from "@/components/chrome/AppHeaderLazy";
import type { AppHeaderProps } from "@/components/chrome/AppHeader";

type SiteHeaderProps =
  | { variant: "focused"; close?: { href: string } }
  | ({ variant: "public" } & PublicHeaderProps)
  | ({ variant: "app" } & AppHeaderProps);

/** The top bar of pages that are not the workspace.
 * Landing, blog, legal and 404 code imports `PublicHeader` itself: "focused" pulls the language choice, and with it
 * `lib/i18n*`, into the page's chunk. "app" (signed-in pages, 07) loads its account menu on its own. */
export default function SiteHeader(props: SiteHeaderProps) {
  if (props.variant === "public") {
    const { locale, langHref, onLanding, current } = props;
    return <PublicHeader locale={locale} langHref={langHref} onLanding={onLanding} current={current} />;
  }
  if (props.variant === "app") return <AppHeaderLazy back={props.back} />;
  return <FocusedHeader end={props.close ? <HeaderClose href={props.close.href} /> : undefined} />;
}
