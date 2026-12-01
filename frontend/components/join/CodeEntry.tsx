"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound } from "lucide-react";
import { useI18n } from "@/lib/i18n";

/** "Punya kode undangan?": type the code the family admin sent. */
export default function CodeEntry({ compact }: { compact?: boolean }) {
  const { t } = useI18n();
  const router = useRouter();
  const uid = useId();
  const [code, setCode] = useState("");
  const clean = code.replace(/[^a-z0-9]/gi, "");

  return (
    <form
      className={`code-entry${compact ? " compact" : ""}`}
      onSubmit={(e) => {
        e.preventDefault();
        if (clean.length >= 6) router.push(`/join/${clean.toUpperCase()}`);
      }}
    >
      <label htmlFor={`${uid}-code`} className="code-entry-label">
        <KeyRound size={16} aria-hidden /> {t("joincode.title")}
      </label>
      {!compact && <p className="muted text-sm mt-0">{t("joincode.hint")}</p>}
      <div className="row">
        <input
          id={`${uid}-code`}
          className="code-entry-input"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="DARMO-7K4PQ9"
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          inputMode="text"
        />
        <button type="submit" className="primary" disabled={clean.length < 6}>{t("joincode.go")}</button>
      </div>
    </form>
  );
}
