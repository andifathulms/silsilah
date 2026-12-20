"use client";

import { useId } from "react";
import Link from "next/link";
import { fullName } from "@/lib/people";
import type { Person } from "@/lib/types";
import GenderGlyph from "./GenderGlyph";

export interface PersonRowProps {
  person: Pick<Person, "id" | "name" | "gender" | "title_prefix" | "title_suffix">;
  /** Right-aligned: years, a relation word. */
  meta?: string;
  selected?: boolean;
  onSelect?: (id: number) => void;
  href?: string;
  trailing?: React.ReactNode;
  /** Disabled, with the reason in place of `meta`; the row keeps focus (DECISIONS §12.12). */
  reason?: string;
}

/** Row 17: 56 px; the name takes one line, the full name is the tooltip. */
export default function PersonRow({ person, meta, selected = false, onSelect, href, trailing, reason }: PersonRowProps) {
  const id = useId();
  const name = fullName(person);
  const className = `person-row${selected ? " is-selected" : ""}`;
  const inner = (
    <>
      <GenderGlyph gender={person.gender} />
      <span className="nm">{name}</span>
      {(reason ?? meta) && <span className="meta" id={id} aria-hidden={reason ? true : undefined}>{reason ?? meta}</span>}
      {trailing}
    </>
  );
  if (href && !reason) {
    return <Link href={href} className={className} title={name} aria-current={selected || undefined}>{inner}</Link>;
  }
  return (
    <button
      type="button"
      className={className}
      title={name}
      aria-pressed={onSelect ? selected : undefined}
      aria-disabled={reason ? true : undefined}
      aria-describedby={reason ? id : undefined}
      onClick={() => !reason && onSelect?.(person.id)}
    >
      {inner}
    </button>
  );
}
