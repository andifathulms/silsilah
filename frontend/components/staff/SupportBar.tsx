"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye } from "lucide-react";
import NoticeRow from "@/components/ui/NoticeRow";
import { useFeedback } from "@/components/ui/Feedback";
import { staff, type StaffSupportView } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { n } from "@/lib/staff-format";
import { staffError } from "./ui";

/** "sisa 28 menit", rounded up; under a minute "sisa kurang dari 1 menit". */
function left(expiresAt: string | null, now: number): string {
  if (!expiresAt) return "";
  const ms = Date.parse(expiresAt) - now;
  if (ms < 60_000) return "sisa kurang dari 1 menit";
  return `sisa ${Math.ceil(ms / 60_000)} menit`;
}

/** The support view's two rows (Staf frame 3): what this session is and how long it lasts, with "Akhiri sesi"; then
 *  why it was opened and what is shown. A superadmin's full view says so instead, without a clock. */
export default function SupportBar({ view, treeId, full }: { view: StaffSupportView; treeId: number; full: boolean }) {
  const router = useRouter();
  const { t } = useI18n();
  const { toast } = useFeedback();
  const [now, setNow] = useState(() => Date.now());
  const [ending, setEnding] = useState(false);

  useEffect(() => {
    if (full) return;
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, [full]);

  async function end() {
    if (ending) return;
    setEnding(true);
    try {
      await staff.endSupport(treeId);
      router.push(`/staf/pohon/${treeId}`);
    } catch (e) {
      setEnding(false);
      toast({ tone: "error", message: staffError(e, t) });
    }
  }

  const name = view.tree.name;
  return (
    <div className="bo-support-bar">
      <h1 className="sr-only">Pohon keluarga {name}, hanya baca</h1>
      {full ? (
        <NoticeRow tone="info" action={{ label: "Kembali ke pohon", href: `/staf/pohon/${treeId}` }}>
          <strong>Pohon lengkap</strong> · {name} · termasuk data orang yang masih hidup · tercatat di log
        </NoticeRow>
      ) : (
        <NoticeRow tone="pending" action={{ label: "Akhiri sesi", onClick: end }}>
          <strong>Sesi bantuan</strong> · {name} · tampilan Pembaca · {left(view.expires_at, now)}
        </NoticeRow>
      )}
      <div className="bo-support-meta">
        {!full && view.reason ? <p className="reason" title={`Alasan: ${view.reason}`}>Alasan: {view.reason}</p> : <span />}
        <p className="facts">
          <Eye size={16} aria-hidden />
          Hanya baca · {n(view.counts.people)} orang · {n(view.counts.generations)} generasi
        </p>
      </div>
    </div>
  );
}
