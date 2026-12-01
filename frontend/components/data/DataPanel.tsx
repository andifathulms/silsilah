"use client";

import { useRef, useState } from "react";
import { api, downloadGedcom } from "@/lib/api";
import { CheckCircle2, Download, Upload } from "lucide-react";
import { useI18n } from "@/lib/i18n";

interface Props {
  treeId: number;
  treeName: string;
  onImported: () => void;
  /** Import writes many people at once: only the owner, in approval-mode trees. */
  canImport?: boolean;
}

/** GEDCOM import/export — move a tree in or out of Silsilah. */
export default function DataPanel({ treeId, treeName, onImported, canImport = true }: Props) {
  const { t } = useI18n();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function exportGed() {
    setError(null);
    try {
      await downloadGedcom(treeId, treeName);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Export failed");
    }
  }

  async function importGed(e: React.FormEvent) {
    e.preventDefault();
    const file = fileRef.current?.files?.[0];
    if (!file) {
      setError(t("data.chooseFile"));
      return;
    }
    setBusy(true);
    setError(null);
    setMsg(null);
    try {
      const res = await api.importGedcom(treeId, file);
      setMsg(
        t("data.imported", {
          p: res.people_imported,
          r: res.relationships_imported,
          skipped: res.skipped ? t("data.skipped", { n: res.skipped }) : "",
        })
      );
      if (fileRef.current) fileRef.current.value = "";
      onImported();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Import failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <h4 className="mt-0">{t("data.export")}</h4>
      <p className="muted text-sm">{t("data.exportDesc")}</p>
      <button onClick={exportGed}><Download size={16} /> {t("data.downloadGedcom")}</button>

      <div className="divider" />

      <h4 className="mt-0">{t("data.import")}</h4>
      {canImport ? (
        <>
          <p className="muted text-sm">{t("data.importDesc")}</p>
          <form onSubmit={importGed}>
            <input ref={fileRef} type="file" accept=".ged,text/plain" />
            <button className="primary form-gap" type="submit" disabled={busy}>
              <Upload size={16} />
              {busy ? t("data.importing") : t("data.importBtn")}
            </button>
          </form>
        </>
      ) : (
        <p className="muted text-sm mb-0">{t("data.importOwnerOnly")}</p>
      )}

      {msg && <div className="rel-result"><span className="rel-result-icon"><CheckCircle2 size={18} /></span><span>{msg}</span></div>}
      {error && <div className="error">{error}</div>}
    </div>
  );
}
