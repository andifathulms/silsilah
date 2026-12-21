"use client";

import { useId, useRef } from "react";
import { Check } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import GenderGlyph from "./GenderGlyph";

export type GenderValue = "male" | "female" | "";

export interface GenderChoiceProps {
  value: GenderValue;
  onChange: (v: GenderValue) => void;
  /** Default "Jenis kelamin". */
  label?: string;
  /** Rows of several names: the label is only spoken (`aria-label`). */
  hideLabel?: boolean;
  autoFocus?: boolean;
}

const ORDER: GenderValue[] = ["male", "female", ""];

/** DECISIONS §3.6, §11.10: two shape buttons, "Laki-laki" (square) and "Perempuan" (circle), and the text option
 *  "Belum tahu". A radio group with one tab stop; tapping the chosen option never clears it. */
export default function GenderChoice({ value, onChange, label, hideLabel = false, autoFocus = false }: GenderChoiceProps) {
  const { t } = useI18n();
  const labelId = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const name = label ?? t("composer.gender");
  const current = Math.max(0, ORDER.indexOf(value));

  function choose(v: GenderValue) {
    if (v !== value) onChange(v);
  }

  function onKeyDown(e: React.KeyboardEvent, i: number) {
    let next = -1;
    if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (i + ORDER.length - 1) % ORDER.length;
    else if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (i + 1) % ORDER.length;
    else if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      choose(ORDER[i]);
      return;
    }
    if (next < 0) return;
    e.preventDefault();
    refs.current[next]?.focus();
    choose(ORDER[next]);
  }

  return (
    <div
      className="gender-choice"
      role="radiogroup"
      aria-labelledby={hideLabel ? undefined : labelId}
      aria-label={hideLabel ? name : undefined}
    >
      {!hideLabel && <span className="gender-choice-label" id={labelId}>{name}</span>}
      <div className="gender-choice-row">
        {ORDER.map((g, i) => {
          const on = g === value;
          const words = g === "male" ? t("gender.male") : g === "female" ? t("gender.female") : t("gender.unknown");
          return (
            <button
              key={g || "unknown"}
              ref={(el) => {
                refs.current[i] = el;
              }}
              type="button"
              role="radio"
              aria-checked={on}
              tabIndex={i === current ? 0 : -1}
              autoFocus={autoFocus && i === current}
              className={g ? "gender-opt" : "gender-opt is-text"}
              onClick={() => choose(g)}
              onKeyDown={(e) => onKeyDown(e, i)}
            >
              {g ? (
                <>
                  <GenderGlyph gender={g} />
                  <span>{words}</span>
                  {on && <Check className="icon" aria-hidden />}
                </>
              ) : (
                <>
                  {on && <Check className="icon" aria-hidden />}
                  <span>{words}</span>
                </>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
