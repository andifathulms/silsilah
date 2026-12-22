"use client";

import { useCallback, useEffect, useState } from "react";
import Skeleton from "@/components/ui/states/Skeleton";
import { ErrorNote, Filters, Head, KpiTile, Pager, Panel } from "@/components/staff/ui";
import { staff, type Paged, type StaffAction, type StaffSystem } from "@/lib/api";
import { num } from "@/lib/format";
import { ago, bytes, dateTime, n } from "@/lib/staff-format";

type A = "" | "payment" | "print" | "plan" | "tree" | "user" | "blog";

/** /staf/sistem: the shared server's health, backups, storage, and the log of everything staff did. */
export default function SystemPage() {
  const [sys, setSys] = useState<StaffSystem | null>(null);
  const [sysError, setSysError] = useState<unknown>(null);
  const [action, setAction] = useState<A>("");
  const [page, setPage] = useState(1);
  const [log, setLog] = useState<(Paged<StaffAction> & { all_staff: boolean }) | null>(null);
  const [logError, setLogError] = useState<unknown>(null);

  const loadSys = useCallback(() => {
    setSysError(null);
    staff.system().then(setSys).catch(setSysError);
  }, []);
  const loadLog = useCallback(() => {
    setLogError(null);
    staff.log({ action, page }).then(setLog).catch(setLogError);
  }, [action, page]);
  useEffect(loadSys, [loadSys]);
  useEffect(loadLog, [loadLog]);

  const mem = sys?.server;
  const memOk = mem ? mem.mem_available_mb >= 500 && mem.swap_used_mb < 300 : true;
  const loadOk = mem ? mem.load[0] <= 2 : true;
  const backupAge = sys?.backup ? (Date.now() - Date.parse(sys.backup.at)) / 3_600_000 : null;

  return (
    <>
      <Head title="Sistem & log" subtitle="Server bersama dengan dearguest" />
      {sysError ? (
        <ErrorNote error={sysError} onRetry={loadSys} />
      ) : !sys ? (
        <Skeleton height={240} radius="md" />
      ) : (
        <>
          <dl className="bo-kpis">
            <KpiTile label="Rilis" value={<span className="code">{sys.release.slice(0, 7)}</span>} note="yang sedang berjalan" />
            <KpiTile
              label="RAM bebas"
              value={mem ? `${n(mem.mem_available_mb)} MB` : "–"}
              note={mem ? `dari ${n(mem.mem_total_mb)} MB · swap ${n(mem.swap_used_mb)} MB` : "tidak terbaca"}
              alert={!memOk}
            />
            <KpiTile
              label="Beban"
              value={mem ? num(mem.load[0], "id", 2) : "–"}
              note={mem ? `5 mnt ${num(mem.load[1], "id", 2)} · 15 mnt ${num(mem.load[2], "id", 2)}` : ""}
              alert={!loadOk}
            />
            <KpiTile
              label="Cadangan terakhir"
              value={sys.backup ? ago(sys.backup.at) : "belum tercatat"}
              note={sys.backup ? `${sys.backup.file} · ${bytes(sys.backup.bytes)}` : "dicatat oleh scripts/backup.sh"}
              alert={backupAge == null || backupAge > 30}
            />
          </dl>
          <Panel title="Data">
            <dl className="bo-facts">
              <div><dt>Database</dt><dd>{bytes(sys.db_bytes)}</dd></div>
              <div><dt>Unggahan keluarga</dt><dd>{bytes(sys.media_bytes)} · disimpan di {sys.storage === "s3" ? "R2" : "disk server"}</dd></div>
              <div><dt>Email</dt><dd>{sys.email}</dd></div>
              <div><dt>Isi</dt><dd>{n(sys.counts.users)} pengguna · {n(sys.counts.trees)} pohon · {n(sys.counts.people)} orang · {n(sys.counts.payments)} pembayaran</dd></div>
            </dl>
            {(!memOk || !loadOk) && (
              <p className="bo-err">Batas yang disepakati dengan dearguest terlewati: pertimbangkan paket server 4 vCPU / 8 GB.</p>
            )}
          </Panel>
          <Panel title="Gangguan di browser pengguna">
            {sys.client_errors.length === 0 ? (
              <p className="bo-small">Belum ada. Halaman “tidak bisa dimuat” yang dialami pengguna akan tercatat di sini.</p>
            ) : (
              <ul className="bo-log">
                {sys.client_errors.map((e, i) => (
                  <li key={i}>
                    <details>
                      <summary>{dateTime(e.at)} · {e.path} · {e.message} ({e.release.slice(0, 7)})</summary>
                      <pre>{e.stack || "(tanpa stack)"}{"\n"}{e.agent}</pre>
                    </details>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </>
      )}

      <Panel title={`Log tindakan staf${log && !log.all_staff ? " (milik Anda)" : ""}`}>
        <Filters label="Jenis" value={action} onChange={(a) => { setAction(a); setPage(1); }} items={[
          ["", "Semua", undefined], ["payment", "Pembayaran", undefined], ["print", "Cetak", undefined], ["plan", "Paket", undefined],
          ["tree", "Buka pohon", undefined], ["user", "Akun", undefined], ["blog", "Blog", undefined],
        ]} />
        {logError ? (
          <ErrorNote error={logError} onRetry={loadLog} />
        ) : !log ? (
          <Skeleton height={160} radius="md" />
        ) : log.results.length === 0 ? (
          <p className="bo-small">Belum ada tindakan.</p>
        ) : (
          <ul className="bo-log">
            {log.results.map((a) => (
              <li key={a.id}>{dateTime(a.at)} · {a.actor ?? "?"} · {a.summary}{a.reason && ` · “${a.reason}”`}</li>
            ))}
          </ul>
        )}
        {log && <Pager page={log.page} pages={log.pages} onPage={setPage} />}
      </Panel>
    </>
  );
}
