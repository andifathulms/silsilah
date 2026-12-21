"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown, CircleAlert, Clock } from "lucide-react";
import { MONTHS, day, dayLong, isoDate, parseDateInput, parseMonth, todayIso } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import type { DatePrecision } from "@/lib/types";
import Popover from "./Popover";

export interface DateValue {
  date: string | null;
  precision: DatePrecision;
}

export interface DateInputProps {
  label: string;
  value: DateValue;
  onChange: (v: DateValue) => void;
  /** The year Up and Down start from in an empty year field. Default: this year − 40. */
  hintYear?: number;
  /** Wins over every line under the field. */
  error?: string;
  id?: string;
  /** Called when the field starts or stops blocking the save. */
  onValidity?: (ok: boolean) => void;
  /** Offer "Tidak diketahui". Default true. */
  allowUnknown?: boolean;
  /** With no date yet, start on "Tidak diketahui" (spec-editor §4.5: an empty save is honest). */
  startUnknown?: boolean;
}

type Chip = DatePrecision | "none";
interface Parts {
  d: string;
  m: number | null;
  y: string;
  chip: Chip;
}

const CHIPS: Chip[] = ["exact", "about", "before", "after", "year", "none"];
const EMPTY: DateValue = { date: null, precision: "exact" };
const key = (v: DateValue) => `${v.date ?? ""}|${v.precision}`;
const digits = (s: string) => s.replace(/\D/g, "");

/** The segments a stored value fills: a year-like date only fills the year (spec-editor §6.2). */
function partsOf(v: DateValue): Parts {
  const m = v.date ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(v.date) : null;
  if (!m) return { d: "", m: null, y: "", chip: "exact" };
  if (v.precision !== "exact" && m[2] === "01" && m[3] === "01") return { d: "", m: null, y: m[1], chip: v.precision };
  return { d: String(Number(m[3])), m: Number(m[2]), y: m[1], chip: v.precision };
}

type Line =
  | { kind: "error"; key: string }
  | { kind: "note"; key: string }
  | { kind: "preview"; date: string; precision: DatePrecision }
  | null;

interface Outcome {
  /** What the field stores now; null when it blocks the save. */
  value: DateValue | null;
  line: Line;
  /** The line waits until focus leaves the control. */
  late?: boolean;
}

/** Spec-editor §6.2 and phase 04 Task 9: what a state of the segments stores, and what the line under it says. */
function outcome(p: Parts): Outcome {
  if (p.chip === "none") return { value: EMPTY, line: null };
  const hasD = p.d !== "";
  const hasM = p.m !== null;
  if (!hasD && !hasM && p.y === "") return { value: EMPTY, line: null };
  if (p.y.length !== 4) {
    if (p.y === "") return { value: null, line: { kind: "error", key: "dateinput.needYear" }, late: true };
    return { value: null, line: { kind: "error", key: "dateinput.year4" }, late: true };
  }
  const year = Number(p.y);
  if (p.chip === "year" || (!hasD && !hasM)) {
    const date = isoDate(year, 1, 1);
    if (!date) return { value: null, line: { kind: "error", key: "dateinput.year4" }, late: true };
    const precision: DatePrecision = p.chip === "exact" ? "year" : p.chip;
    return { value: { date, precision }, line: { kind: "preview", date, precision } };
  }
  if (!hasD || !hasM) return { value: null, line: { kind: "error", key: "dateinput.needDay" }, late: true };
  const date = isoDate(year, p.m!, Number(p.d));
  if (!date) return { value: null, line: { kind: "error", key: "dateinput.notReal" } };
  return { value: { date, precision: p.chip }, line: { kind: "preview", date, precision: p.chip } };
}

/** A date with honest precision (spec-editor §6.2, CONTRACTS §5.1): day, month and year segments plus the
 *  precision chips. Never stores "exact" with a day or month nobody typed. */
