export interface GenderGlyphProps {
  /** "male", "female" or "" (not filled in). */
  gender: string;
  size?: 24 | 16;
  /** Only when no text beside it says the same. */
  title?: string;
}

/** Row 19: square = man, circle = woman, diamond = not filled in (DECISIONS §3.5). */
export default function GenderGlyph({ gender, size = 24, title }: GenderGlyphProps) {
  const shape = gender === "male" ? "is-m" : gender === "female" ? "is-f" : "is-x";
  return (
    <span
      className={`glyph ${shape}${size === 16 ? " is-16" : ""}`}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      title={title}
    />
  );
}
