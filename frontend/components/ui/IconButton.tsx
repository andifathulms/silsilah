"use client";

import { forwardRef } from "react";
import { Ellipsis, Menu, Minus, Plus, Search, X } from "lucide-react";

const ICONS = { close: X, "zoom-in": Plus, "zoom-out": Minus, search: Search, more: Ellipsis, menu: Menu } as const;

export interface IconButtonProps {
  /** The only actions that may be icon-only (DECISIONS §6.4). */
  kind: keyof typeof ICONS;
  /** Accessible name and tooltip. */
  label: string;
  /** 40 only where the pointer is fine. */
  size?: 48 | 40;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  disabled?: boolean;
  pressed?: boolean;
}

/** Row 2. */
const IconButton = forwardRef<HTMLButtonElement, IconButtonProps & React.AriaAttributes & { "data-testid"?: string }>(
  function IconButton({ kind, label, size = 48, onClick, disabled, pressed, ...rest }, ref) {
    const Icon = ICONS[kind];
    return (
      <button
        {...rest}
        ref={ref}
        type="button"
        className={`icon-btn${size === 48 ? " is-48" : ""}`}
        aria-label={label}
        title={label}
        aria-pressed={pressed}
        disabled={disabled}
        onClick={onClick}
      >
        <Icon className="icon" aria-hidden />
      </button>
    );
  }
);
export default IconButton;
