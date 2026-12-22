"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import { useI18n } from "@/lib/i18n";

export interface CodeEntryProps {
  /** The reader has no tree yet: "Punya kode undangan dari kerabat?". */
  first?: boolean;
  /** Without its card (inside the empty state, from 1024 px). */
  bare?: boolean;
}

/** "Punya kode undangan?" on Pohon saya: type the code a relative sent, then on to /join. */
export default function CodeEntry({ first, bare }: CodeEntryProps) {
  const { t } = useI18n();
  const router = useRouter();
  const uid = useId();
  const [code, setCode] = useState("");
  const clean = code.replace(/[^a-z0-9]/gi, "");
  const short = clean.length < 6;

  return (
    <form
      className={`code-entry${bare ? " is-bare" : " card"}`}
      aria-labelledby={`${uid}-title`}
      onSubmit={(e) => {
        e.preventDefault();
        if (!short) router.push(`/join/${clean.toUpperCase()}`);
      }}
    >
      <h2 id={`${uid}-title`} className="code-entry-title">{t(first ? "joincode.titleFirst" : "joincode.title")}</h2>
      {!bare && <p className="code-entry-hint">{t("joincode.hint")}</p>}
      <div className="code-entry-row">
        <Input
          aria-label={t("joincode.label")}
          className={code ? "code" : undefined}
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder={t("joincode.label")}
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
        />
        <Button type="submit" disabled={short} reason={t("joincode.short")}>{t("joincode.go")}</Button>
      </div>
    </form>
  );
}
