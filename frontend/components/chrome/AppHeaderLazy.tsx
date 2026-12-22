"use client";

import dynamic from "next/dynamic";
import type { AppHeaderProps } from "./AppHeader";

// The account menu (Menu, theme and language rows, the account) comes in a chunk of its own
// (02-guides/lazy-loading.md), so the pages that import SiteHeader for its focused variant (the share page's dead
// link, the error screen) never download it.
const AppHeader = dynamic(() => import("./AppHeader"), {
  loading: () => <header className="site-header is-app" data-testid="site-header" />,
});

export default function AppHeaderLazy(props: AppHeaderProps) {
  return <AppHeader {...props} />;
}
