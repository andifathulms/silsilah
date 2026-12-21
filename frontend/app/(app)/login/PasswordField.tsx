"use client";

import { forwardRef, useState } from "react";
import { CircleAlert } from "lucide-react";
import Button from "@/components/ui/Button";
import { useI18n } from "@/lib/i18n";

export interface PasswordFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: "current-password" | "new-password";
  help?: string;
  /** Replaces `help` and marks the input invalid. */
  error?: string;
  /** Beside the label: "Lupa kata sandi?" on Masuk. */
  labelAction?: React.ReactNode;
}

/** A password input with the text button "Tampilkan" / "Sembunyikan" inside it (05 Appendix 1 #4). */
const PasswordField = forwardRef<HTMLInputElement, PasswordFieldProps>(function PasswordField(
  { id, label, value, onChange, autoComplete, help, error, labelAction },
  ref
) {
  const { t } = useI18n();
  const [shown, setShown] = useState(false);
  const noteId = `${id}-note`;
  return (
    <div className="field is-flush">
      <div className="label-row">
        <label htmlFor={id}>{label}</label>
        {labelAction}
      </div>
      <span className="pw">
        <input
          ref={ref}
          id={id}
          className="input"
          type={shown ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          autoCapitalize="none"
          spellCheck={false}
          aria-describedby={error || help ? noteId : undefined}
          aria-invalid={error ? true : undefined}
        />
        <Button
          variant="text"
          aria-pressed={shown}
          aria-controls={id}
          aria-label={t(shown ? "auth.hideLabel" : "auth.showLabel")}
          onClick={() => setShown((v) => !v)}
        >
          {t(shown ? "auth.hide" : "auth.show")}
        </Button>
      </span>
      {error ? (
        <p className="error" id={noteId}><CircleAlert className="icon" aria-hidden />{error}</p>
      ) : help ? (
        <p className="help" id={noteId}>{help}</p>
      ) : null}
    </div>
  );
});

export default PasswordField;
