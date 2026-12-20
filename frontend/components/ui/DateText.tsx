"use client";

import { day, dayLong } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import type { DatePrecision } from "@/lib/types";

export interface DateTextProps {
  date: string | null;
  precision?: DatePrecision;
  /** "2 November 1965" instead of "2 Nov 1965" (exact dates only). */
  long?: boolean;
}

/** A calendar date as people say it, with the machine date in `dateTime`. Nothing without a date. */
export default function DateText({ date, precision = "exact", long }: DateTextProps) {
  const { locale } = useI18n();
  if (!date) return null;
  const text = long && precision === "exact" ? dayLong(date, locale) : day(date, precision, locale);
  return <time dateTime={precision === "exact" ? date : date.slice(0, 4)}>{text}</time>;
}
