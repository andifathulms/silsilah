import Link from "next/link";
import { SITE_NAME } from "@/lib/site";
import Mark from "./Mark";

const LANDING_HREFS = new Set(["/", "/en"]);

export interface WordmarkProps {
  tone?: "ink" | "deep";
  /** A link home; plain without it. */
  href?: string;
}

/** The one lock-up: mark 28, gap 10, the name in Literata 600 22/24. Under 360 px the mark stands alone. */
export default function Wordmark({ tone = "ink", href }: WordmarkProps) {
  const className = `wordmark${tone === "deep" ? " is-deep" : ""}`;
  const inner = (
    <>
      <Mark tone={tone} />
      <span className="word">{SITE_NAME}</span>
    </>
  );
  // The landing ("/", "/en") has a root layout of its own (phase 06): reaching it from the app is a full page load
  // anyway, so a plain link, and no prefetch that would download the landing's code on every app page.
  if (href && LANDING_HREFS.has(href)) return <a href={href} className={className} aria-label={SITE_NAME}>{inner}</a>;
  if (href) return <Link href={href} className={className} aria-label={SITE_NAME}>{inner}</Link>;
  return <span className={className} role="img" aria-label={SITE_NAME}>{inner}</span>;
}
