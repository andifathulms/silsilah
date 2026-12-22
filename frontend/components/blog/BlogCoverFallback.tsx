/** The cover of an article without a picture: its category on a flat tint. No motif (BOARDS §12 G25); hidden from
 * screen readers, since the card's tag says the same. */
export default function BlogCoverFallback({ label }: { label: string }) {
  return <div className="bl-cover-text" aria-hidden="true">{label}</div>;
}