export default function DateInput({ label, value, onChange, hintYear, error, id, onValidity, allowUnknown = true, startUnknown = false }: DateInputProps) {
  const { t, locale } = useI18n();
  const auto = useId();
  const base = id ?? auto;
  const labelId = `${base}-label`;
  const lineId = `${base}-line`;
  const [parts, setParts] = useState<Parts>(() =>
    startUnknown && allowUnknown && !value.date ? { ...partsOf(value), chip: "none" } : partsOf(value)
  );
  const [left, setLeft] = useState(false);
  const [asYear, setAsYear] = useState(false);
  const [monthOpen, setMonthOpen] = useState(false);
  const emitted = useRef(key(value));
  const valid = useRef(true);
  const wrap = useRef<HTMLDivElement>(null);
  const dayRef = useRef<HTMLInputElement>(null);
  const monthRef = useRef<HTMLButtonElement>(null);
  const yearRef = useRef<HTMLInputElement>(null);
  const chipRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const typed = useRef<{ text: string; at: number }>({ text: "", at: 0 });
  const onChangeRef = useRef(onChange);
  const onValidityRef = useRef(onValidity);
  useEffect(() => {
    onChangeRef.current = onChange;
    onValidityRef.current = onValidity;
  });

  // A new value from outside (not the one this field just emitted) fills the segments again.
  const outside = key(value);
  useEffect(() => {
    if (outside === emitted.current) return;
    emitted.current = outside;
    setParts(partsOf(value));
    setAsYear(false);
    setLeft(false);
  }, [outside]);

  const result = outcome(parts);
  useEffect(() => {
    const ok = result.value !== null;
    if (ok !== valid.current) {
      valid.current = ok;
      onValidityRef.current?.(ok);
    }
    if (result.value && key(result.value) !== emitted.current) {
      emitted.current = key(result.value);
      onChangeRef.current(result.value);
    }
  }, [result.value?.date, result.value?.precision, result.value === null]);

  const chips = CHIPS.filter((c) => c !== "none" || allowUnknown);
  const chipWord = (c: Chip) => t(`dateinput.p.${c}`);
  const update = (next: Partial<Parts>) => {
    setParts((p) => ({ ...p, ...next }));
    if (next.chip !== undefined || next.y !== undefined || next.d !== undefined || next.m !== undefined) setAsYear(false);
  };

  /** Leaving the whole control: a lone year under "Pasti" becomes "Hanya tahun", and late lines show. */
  function onBlur(e: React.FocusEvent) {
    const to = e.relatedTarget as Node | null;
    if (to && wrap.current?.contains(to)) return;
    if (monthOpen) return;
    setLeft(true);
    if (parts.chip === "exact" && parts.y.length === 4 && parts.d === "" && parts.m === null) {
      setParts((p) => ({ ...p, chip: "year" }));
      setAsYear(true);
    }
  }

  function onPaste(e: React.ClipboardEvent) {
    const text = e.clipboardData.getData("text");
    const got = parseDateInput(text);
    if (!got || !got.date) return; // anything else pastes as text
    e.preventDefault();
    const yearOnly = /^\D*\d{4}\s*$/.test(text.trim());
    const [y, m, d] = got.date.split("-");
    if (yearOnly) update({ y, chip: got.precision });
    else update({ d: String(Number(d)), m: Number(m), y, chip: got.precision });
  }

  function onDayChange(e: React.ChangeEvent<HTMLInputElement>) {
    const d = digits(e.target.value).slice(0, 2);
    update({ d });
    if (d.length === 2) monthRef.current?.focus({ preventScroll: true });
  }
  function onDayKey(e: React.KeyboardEvent<HTMLInputElement>) {
    if ([" ", "/", "-", "."].includes(e.key)) {
      e.preventDefault();
      if (parts.d) monthRef.current?.focus({ preventScroll: true });
    }
  }

  function chooseMonth(m: number) {
    update({ m });
    setMonthOpen(false);
    requestAnimationFrame(() => yearRef.current?.focus({ preventScroll: true }));
  }
  function onMonthKey(e: React.KeyboardEvent<HTMLButtonElement>) {
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      const step = e.key === "ArrowUp" ? -1 : 1;
      const m = parts.m === null ? (step > 0 ? 1 : 12) : ((parts.m - 1 + step + 12) % 12) + 1;
      update({ m });
      return;
    }
    if (e.key === "Backspace") {
      e.preventDefault();
      if (parts.m === null) dayRef.current?.focus({ preventScroll: true });
      else update({ m: null });
      return;
    }
    if ([" ", "/", "-", "."].includes(e.key) && parts.m !== null) {
      e.preventDefault();
      yearRef.current?.focus({ preventScroll: true });
      return;
    }
    if (e.key.length !== 1 || !/[\p{L}\d]/u.test(e.key) || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    const now = Date.now();
    const text = (now - typed.current.at < 800 ? typed.current.text : "") + e.key;
    typed.current = { text, at: now };
    const m = parseMonth(text);
    if (m !== null) update({ m });
    // Two digits, or a digit that no second digit can extend, finish the month.
    if (/^\d+$/.test(text) && m !== null && (text.length === 2 || Number(text) > 1)) yearRef.current?.focus({ preventScroll: true });
  }

  function onYearChange(e: React.ChangeEvent<HTMLInputElement>) {
    update({ y: digits(e.target.value).slice(0, 4) });
  }
  function onYearKey(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      const start = hintYear ?? new Date().getFullYear() - 40;
      const step = e.key === "ArrowUp" ? 1 : -1;
      const y = parts.y.length === 4 ? Number(parts.y) + step : start;
      update({ y: String(Math.min(9999, Math.max(1000, y))) });
    } else if (e.key === "Backspace" && parts.y === "") {
      e.preventDefault();
      monthRef.current?.focus({ preventScroll: true });
    }
  }
  function onChipKey(e: React.KeyboardEvent, i: number) {
    let next = -1;
    if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (i + chips.length - 1) % chips.length;
    else if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (i + 1) % chips.length;
    if (next < 0) return;
    e.preventDefault();
    chipRefs.current[next]?.focus();
    update({ chip: chips[next] });
  }

  // The line under the field: the error, else the note, else the preview.
  const today = todayIso();
  let line: React.ReactNode = null;
  let invalid = false;
  if (error) {
    invalid = true;
    line = (
      <span className="date-line is-error"><CircleAlert className="icon" aria-hidden />{error}</span>
    );
  } else if (result.line?.kind === "error" && (!result.late || left)) {
    invalid = true;
    line = (
      <span className="date-line is-error"><CircleAlert className="icon" aria-hidden />{t(result.line.key)}</span>
    );
  } else if (result.line?.kind === "preview") {
    const { date, precision } = result.line;
    const spoken = precision === "exact" ? dayLong(date, locale) : day(date, precision, locale);
    const future = precision === "year" ? date.slice(0, 4) > today.slice(0, 4) : date > today;
    line = (
      <>
        {asYear ? (
          <span className="date-line">{t("dateinput.savedAsYear")}</span>
        ) : (
          <span className="date-line">{t("dateinput.preview", { date: spoken, precision: chipWord(precision) })}</span>
        )}
        {future && (
          <span className="date-line is-future"><Clock className="icon" aria-hidden />{t("dateinput.future")}</span>
        )}
      </>
    );
  }

  const noDayMonth = parts.chip === "year" || parts.chip === "none";
  const noYear = parts.chip === "none";
  const describedBy = line ? lineId : undefined;
  const monthName = parts.m ? MONTHS[locale].long[parts.m - 1] : null;

  return (
    <div className="date-input" ref={wrap} onBlur={onBlur}>
      <span className="date-label" id={labelId}>{label}</span>
      <div className="date-segments" role="group" aria-labelledby={labelId} aria-describedby={describedBy}>
        <input
          ref={dayRef}
          id={`${base}-day`}
          className="input date-day"
          inputMode="numeric"
          maxLength={2}
          autoComplete="off"
          placeholder={t("dateinput.dayShort")}
          aria-label={t("dateinput.day")}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          disabled={noDayMonth}
          value={parts.d}
          onChange={onDayChange}
          onKeyDown={onDayKey}
          onPaste={onPaste}
        />
        <button
          ref={monthRef}
          type="button"
          className={`input date-month${monthName ? "" : " is-empty"}`}
          aria-haspopup="dialog"
          aria-expanded={monthOpen}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          disabled={noDayMonth}
          onClick={() => setMonthOpen(true)}
          onKeyDown={onMonthKey}
          onPaste={onPaste}
        >
          <span>{monthName ?? t("dateinput.month")}</span>
          {monthName && <span className="sr-only">, {t("dateinput.month")}</span>}
          <ChevronDown className="icon" aria-hidden />
        </button>
        <input
          ref={yearRef}
          id={`${base}-year`}
          className="input date-year"
          inputMode="numeric"
          maxLength={4}
          autoComplete="off"
          placeholder={t("dateinput.year")}
          aria-label={t("dateinput.year")}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          disabled={noYear}
          value={parts.y}
          onChange={onYearChange}
          onKeyDown={onYearKey}
          onPaste={onPaste}
        />
      </div>
      <div className="chip-group date-chips" role="radiogroup" aria-label={t("dateinput.precision")}>
        {chips.map((c, i) => {
          const on = c === parts.chip;
          return (
            <button
              key={c}
              ref={(el) => {
                chipRefs.current[i] = el;
              }}
              type="button"
              role="radio"
              aria-checked={on}
              tabIndex={on ? 0 : -1}
              className="chip-hit"
              onClick={() => update({ chip: c })}
              onKeyDown={(e) => onChipKey(e, i)}
            >
              <span className="chip">
                {on && <Check className="icon" aria-hidden />}
                {chipWord(c)}
              </span>
            </button>
          );
        })}
      </div>
      {line && <p className="date-note" id={lineId}>{line}</p>}
      <Popover open={monthOpen} onClose={() => setMonthOpen(false)} anchorRef={monthRef} title={t("dateinput.month")} width={360}>
        <MonthGrid current={parts.m} names={MONTHS[locale].long} onChoose={chooseMonth} />
      </Popover>
    </div>
  );
}

/** 3 x 4 month names; arrows move, Enter chooses, Escape closes (the popover's layer). */
function MonthGrid({ current, names, onChoose }: { current: number | null; names: string[]; onChoose: (m: number) => void }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  // The popover shows itself a frame after it mounts: focus the current month then.
  useEffect(() => {
    const id = requestAnimationFrame(() => refs.current[current ? current - 1 : 0]?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(id);
  }, []);
  function onKeyDown(e: React.KeyboardEvent, i: number) {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : e.key === "ArrowDown" ? 3 : e.key === "ArrowUp" ? -3 : 0;
    if (!step) return;
    e.preventDefault();
    const next = i + step;
    if (next >= 0 && next < 12) refs.current[next]?.focus();
  }
  return (
    <div className="month-grid">
      {names.map((name, i) => {
        const on = current === i + 1;
        return (
          <button
            key={name}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            className="month-cell"
            aria-pressed={on}
            data-autofocus={on || (current === null && i === 0) ? "" : undefined}
            onClick={() => onChoose(i + 1)}
            onKeyDown={(e) => onKeyDown(e, i)}
          >
            {on && <Check className="icon" aria-hidden />}
            {name}
          </button>
        );
      })}
    </div>
  );
}
