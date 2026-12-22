"use client";

import { createContext, useContext, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { pushLayer } from "@/lib/layers";
import { MQ } from "@/lib/breakpoints";
import { useMediaQuery } from "@/lib/useMediaQuery";
import { DUR } from "@/lib/motion";
import Dialog from "./Dialog";
import { useExit } from "./useExit";

/**
 * Row 15. Arrow keys move between items; Escape, Back or a click outside closes and focus returns to the trigger.
 * Below 760 px the same items open as their own sheet.
 */
const MenuCtx = createContext<{ close: () => void }>({ close: () => {} });

export interface MenuProps {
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
  /** Controls that are not menu items (a segmented "Tema", "Keluar"), drawn after the items, outside `role="menu"`. */
  footer?: React.ReactNode;
  /** `data-testid` of the trigger. */
  testId?: string;
  /** The trigger's own text names it (a visible name plus hidden words): no `aria-label` on the button, so the
   *  name a screen reader hears is the text a sighted reader sees (WCAG 2.5.3). `label` still names the menu. */
  namedByTrigger?: boolean;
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
  footer,
  testId,
  namedByTrigger,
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
  const wide = useMediaQuery(MQ.tablet);
  const exit = useExit(open && wide, DUR.exit * 0.75);

  const items = () =>
    Array.from(popRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"]), [role="menuitemradio"]:not([aria-disabled="true"])') ?? []);

  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    if (wide) document.addEventListener("mousedown", onDown);
    // Focus the first item when opened.
    const frame = requestAnimationFrame(() => items()[0]?.focus());
    // On phones the Dialog around the items is the layer.
    const pop = wide
      ? pushLayer(() => {
          setOpen(false);
          btnRef.current?.focus();
        })
      : undefined;
    return () => {
      document.removeEventListener("mousedown", onDown);
      cancelAnimationFrame(frame);
      pop?.();
    };
  }, [open, wide]);

  function onKeyDown(e: React.KeyboardEvent) {
    if (!open) return;
    if ((e.target as HTMLElement).closest(".menu-foot")) return;
    const list = items();
    const idx = list.indexOf(document.activeElement as HTMLElement);
    if (e.key === "ArrowDown") {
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
    } else if (e.key === "Tab" && !footer) {
      setOpen(false);
    }
  }

  return (
    <div
      className="menu-root"
      ref={rootRef}
      onKeyDown={onKeyDown}
      onBlur={(e) => {
        // With a footer, Tab moves on into it; leaving the menu altogether closes it.
        if (footer && wide && open && e.relatedTarget && !rootRef.current?.contains(e.relatedTarget as Node)) setOpen(false);
      }}
    >
      <button
        ref={btnRef}
        type="button"
        className={triggerClassName}
        data-testid={testId}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-label={namedByTrigger ? undefined : label}
        title={title ?? label}
        onClick={() => setOpen((o) => !o)}
      >
        {trigger}
      </button>
      <MenuCtx.Provider value={{ close: () => setOpen(false) }}>
        {wide ? (
          exit.mounted && (
            footer ? (
              <div
                inert={exit.leaving}
                className={`menu float has-foot${align === "start" ? " is-start" : ""}${placement === "up" ? " is-up" : ""}${exit.leaving ? " is-leaving" : ""}`}
              >
                <div ref={popRef} id={id} role="menu" aria-label={label}>
                  {header}
                  {children}
                </div>
                <div className="menu-foot">{footer}</div>
              </div>
            ) : (
              <div
                ref={popRef}
                inert={exit.leaving}
                id={id}
                role="menu"
                aria-label={label}
                className={`menu float${align === "start" ? " is-start" : ""}${placement === "up" ? " is-up" : ""}${exit.leaving ? " is-leaving" : ""}`}
              >
                {header}
                {children}
              </div>
            )
          )
        ) : (
          <Dialog open={open} onClose={() => setOpen(false)} title={label} auto>
            <div ref={popRef} id={id} role="menu" aria-label={label}>
              {header}
              {children}
            </div>
            {footer && <div className="menu-foot">{footer}</div>}
          </Dialog>
        )}
      </MenuCtx.Provider>
    </div>
  );
}

export interface MenuItemProps {
  children: React.ReactNode;
  icon?: React.ReactNode;
  onSelect?: () => void;
  href?: string;
  danger?: boolean;
  disabled?: boolean;
  hint?: React.ReactNode;
  testId?: string;
  /** One of a set of choices (a view): `menuitemradio`, checked or not. */
  checked?: boolean;
}

export function MenuItem({ children, icon, onSelect, href, danger, disabled, hint, testId, checked }: MenuItemProps) {
  const { close } = useContext(MenuCtx);
  const cls = `menu-row${danger ? " is-danger" : ""}`;
  const body = (
    <>
      {icon}
      <span className="menu-words">{children}</span>
      {hint && <span className="menu-hint">{hint}</span>}
    </>
  );
  if (href && !disabled) {
    return (
      <Link href={href} role="menuitem" className={cls} tabIndex={-1} onClick={close} data-testid={testId}>
        {body}
      </Link>
    );
  }
  return (
    <button
      type="button"
      role={checked === undefined ? "menuitem" : "menuitemradio"}
      aria-checked={checked}
      className={cls}
      tabIndex={-1}
      data-testid={testId}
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
  return <div className="menu-rule" role="separator" />;
}

export function MenuLabel({ children }: { children: React.ReactNode }) {
  return <div className="menu-caption">{children}</div>;
}
