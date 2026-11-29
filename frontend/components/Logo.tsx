/** Silsilah mark: three generations joined by a lineage bracket. */
export default function Logo({ size = 22, className = "" }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`brand-logo ${className}`}
      aria-hidden="true"
    >
      <circle cx="12" cy="5" r="2.4" />
      <circle cx="5.5" cy="19" r="2.4" />
      <circle cx="18.5" cy="19" r="2.4" />
      <path d="M12 7.4V12M5.5 16.6V14a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v2.6" />
    </svg>
  );
}
