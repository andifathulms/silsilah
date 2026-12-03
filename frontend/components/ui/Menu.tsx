"use client";

import { createContext, useContext, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";

/**
 * Accessible dropdown menu. Arrow keys move between items, Escape closes and
 * returns focus to the trigger, clicking outside closes.
 */
const MenuCtx = createContext<{ close: () => void }>({ close: () => {} });

interface MenuProps {
  trigger: React.ReactNode;
  /** Accessible name when the trigger is icon-only. */
  label: string;
  children: React.ReactNode;
  header?: React.ReactNode;
  align?: "start" | "end";
  /** Open upward (for triggers near the bottom of the screen). */
  placement?: "down" | "up";
  triggerClassName?: string;
  title?: string;
  /** Told when the menu opens or closes (e.g. to load its items lazily). */
  onOpenChange?: (open: boolean) => void;
}

export default function Menu({
  trigger,
  label,
  children,
  header,
  align = "end",
  placement = "down",
  triggerClassName = "ghost",
  title,
  onOpenChange,
}: MenuProps) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    onOpenChange?.(open);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  const rootRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const id = useId();

  const items = () =>
    Array.from(popRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])') ?? []);

  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    // Focus the first item when opened.
    requestAnimationFrame(() => items()[0]?.focus());
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  function onKeyDown(e: React.KeyboardEvent) {
    if (!open) return;
    const list = items();
    const idx = list.indexOf(document.activeElement as HTMLElement);
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
      btnRef.current?.focus();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      list[(idx + 1) % list.length]?.focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      list[(idx - 1 + list.length) % list.length]?.focus();
    } else if (e.key === "Home") {
      e.preventDefault();
      list[0]?.focus();
    } else if (e.key === "End") {
      e.preventDefault();
      list[list.length - 1]?.focus();
    } else if (e.key === "Tab") {
      setOpen(false);
    }
  }

  return (
    <div className="menu-root" ref={rootRef} onKeyDown={onKeyDown}>
      <button
        ref={btnRef}
        type="button"
        className={triggerClassName}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-label={label}
        title={title ?? label}
        onClick={() => setOpen((o) => !o)}
      >
        {trigger}
      </button>
      {open && (
        <MenuCtx.Provider value={{ close: () => setOpen(false) }}>
          <div
            ref={popRef}
            id={id}
            role="menu"
            aria-label={label}
            className={`menu-pop ${align === "start" ? "start" : ""} ${placement === "up" ? "up" : ""}`}
          >
            {header}
            {children}
          </div>
        </MenuCtx.Provider>
      )}
    </div>
  );
}

interface ItemProps {
  children: React.ReactNode;
  icon?: React.ReactNode;
  onSelect?: () => void;
  href?: string;
  danger?: boolean;
  disabled?: boolean;
  hint?: React.ReactNode;
}

export function MenuItem({ children, icon, onSelect, href, danger, disabled, hint }: ItemProps) {
  const { close } = useContext(MenuCtx);
  const cls = `menu-item ${danger ? "danger-text" : ""}`;
  const body = (
    <>
      {icon && <span className="menu-icon">{icon}</span>}
      <span className="grow">{children}</span>
      {hint && <span className="menu-hint">{hint}</span>}
    </>
  );
  if (href && !disabled) {
    return (
      <Link href={href} role="menuitem" className={cls} tabIndex={-1} onClick={close}>
        {body}
      </Link>
    );
  }
  return (
    <button
      type="button"
      role="menuitem"
      className={cls}
      tabIndex={-1}
      disabled={disabled}
      aria-disabled={disabled || undefined}
      onClick={() => {
        close();
        onSelect?.();
      }}
    >
      {body}
    </button>
  );
}

export function MenuSeparator() {
  return <div className="menu-sep" role="separator" />;
}

export function MenuLabel({ children }: { children: React.ReactNode }) {
  return <div className="menu-label">{children}</div>;
}
