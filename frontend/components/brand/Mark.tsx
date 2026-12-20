import { MARK } from "./colors";

export interface MarkProps {
  /** Under 24 the small, filled cut is drawn. */
  size?: 16 | 24 | 28 | 32;
  /** "deep" on --deep grounds. */
  tone?: "ink" | "deep";
  /** Only where no "Jejak Silsilah" stands beside it. */
  title?: string;
}

/** "Tanda Keluarga" (DECISIONS §6.2): a man, a woman, the "=" of marriage and the next generation. */
export default function Mark({ size = 28, tone = "ink", title }: MarkProps) {
  const { stroke, leaf } = MARK[tone];
  const a11y = title ? { role: "img", "aria-label": title } : { "aria-hidden": true };
  if (size < 24) {
    return (
      <svg className="mark" {...a11y} viewBox="0 0 16 16" width={size} height={size}>
        <rect x="1" y="2" width="5" height="5" rx="0.75" fill={stroke} />
        <circle cx="12.5" cy="4.5" r="2.5" fill={stroke} />
        <path d="M6 4.5H10M8 4.5V9.5" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
        <path d="M8 9.5 11 12.5 8 15.5 5 12.5Z" fill={leaf} />
      </svg>
    );
  }
  return (
    <svg className="mark" {...a11y} viewBox="0 0 32 32" width={size} height={size} fill="none" stroke={stroke} strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="4" width="10" height="10" rx="1.5" strokeWidth="2" />
      <circle cx="25" cy="9" r="5" strokeWidth="2" />
      <path d="M13 7.5H19M13 10.5H19" strokeWidth="1.5" />
      <path d="M16 10.5V19" strokeWidth="2" />
      <path d="M16 19.5 21.5 25 16 30.5 10.5 25Z" fill={leaf} stroke="none" />
    </svg>
  );
}
