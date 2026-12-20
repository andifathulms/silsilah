export interface CardProps {
  /** 1.5 px control edge and a hover state: the card is, or wraps, one link or button. */
  interactive?: boolean;
  as?: "div" | "section" | "article" | "li";
  children: React.ReactNode;
}

/** Row 16. */
export default function Card({ interactive = false, as: As = "div", children, ...rest }: CardProps & React.HTMLAttributes<HTMLElement>) {
  return <As {...rest} className={["card", interactive ? "is-interactive" : "", rest.className].filter(Boolean).join(" ")}>{children}</As>;
}
