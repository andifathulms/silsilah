import GarisKeluarga from "@/components/brand/GarisKeluarga";

export interface StateScreenProps {
  /** The page's h1. */
  title: string;
  body: string;
  /** One filled Button, then text Buttons. */
  actions?: React.ReactNode;
  motif?: boolean;
}

/** Row 29, page level: 404, no access, offline, server trouble (BOARDS §9.4). */
export default function StateScreen({ title, body, actions, motif = true }: StateScreenProps) {
  return (
    <div className="state-screen">
      {motif && <GarisKeluarga on="light" size="empty" />}
      <h1>{title}</h1>
      <p>{body}</p>
      {actions && <div className="state-actions">{actions}</div>}
    </div>
  );
}
