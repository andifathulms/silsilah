import Mark from "./brand/Mark";

/** Legacy wrapper for pages that still write the name themselves; new code uses Wordmark (CONTRACTS §11.1).
 *  `className="on-dark"` on dark grounds. */
export default function Logo({ size = 22, className = "" }: { size?: number; className?: string }) {
  return (
    <span className={`brand-logo ${className}`} aria-hidden>
      <Mark size={size <= 16 ? 16 : size < 28 ? 24 : 28} tone={className.includes("on-dark") ? "deep" : "ink"} />
    </span>
  );
}
