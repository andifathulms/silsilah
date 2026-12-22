"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import { ChipGroup } from "@/components/ui/Chip";
import Dialog from "@/components/ui/Dialog";
import Field, { Input } from "@/components/ui/Field";
import RadioCardGroup from "@/components/ui/RadioCard";
import { api } from "@/lib/api";
import { humanizeError } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";

/** Remembered for the card of a tree just made, which enters once back on Pohon saya. */
export const NEW_TREE_KEY = "silsilah_new_tree";

const PREFIXES = ["Keluarga", "Bani", "Trah", "Marga"] as const;
type Start = "saya" | "leluhur";

/** The name as it is sent: trimmed, inner spaces collapsed (TreeSerializer.validate_name does the same). */
export const tidyName = (name: string) => name.trim().replace(/\s+/g, " ");

/** "Buat pohon baru" (spec-pages §1.1): a name with an optional prefix chip, and where the guided start begins. */
export default function CreateTreeDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useI18n();
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [start, setStart] = useState<Start>("saya");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const firstWord = name.trimStart().split(/\s+/)[0] ?? "";
  const prefix = PREFIXES.find((p) => p === firstWord);

  function pick(chip: string) {
    const rest = name.trimStart();
    const next = prefix ? `${chip}${rest.slice(prefix.length)}` : `${chip} ${rest}`;
    setName(next);
    setError(null);
    requestAnimationFrame(() => {
      const el = input.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(next.length, next.length);
    });
  }

  async function submit() {
    const clean = tidyName(name);
    if (!clean) {
      setError(t("home.create.empty"));
      input.current?.focus();
      return;
    }
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const tree = await api.createTree(clean);
      try {
        window.sessionStorage.setItem(NEW_TREE_KEY, String(tree.id));
      } catch {
        /* storage blocked: the card simply does not enter */
      }
      router.push(`/trees/${tree.id}?mulai=${start}`);
    } catch (err) {
      setError(humanizeError(err, t));
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t("home.create.title")}
      width={560}
      isDirty={() => !!name.trim() && !busy}
      footer={
        <>
          <Button onClick={onClose}>{t("common.cancel")}</Button>
          <Button variant="filled" loading={busy} onClick={submit}>{t("home.create.submit")}</Button>
        </>
      }
    >
      <form
        className="create-tree"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <p className="create-tree-sub">{t("home.create.sub")}</p>
        <ChipGroup
          label={t("home.create.prefix")}
          options={PREFIXES.map((p) => ({ value: p, label: p }))}
          value={prefix ? [prefix] : []}
          onChange={(v) => v[0] && pick(v[0])}
        />
        <Field label={t("home.create.name")} help={t("home.create.help")} error={error ?? undefined}>
          <Input
            ref={input}
            data-autofocus
            value={name}
            maxLength={200}
            autoComplete="off"
            placeholder={t("home.create.placeholder")}
            onChange={(e) => {
              setName(e.target.value);
              setError(null);
            }}
          />
        </Field>
        <RadioCardGroup<Start>
          label={t("home.create.start")}
          name="mulai"
          value={start}
          onChange={setStart}
          options={[
            { value: "saya", title: t("home.create.self"), text: t("home.create.selfText") },
            { value: "leluhur", title: t("home.create.ancestor"), text: t("home.create.ancestorText") },
          ]}
        />
      </form>
    </Dialog>
  );
}
