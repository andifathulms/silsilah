"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { LoaderCircle, type LucideIcon } from "lucide-react";
import { SPINNER_DELAY_MS } from "@/lib/motion";

export interface ButtonProps {
  variant?: "filled" | "outline" | "text" | "danger" | "deep";
  /** 48 default; 40 only where the pointer is fine; 56 for the one primary action of a phone screen. */
  size?: 48 | 40 | 56;
  href?: string;
  icon?: LucideIcon;
  iconEnd?: LucideIcon;
  /** Count badge after the label (DECISIONS §9 row 9). */
  count?: number;
  loading?: boolean;
  disabled?: boolean;
  /** Why it is disabled: shown as a second line; the button keeps focus and does nothing (DECISIONS §12.12). */
  reason?: string;
  /** Disabled without a reason line, yet still focusable (`aria-disabled`): "Simpan" before anything changed. */
  keepFocus?: boolean;
  fullWidth?: boolean;
  type?: "button" | "submit";
  onClick?: (e: React.MouseEvent<HTMLElement>) => void;
  children: React.ReactNode;
}

const VARIANT = { filled: "btn-filled", outline: "", text: "btn-text", danger: "btn-danger", deep: "btn-deep" };

/** True once `loading` has lasted longer than SPINNER_DELAY_MS (DECISIONS §7.2). */
export function useSpinner(loading: boolean): boolean {
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!loading) return setShow(false);
    const id = setTimeout(() => setShow(true), SPINNER_DELAY_MS);
    return () => clearTimeout(id);
  }, [loading]);
  return show;
}

/** Row 1. One `filled` per screen (DECISIONS §3.8 rule 1). */
export default function Button({
  variant = "outline", size = 48, href, icon: Icon, iconEnd: IconEnd, count, loading = false, disabled = false, reason,
  keepFocus = false, fullWidth, type = "button", onClick, children, ...rest
}: ButtonProps & Omit<React.AriaAttributes, "aria-disabled" | "aria-busy"> & { id?: string; "data-testid"?: string; "data-autofocus"?: boolean }) {
  const reasonId = useId();
  const spin = useSpinner(loading);
  const explained = disabled && !!reason;
  /** Disabled but still a Tab stop: with a reason line, or `keepFocus`. */
  const soft = explained || (disabled && keepFocus && href === undefined);
  const className = [
    "btn", VARIANT[variant], size === 40 ? "btn-dense" : size === 56 ? "btn-lg" : "",
    explained ? "has-reason" : "", fullWidth ? "btn-block" : "",
  ].filter(Boolean).join(" ");
  const inner = (
    <>
      {spin ? <LoaderCircle className="spinner" size={16} aria-hidden /> : Icon && <Icon className="icon" aria-hidden />}
      {explained ? (
        <span className="btn-words">
          <span>{children}</span>
          <span className="reason" id={reasonId} aria-hidden>{reason}</span>
        </span>
      ) : children}
      {IconEnd && <IconEnd className="icon" aria-hidden />}
      {count != null && <span className="count">{count}</span>}
    </>
  );

  if (href !== undefined && !disabled) {
    return <Link {...rest} href={href} className={className} onClick={onClick}>{inner}</Link>;
  }
  if (href !== undefined && !explained) {
    return <span {...rest} className={`${className} btn-off`}>{inner}</span>; // no reason: plain text (DECISIONS §12.13)
  }
  const shared = { ...rest, className, "aria-describedby": explained ? reasonId : rest["aria-describedby"] };
  if (href !== undefined) return <a {...shared} role="link" tabIndex={0} aria-disabled="true">{inner}</a>;
  return (
    <button
      {...shared}
      type={type}
      disabled={disabled && !soft}
      aria-disabled={soft || undefined}
      aria-busy={loading || undefined}
      onClick={(e) => {
        if (soft || loading) {
          e.preventDefault(); // also stops a submit
          return;
        }
        onClick?.(e);
      }}
    >
      {inner}
    </button>
  );
}
