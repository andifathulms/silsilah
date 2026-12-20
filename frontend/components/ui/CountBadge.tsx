export interface CountBadgeProps {
  n: number;
  /** What is counted, for screen readers: "2 usulan". */
  label: string;
}

/** Row 9: never red (DECISIONS §9). Nothing at 0. */
export default function CountBadge({ n, label }: CountBadgeProps) {
  if (!n) return null;
  return (
    <>
      <span className="count" aria-hidden>{n}</span>
      <span className="sr-only">{label}</span>
    </>
  );
}
