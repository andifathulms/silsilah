/** The cover of an article without a picture: its category on a flat tint. No motif (BOARDS §12 G25). The card
 * then has no tag: the category stands once. */
export default function BlogCoverFallback({ label }: { label: string }) {
  return <div className="bl-cover-text">{label}</div>;
}
