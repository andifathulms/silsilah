"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";

export interface SkeletonProps {
  width?: number | string;
  height?: number | string;
  radius?: "sm" | "md" | "lg";
}

const RADIUS = { sm: "var(--r-sm)", md: "var(--r-md)", lg: "var(--r-lg)" };

/** Row 28: one grey bar, as large as the thing it stands for. */
export default function Skeleton({ width = "100%", height = 16, radius = "sm" }: SkeletonProps) {
  return <span className="skeleton" aria-hidden style={{ display: "block", width, height, borderRadius: RADIUS[radius] }} />;
}

/** Wraps a page's or section's skeleton: nothing for the first 300 ms (spec-pages §0.7), then the bars; a screen
 *  reader hears "Memuat…". */
export function SkeletonScreen({ children }: { children: React.ReactNode }) {
  const { t } = useI18n();
  const [late, setLate] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setLate(true), 300);
    return () => clearTimeout(id);
  }, []);
  return (
    <div aria-busy="true">
      <span className="sr-only" role="status">{late ? t("common.loading") : ""}</span>
      {late && children}
    </div>
  );
}
