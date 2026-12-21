"use client";

import { useEffect, useState } from "react";
import { Search } from "lucide-react";

export interface SearchFieldProps {
  /** "Cari nama…" (DECISIONS §11.16). */
  placeholder: string;
  /** Show the shortcut, "⌘K" or "Ctrl K". */
  kbd?: boolean;
  onOpen: () => void;
  /** 240 wide instead of 320 (the top bar's first fit step). */
  narrow?: boolean;
}

/** Row 27: looks like a field, opens the people search. */
export default function SearchField({ placeholder, kbd, onOpen, narrow }: SearchFieldProps) {
  const [key, setKey] = useState<string | null>(null);
  useEffect(() => {
    if (!kbd) return;
    const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
    setKey(/mac|iphone|ipad/i.test(nav.userAgentData?.platform ?? navigator.platform) ? "⌘K" : "Ctrl K");
  }, [kbd]);
  return (
    <button
      type="button"
      className="search-field"
      data-testid="search"
      data-narrow={narrow || undefined}
      aria-label={placeholder.replace(/…$/, "")}
      onClick={onOpen}
    >
      <Search size={20} aria-hidden />
      <span>{placeholder}</span>
      {kbd && key && <kbd aria-hidden data-key={key} />}
    </button>
  );
}
