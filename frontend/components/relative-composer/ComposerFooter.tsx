"use client";

import { useEffect, useId, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import type { ComposerPreview } from "@/lib/composer";
import Button, { useSpinner } from "@/components/ui/Button";

export interface ComposerFooterProps {
  preview: ComposerPreview;
  proposing: boolean;
  phone: boolean;
  submitting: boolean;
  /** The save waits to be sent again: "Batal" still asks (and "Buang" stops it). */
  retrying?: boolean;
  /** A server refusal in the alert's words: it replaces the sentence until a field changes (DECISIONS §12.16). */
  refusal: string | null;
  /** Nothing to send (Orang tua with both parents recorded): "Batal" alone. */
  cancelOnly?: boolean;
  onCancel: () => void;
  onSeePlans: () => void;
  onSubmit: () => void;
}

const LIVE_MS = 300;

/** The composer's sticky footer (kit `composerFooter`, DECISIONS §12.8): the preview sentence over "Batal" and the submit. */
export default function ComposerFooter({ preview, proposing, phone, submitting, retrying = false, refusal, cancelOnly = false, onCancel, onSeePlans, onSubmit }: ComposerFooterProps) {
  const { t } = useI18n();
  const uid = useId();
  const lineId = `${uid}-line`;
  const whyId = `${uid}-why`;
  const spin = useSpinner(submitting);

  const sentence = preview.sentence ? (proposing ? `${preview.sentence} · ${t("composer.willReview")}` : preview.sentence) : "";
  const text = refusal ?? (sentence || t("composer.hint"));
  const hint = !refusal && !sentence;

  // The visible line follows every key; screen readers hear it once typing stops.
  const [spoken, setSpoken] = useState(text);
  useEffect(() => {
    const id = setTimeout(() => setSpoken(text), LIVE_MS);
    return () => clearTimeout(id);
  }, [text]);

  // "⌘ + Enter" on a Mac, read after mounting so the server and the first paint agree.
  const [mac, setMac] = useState(false);
  useEffect(() => {
    setMac(/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent));
  }, []);
  const saveHint = t("composer.saveHint").replace("Ctrl", mac ? "⌘" : "Ctrl");
  const cut = saveHint.indexOf("Enter") + "Enter".length;

  const blocked = !preview.canSubmit || !!refusal;
  const reason = refusal ? null : preview.canSubmit ? null : preview.reason;
  // When the line already says the reason ("Tulis nama ayah atau ibu mereka…"), the button points at the line.
  const reasonInLine = !!reason && reason === preview.sentence;
  const explained = blocked && (!!refusal || !!reason);
  const label = preview.submitLabel;
  const showHint = !phone && !cancelOnly && label.length <= 12;

  return (
    <div className={`rc-foot${phone ? " is-phone" : ""}`}>
      <p id={lineId} className={`rc-line${hint ? " is-hint" : ""}`} aria-live="polite">
        <span aria-hidden>{text}</span>
        <span className="sr-only">{spoken}</span>
      </p>
      <div className="rc-foot-row">
        {!phone && (showHint ? (
          <p className="rc-hint">
            <span>{saveHint.slice(0, cut)}</span>
            <br />
            <span>{saveHint.slice(cut).trim()}</span>
          </p>
        ) : <span className="rc-hint" />)}
        <div className="rc-foot-buttons">
          <Button size={phone ? 56 : 48} onClick={() => (!submitting || retrying) && onCancel()}>{t("common.cancel")}</Button>
          {cancelOnly ? null : preview.limit ? (
            <Button size={phone ? 56 : 48} onClick={onSeePlans}>{t("composer.seePlans")}</Button>
          ) : (
            <button
              type="button"
              data-testid="composer-submit"
              className={`btn btn-filled${phone ? " btn-lg" : ""}`}
              disabled={blocked && !explained}
              aria-disabled={explained || undefined}
              aria-describedby={refusal || reasonInLine ? lineId : reason ? whyId : undefined}
              aria-busy={submitting || undefined}
              onClick={() => !blocked && !submitting && onSubmit()}
            >
              {spin && <LoaderCircle className="spinner" size={16} aria-hidden />}
              {label}
            </button>
          )}
        </div>
      </div>
      {reason && !reasonInLine && !preview.limit && !cancelOnly && <p id={whyId} className="rc-why" aria-hidden>{reason}</p>}
    </div>
  );
}
