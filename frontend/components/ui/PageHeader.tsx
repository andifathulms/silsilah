export interface PageHeaderProps {
  /** Sentence case, above the title: the tree's name on a tree page. */
  overline?: string;
  /** The page's one h1. */
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}

/** spec-pages §0.10: actions beside the title from 760 px, under it below. */
export default function PageHeader({ overline, title, subtitle, actions }: PageHeaderProps) {
  return (
    <header className="page-header">
      <div className="words">
        {overline && <p className="over">{overline}</p>}
        <h1>{title}</h1>
        {subtitle && <p className="sub">{subtitle}</p>}
      </div>
      {actions && <div className="actions">{actions}</div>}
    </header>
  );
}
