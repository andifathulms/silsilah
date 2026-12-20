export interface GarisKeluargaProps {
  on: "light" | "deep";
  /** 160 x 108, 360 x 240, 240 x 160. */
  size: "cover-phone" | "cover-desktop" | "empty";
}

const SIZE = { "cover-phone": [160, 108], "cover-desktop": [360, 240], empty: [240, 160] } as const;

/** The one ornament (DECISIONS §6.3): the "=" of marriage, a stem, a bar and three children. Decorative; at most once
 *  per screen, never within 24 px of text, never animated. */
export default function GarisKeluarga({ on, size }: GarisKeluargaProps) {
  const [width, height] = SIZE[size];
  return (
    <svg
      className={`motif${on === "deep" ? " is-deep" : ""}`}
      aria-hidden="true"
      width={width}
      height={height}
      viewBox="0 0 180 120"
      fill="none"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path vectorEffect="non-scaling-stroke" d="M24 8.25H156M24 11.75H156M90 12V52M24 52H156M24 52V82M90 52V82M156 52V80" />
      <rect vectorEffect="non-scaling-stroke" x="13" y="82" width="22" height="22" rx="2" />
      <circle vectorEffect="non-scaling-stroke" cx="90" cy="93" r="11" />
      <path vectorEffect="non-scaling-stroke" d="M156 80L169 93L156 106L143 93Z" />
    </svg>
  );
}
