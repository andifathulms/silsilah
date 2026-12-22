"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import Dialog from "@/components/ui/Dialog";
import Field, { Textarea } from "@/components/ui/Field";
import { staff } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { staffError } from "./ui";

const MIN = 5;

/** "Buka untuk bantuan" (Staf frame 2): a reason of 5 characters or more opens a 30-minute, Pembaca-level session
 *  (staff.openSupport, logged), then the tree. */
export default function SupportDialog({ tree, open, onClose }: { tree: { id: number; name: string }; open: boolean; onClose: () => void }) {
  const { t } = useI18n();
  const router = useRouter();
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setReason("");
      setError("");
      setBusy(false);
    }
  }, [open]);

  const short = reason.trim().length < MIN;

  async function submit() {
    if (short) return;
    setBusy(true);
    setError("");
    try {
      await staff.openSupport(tree.id, reason.trim());
      router.push(`/staf/bantuan/${tree.id}`);
    } catch (e) {
      setError(staffError(e, t));
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Buka untuk bantuan"
      width={440}
      footer={
        <>
          <Button onClick={onClose}>Batal</Button>
          <Button variant="filled" loading={busy} disabled={short} reason={short ? "Tulis alasannya, minimal 5 huruf." : undefined} onClick={submit}>
            Buka sesi
          </Button>
        </>
      }
    >
      <div className="bo-form">
        <p>{tree.name}</p>
        <Field label="Alasan" error={error || undefined}>
          <Textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="mis. Pemilik minta dibantu memperbaiki urutan anak."
            maxLength={300}
          />
        </Field>
        <p className="bo-small">Sesi 30 menit, tampilan Pembaca. Tercatat di log.</p>
      </div>
    </Dialog>
  );
}
