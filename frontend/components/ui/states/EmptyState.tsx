import GarisKeluarga from "@/components/brand/GarisKeluarga";

export interface EmptyStateProps {
  title: string;
  body: string;
  action?: React.ReactNode;
  /** "center": a page or a tab, with the ornament. "start": a section of a page (DECISIONS §12.7). */
  align?: "center" | "start";
}

/** Row 29: what is missing, in one sentence, and at most one way to fill it. */
export default function EmptyState({ title, body, action, align = "center" }: EmptyStateProps) {
  const start = align === "start";
  return (
    <div className={`state-block${start ? " is-start" : ""}`}>
      {!start && <GarisKeluarga on="light" size="empty" />}
      <div className="state-words">
        {start ? <p className="state-title">{title}</p> : <h2>{title}</h2>}
        {body && <p>{body}</p>}
      </div>
      {action}
    </div>
  );
}
