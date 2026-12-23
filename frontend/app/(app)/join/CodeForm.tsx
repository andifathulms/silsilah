"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Info } from "lucide-react";
import Button from "@/components/ui/Button";
import Field, { Input } from "@/components/ui/Field";
import { api, ApiError } from "@/lib/api";
import { isAuthenticated } from "@/lib/auth";
import { humanizeError } from "@/lib/errors";
import { dayLong } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import type { JoinSummary } from "@/lib/types";

/** Why a code did not lead anywhere: the server's lookup (page.tsx) or this form's own. */
export type CodeProblem = "unknown" | "tooMany" | "failed" | "expired";

/** Letters and digits of a code, without the "-". */
const bare = (s: string) => s.replace(/-/g, "");
/** The "-" in front of the last six characters, as `display_code` (trees/models.py) writes it. */
const withDash = (s: string) => {
  const b = bare(s);
  return b.length > 6 ? `${b.slice(0, -6)}-${b.slice(-6)}` : b;
};

/**
 * Typing an invite code (board Gabung frames 1, 8, 10; spec-share §3.1). A wrong, expired or used-up code is an outcome
 * in the calm info block, never a field error.
 */
export default function CodeForm({ initialCode = "", initialProblem = null, expiresAt = null }: {
  initialCode?: string;
  initialProblem?: CodeProblem | null;
  /** With `initialProblem` "expired": until when the code worked. */
  expiresAt?: string | null;
}) {
  const router = useRouter();
  const { t, locale } = useI18n();
  const input = useRef<HTMLInputElement>(null);
  const [code, setCode] = useState(() => withDash(initialCode.toUpperCase().replace(/[^A-Z0-9-]/g, "")));
  const problemText = (p: CodeProblem | null, until: string | null) =>
    p === "unknown" ? t("joinflow.unknown")
      : p === "tooMany" ? t("joinflow.tooMany")
        : p === "expired" ? (until ? t("joinflow.expiredOn", { date: dayLong(until, locale) }) : t("error.code_expired"))
          : p === "failed" ? t("error.unknown")
            : null;
  const [outcome, setOutcome] = useState<string | null>(() => problemText(initialProblem, expiresAt));
  const [locked, setLocked] = useState(initialProblem === "tooMany");
  const [busy, setBusy] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => setSignedIn(isAuthenticated()), []);

  function change(e: React.ChangeEvent<HTMLInputElement>) {
    const el = e.target;
    const next = el.value.toUpperCase().replace(/[^A-Z0-9-]/g, "");
    const deleting = next.length < code.length;
    const atEnd = el.selectionStart == null || el.selectionStart >= el.value.length;
    // A code is 7 to 11 characters: the "-" comes once all eleven are there, never while the caret is inside the text
    // and never on a deletion (blur adds it from seven on).
    setCode(!deleting && atEnd && bare(next).length >= 11 ? withDash(next) : next);
    setOutcome(null);
  }

  function blur() {
    if (bare(code).length >= 7) setCode(withDash(code));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const plain = bare(code);
    if (busy || locked || plain.length < 6) return;
    setBusy(true);
    setOutcome(null);
    let summary: JoinSummary | null = null;
    try {
      summary = await api.joinSummary(plain);
    } catch (err) {
      setBusy(false);
      if (err instanceof ApiError && err.status === 404) setOutcome(t("joinflow.unknown"));
      else if (err instanceof ApiError && err.status === 429) {
        setOutcome(t("joinflow.tooMany"));
        setLocked(true);
      } else setOutcome(humanizeError(err, t));
      input.current?.select();
      return;
    }
    if (summary.usable) {
      router.push(`/join/${plain}`);
      return;
    }
    setBusy(false);
    setOutcome(
      summary.problem === "expired" ? problemText("expired", summary.expires_at)
        : summary.problem === "revoked" ? t("error.code_revoked")
          : t("error.code_used_up")
    );
    input.current?.select();
  }

  const short = bare(code).length < 6;
  return (
    <main className="flow">
      <div className="flow-head">
        <h1 className="h1">{t("joinflow.title")}</h1>
        <p>{t("joinflow.lead")}</p>
      </div>
      <form className="join-form" noValidate onSubmit={submit}>
        <Field label={t("joinflow.code")} help={t("joinflow.codeHint")} id="join-code">
          <Input
            ref={input}
            className="code code-input"
            value={code}
            onChange={change}
            onBlur={blur}
            autoCapitalize="characters"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="go"
          />
        </Field>
        {outcome && (
          <div className="outcome" role="status">
            <Info size={20} aria-hidden />
            <div><p>{outcome}</p></div>
          </div>
        )}
        <Button
          variant="filled"
          size={56}
          fullWidth
          type="submit"
          loading={busy}
          disabled={short || locked}
          reason={locked ? t("joinflow.tooManyShort") : short ? t("joinflow.incomplete") : undefined}
        >
          {t("joinflow.next")}
        </Button>
      </form>
      <p className="join-note">{t("joinflow.noCode")}</p>
      <div className="field-links">
        {signedIn ? (
          <Button variant="text" href="/trees">{t("joinflow.trees")}</Button>
        ) : (
          <Button variant="text" href={locale === "en" ? "/en" : "/"}>{t("joinflow.home")}</Button>
        )}
      </div>
    </main>
  );
}
