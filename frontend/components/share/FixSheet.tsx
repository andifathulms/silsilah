"use client";

import { useState } from "react";
import { Copy, MessageCircle } from "lucide-react";
import { ChipGroup } from "@/components/ui/Chip";
import { useFeedback } from "@/components/ui/Feedback";
import Field, { Textarea } from "@/components/ui/Field";
import { familyTitle } from "@/lib/family-title";
import { useI18n } from "@/lib/i18n";
import { fullName } from "@/lib/people";
import ShareModal from "./ShareModal";
import { useShare } from "./ShareState";

const CHIPS = ["name", "date", "parents", "spouse", "child", "photo", "other"] as const;
type ChipKey = (typeof CHIPS)[number];
const MAX = 500;

/** "Ada yang salah?" (05 Task 20; spec-share §1.9 B): there is no anonymous write, so a visitor's correction goes out
 *  through WhatsApp; a member suggests it in the app, where the proposal rules apply. */
export default function FixSheet() {
  const { t, locale } = useI18n();
  const { toast } = useFeedback();
  const s = useShare();
  const [chips, setChips] = useState<ChipKey[]>([]);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const title = familyTitle(s.summary.tree_name, locale);
  const person = s.selectedId != null ? s.graph.byId.get(s.selectedId) : undefined;
  const name = person ? fullName(person) : title;
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  const url = person ? `${origin}/share/${s.token}?p=${person.id}` : `${origin}/share/${s.token}`;
  // A name that ends in a full stop ("S.Pd.") takes no second one.
  const sub = (s.summary.shared_by ? t("fix.sub", { name, sharer: s.summary.shared_by }) : t("fix.subNoSharer", { name })).replace("..", ".");

  if (s.membership === "member") {
    const href = `/trees/${s.summary.tree_id}${person ? `?p=${person.id}&usul=1` : ""}`;
    return (
      <ShareModal title={t("fix.title")} onClose={s.close} testId="fix-sheet" footer={<a className="btn btn-filled" href={href}>{t("fix.memberBtn")}</a>}>
        <p className="sj-help">{sub}</p>
        <p>{t("fix.member")}</p>
      </ShareModal>
    );
  }

  const message = () => {
    const words = chips.map((c) => t(`fix.chip.${c}`)).join(", ");
    return t("fix.waText", { name, familyTitle: title, chips: words ? ` (${words})` : "", text: text.trim(), url });
  };
  const ready = () => {
    if (text.trim()) return true;
    setError(t("fix.required"));
    return false;
  };
  const copy = async () => {
    if (!ready()) return;
    try {
      await navigator.clipboard.writeText(message());
      toast({ message: t("fix.copied"), tone: "success" });
    } catch {
      window.prompt(t("fix.copy"), message());
    }
  };
  const footer = (
    <>
      <button type="button" className="btn" onClick={() => void copy()}>
        <Copy className="icon" aria-hidden />
        {t("fix.copy")}
      </button>
      <a
        className="btn btn-filled"
        href={`https://wa.me/?text=${encodeURIComponent(message())}`}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(e) => {
          if (!ready()) e.preventDefault();
        }}
      >
        <MessageCircle className="icon" aria-hidden />
        {t("fix.send")}
      </a>
    </>
  );

  return (
    <ShareModal title={t("fix.title")} onClose={s.close} testId="fix-sheet" footer={footer} isDirty={() => !!text.trim()}>
      <p className="sj-help">{sub}</p>
      <ChipGroup<ChipKey>
        label={t("fix.chipsLabel")}
        multiple
        value={chips}
        onChange={setChips}
        options={CHIPS.map((c) => ({ value: c, label: t(`fix.chip.${c}`) }))}
      />
      <Field label={t("fix.label")} error={error ?? undefined} help={error ? undefined : t("fix.counter", { n: text.length })}>
        <Textarea
          rows={4}
          value={text}
          maxLength={MAX}
          required
          onChange={(e) => {
            setText(e.target.value);
            if (error) setError(null);
          }}
        />
      </Field>
      {s.membership === "visitor" && s.summary.allow_join && (
        <p><button type="button" className="btn btn-text" onClick={() => s.open("join")}>{t("fix.joinFirst")}</button></p>
      )}
    </ShareModal>
  );
}
