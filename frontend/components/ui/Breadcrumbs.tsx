"use client";

import Link from "next/link";
import { useI18n } from "@/lib/i18n";

export interface BreadcrumbsProps {
  /** From "Pohon saya" to the page itself (the last item, without `href`). */
  items: { label: string; href?: string }[];
}

/** Where the page sits: "Pohon saya / Keluarga Besar Rahman / Anggota" (07 Task 8). From 1024 px only, at the top of
 *  the page's `<main>`; below that the header's back link does the job. */
export default function Breadcrumbs({ items }: BreadcrumbsProps) {
  const { t } = useI18n();
  return (
    <nav aria-label={t("nav.crumbs")} className="crumbs">
      <ol>
        {items.map((item, i) => {
          const last = i === items.length - 1;
          const title = item.label.length > 32 ? item.label : undefined;
          return (
            <li key={`${i}-${item.label}`}>
              {i > 0 && <span className="crumbs-sep" aria-hidden>/</span>}
              {last || !item.href ? (
                <span className="crumb" aria-current={last ? "page" : undefined} title={title}>{item.label}</span>
              ) : (
                <Link className="crumb" href={item.href} title={title}>{item.label}</Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
