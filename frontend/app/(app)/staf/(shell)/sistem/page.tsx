"use client";

import { useEffect, useState } from "react";
import { staff, type Paged, type StaffAction, type StaffSystem } from "@/lib/api";
import { ErrorNote, Filters, Head, Pager } from "@/components/staff/ui";
import { ago, bytes, dateTime, n } from "@/lib/staff-format";

type A = "" | "payment" | "print" | "plan" | "tree" | "user" | "blog";

/** /staf/sistem: the shared server's health, backups, storage, and the log
 * of everything staff did. */
export default function SystemPage() {
  const [sys, setSys] = useState<StaffSystem | null>(null);
  const [action, setAction] = useState<A>("");
  const [page, setPage] = useState(1);
  const [log, setLog] = useState<(Paged<StaffAction> & { all_staff: boolean }) | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    staff.system().then(setSys).catch((e) => setError(e.message));
  }, []);
  useEffect(() => {
    staff.log({ action, page }).then(setLog).catch((e) => setError(e.message));
  }, [action, page]);

  const mem = sys?.server;
  const memOk = mem ? mem.mem_available_mb >= 500 && mem.swap_used_mb < 300 : true;
  const loadOk = mem ? mem.load[0] <= 2 : true;
  const backupAge = sys?.backup ? (Date.now() - new Date(sys.backup.at).getTime()) / 3600000 : null;

  return (
    <div className="st-page">
      <Head title="Sistem & log" subtitle="Server bersama dengan dearguest" />
      <ErrorNote error={error} />
      {sys && (
        <>
          <dl className="bo-kpis">
            <div className="bo-kpi"><dt>Rilis</dt><dd className="num bo-mono">{sys.release.slice(0, 7)}</dd><span className="bo-delta">yang sedang berjalan</span></div>
            <div className={`bo-kpi${memOk ? "" : " bad"}`}><dt>RAM bebas</dt><dd className="num">{mem ? `${n(mem.mem_available_mb)} MB` : "–"}</dd>
              <span className="bo-delta">{mem ? `dari ${n(mem.mem_total_mb)} MB · swap ${n(mem.swap_used_mb)} MB` : "tidak terbaca"}</span></div>
            <div className={`bo-kpi${loadOk ? "" : " bad"}`}><dt>Beban</dt><dd className="num">{mem ? mem.load[0].toFixed(2) : "–"}</dd>
              <span className="bo-delta">{mem ? `5 mnt ${mem.load[1].toFixed(2)} · 15 mnt ${mem.load[2].toFixed(2)}` : ""}</span></div>
            <div className={`bo-kpi${backupAge == null || backupAge > 30 ? " bad" : ""}`}><dt>Cadangan terakhir</dt>
              <dd>{sys.backup ? ago(sys.backup.at) : "belum tercatat"}</dd>
              <span className="bo-delta">{sys.backup ? `${sys.backup.file} · ${bytes(sys.backup.bytes)}` : "dicatat oleh scripts/backup.sh"}</span></div>
          </dl>
          <section className="bo-panel">
            <h2>Data</h2>
            <dl className="bo-facts">
              <div><dt>Database</dt><dd className="num">{bytes(sys.db_bytes)}</dd></div>
              <div><dt>Unggahan keluarga</dt><dd className="num">{bytes(sys.media_bytes)} · disimpan di {sys.storage === "s3" ? "R2" : "disk server"}</dd></div>
              <div><dt>Email</dt><dd>{sys.email}</dd></div>
              <div><dt>Isi</dt><dd className="num">{n(sys.counts.users)} pengguna · {n(sys.counts.trees)} pohon · {n(sys.counts.people)} orang · {n(sys.counts.payments)} pembayaran</dd></div>
            </dl>
            {(!memOk || !loadOk) && <p className="st-err">Batas yang disepakati dengan dearguest terlewati: pertimbangkan paket server 4 vCPU / 8 GB.</p>}
          </section>
          <section className="bo-panel">
            <h2>Galat di browser pengguna</h2>
            {sys.client_errors.length === 0 ? (
              <p className="muted text-sm">Belum ada. Halaman &quot;tidak bisa dimuat&quot; yang dialami pengguna akan tercatat di sini.</p>
            ) : (
              <div className="bo-log">
                {sys.client_errors.map((e, i) => (
                  <details key={i}>
                    <summary>{dateTime(e.at)} · {e.path} · {e.message} <span className="muted">({e.release.slice(0, 7)})</span></summary>
                    <pre className="text-xs">{e.stack || "(tanpa stack)"}{"\n"}{e.agent}</pre>
                  </details>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      <section className="bo-panel">
        <h2>Log tindakan staf {log && !log.all_staff && "(milik Anda)"}</h2>
        <Filters label="Jenis" value={action} onChange={(a) => { setAction(a); setPage(1); }} items={[
          ["", "Semua", undefined], ["payment", "Pembayaran", undefined], ["print", "Cetak", undefined], ["plan", "Paket", undefined],
          ["tree", "Buka pohon", undefined], ["user", "Akun", undefined], ["blog", "Blog", undefined],
        ]} />
        {!log ? <p className="muted">Memuat…</p> : log.results.length === 0 ? <p className="muted text-sm">Belum ada tindakan.</p> : (
          <div className="bo-log">
            {log.results.map((a) => (
              <span key={a.id}>{dateTime(a.at)} · {a.actor ?? "?"} · {a.summary}{a.reason && ` · "${a.reason}"`}</span>
            ))}
          </div>
        )}
        {log && <Pager page={log.page} pages={log.pages} onPage={setPage} />}
      </section>
    </div>
  );
}
