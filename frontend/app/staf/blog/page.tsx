"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ExternalLink, Plus, Search } from "lucide-react";
import TopBar from "@/components/TopBar";
import { ApiError, staffBlog, type BlogAnalytics, type StaffArticleRow } from "@/lib/api";
import { STATE_LABEL, useStaff, wibLabel } from "@/components/staff/useStaff";
import "@/components/staff/staff.css";

type StateKey = "" | "draft" | "scheduled" | "live";

/** /staf/blog: every article by state, the blog's readers, and a button to
 * start a new one. Staff only (is_staff). */
export default function StaffBlogPage() {
  const user = useStaff();
  const router = useRouter();
  const [state, setState] = useState<StateKey>("");
  const [q, setQ] = useState("");
  const [rows, setRows] = useState<StaffArticleRow[] | null>(null);
  const [counts, setCounts] = useState({ draft: 0, scheduled: 0, live: 0 });
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);

  const load = useCallback(() => {
    staffBlog
      .list({ state, q })
      .then((d) => {
        setRows(d.results);
        setCounts(d.state_counts);
      })
      .catch((e) => setError(e.message));
  }, [state, q]);

  useEffect(() => {
    if (!user) return;
    const t = setTimeout(load, q ? 250 : 0);
    return () => clearTimeout(t);
  }, [user, load, q]);

  async function create() {
    setCreating(true);
    try {
      const a = await staffBlog.create({ title: "Artikel tanpa judul" });
      router.push(`/staf/blog/${a.id}`);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Gagal membuat artikel.");
      setCreating(false);
    }
  }

  if (!user) return <TopBar />;
  const total = counts.draft + counts.scheduled + counts.live;
  const tabs: [StateKey, string, number][] = [
    ["", "Semua", total],
    ["live", STATE_LABEL.live, counts.live],
    ["scheduled", STATE_LABEL.scheduled, counts.scheduled],
    ["draft", STATE_LABEL.draft, counts.draft],
  ];

  return (
    <>
      <TopBar context={<span className="st-crumb">Blog</span>} />
      <main className="container st-page">
        <header className="st-head">
          <div>
            <span className="eyebrow">Staf Silsilah</span>
            <h1 className="st-title">Artikel blog</h1>
          </div>
          <div className="st-head-actions">
            <a className="btn" href="/blog" target="_blank" rel="noopener">
              Lihat blog <ExternalLink size={14} />
            </a>
            <button className="primary" onClick={create} disabled={creating}>
              <Plus size={16} /> Artikel baru
            </button>
          </div>
        </header>

        {error && <div className="error">{error}</div>}

        <Analytics />

        <section className="st-list" aria-label="Daftar artikel">
          <div className="st-toolbar">
            <div className="st-tabs" role="tablist" aria-label="Status">
              {tabs.map(([key, label, n]) => (
                <button key={key || "all"} role="tab" aria-selected={state === key} className="st-tab" onClick={() => setState(key)}>
                  {label} <span className="num">{n}</span>
                </button>
              ))}
            </div>
            <label className="st-search">
              <Search size={15} aria-hidden="true" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari judul atau alamat" aria-label="Cari artikel" />
            </label>
          </div>

          {rows === null ? (
            <p className="muted">Memuat…</p>
          ) : rows.length === 0 ? (
            <div className="st-empty">
              <p>{total ? "Tidak ada artikel yang cocok." : "Belum ada artikel. Tulis yang pertama: cerita keluarga, istilah kekerabatan, atau cara menelusuri leluhur."}</p>
              {!total && <button className="primary" onClick={create} disabled={creating}><Plus size={16} /> Artikel baru</button>}
            </div>
          ) : (
            <ul className="st-rows">
              {rows.map((a) => (
                <li key={a.id}>
                  <Link href={`/staf/blog/${a.id}`} className="st-row">
                    <span className="st-thumb">{a.cover ? <img src={a.cover} alt="" /> : null}</span>
                    <span className="st-row-main">
                      <span className="st-row-title">{a.title}</span>
                      <span className="st-row-sub muted">
                        {a.category_label} · {a.words.toLocaleString("id-ID")} kata · diubah {wibLabel(a.updated_at)}
                      </span>
                    </span>
                    <span className="st-row-nums num">
                      <span title="Pembaca">{a.views.toLocaleString("id-ID")} baca</span>
                      <span title="Dibagikan" className="muted">{a.shares.toLocaleString("id-ID")} bagi</span>
                    </span>
                    <span className={`st-state ${a.state}`}>
                      {STATE_LABEL[a.state]}
                      {a.state === "scheduled" && <small>{wibLabel(a.published_at)}</small>}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </>
  );
}

/** Readers per day, where they came from, the most read, shares, and the
 * public threshold (superuser). */
function Analytics() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState<BlogAnalytics | null>(null);
  const [threshold, setThreshold] = useState("");
  const [saved, setSaved] = useState("");

  useEffect(() => {
    staffBlog.analytics(days).then((d) => {
      setData(d);
      setThreshold(String(d.public_views_threshold));
    }).catch(() => setData(null));
  }, [days]);

  async function saveThreshold(e: React.FormEvent) {
    e.preventDefault();
    try {
      const r = await staffBlog.setThreshold(Number(threshold));
      setThreshold(String(r.public_views_threshold));
      setSaved("Tersimpan");
    } catch (err) {
      setSaved(err instanceof ApiError ? "Isi angka 1 atau lebih." : "Gagal menyimpan.");
    }
    setTimeout(() => setSaved(""), 2000);
  }

  if (!data) return null;
  const max = Math.max(1, ...data.daily.map((d) => d.views));
  const sources = data.by_source.filter((s) => s.views);
  const channels = data.shares_by_channel.filter((c) => c.shares);

  return (
    <section className="st-stats" aria-label="Pembaca blog">
      <div className="st-stats-head">
        <h2>Pembaca</h2>
        <div className="st-seg" role="group" aria-label="Rentang">
          {[7, 30, 90].map((d) => (
            <button key={d} className="sm" aria-pressed={days === d} onClick={() => setDays(d)}>{d} hari</button>
          ))}
        </div>
      </div>
      <dl className="st-kpis">
        <div><dt>{days} hari terakhir</dt><dd className="num">{data.total_period.toLocaleString("id-ID")}</dd></div>
        <div><dt>Sepanjang waktu</dt><dd className="num">{data.total_all_time.toLocaleString("id-ID")}</dd></div>
        <div><dt>Dibagikan ({days} hari)</dt><dd className="num">{data.shares_period.toLocaleString("id-ID")}</dd></div>
      </dl>
      <div className="st-bars" role="img" aria-label={`Pembaca per hari selama ${days} hari`}>
        {data.daily.map((d) => (
          <span key={d.day} style={{ height: `${Math.max(2, (d.views / max) * 100)}%` }} title={`${d.day}: ${d.views}`} className={d.views ? "" : "zero"} />
        ))}
      </div>
      <div className="st-stats-cols">
        <div>
          <h3>Asal pembaca</h3>
          {sources.length ? (
            <ul className="st-meter">
              {sources.map((s) => (
                <li key={s.key}>
                  <span>{s.label}</span>
                  <span className="num">{s.views}</span>
                  <i style={{ width: `${(s.views! / Math.max(1, data.total_period)) * 100}%` }} />
                </li>
              ))}
            </ul>
          ) : <p className="muted text-sm">Belum ada pembaca di rentang ini.</p>}
        </div>
        <div>
          <h3>Paling dibaca</h3>
          {data.top.length ? (
            <ol className="st-top">
              {data.top.slice(0, 5).map((t) => (
                <li key={t.id}><Link href={`/staf/blog/${t.id}`}>{t.title}</Link><span className="num muted">{t.views_period}</span></li>
              ))}
            </ol>
          ) : <p className="muted text-sm">Belum ada.</p>}
        </div>
        <div>
          <h3>Dibagikan lewat</h3>
          {channels.length ? (
            <ul className="st-top">
              {channels.map((c) => <li key={c.key}><span>{c.label}</span><span className="num muted">{c.shares}</span></li>)}
            </ul>
          ) : <p className="muted text-sm">Belum ada.</p>}
          {data.can_change_settings && (
            <form className="st-threshold" onSubmit={saveThreshold}>
              <label htmlFor="st-thr">Tampilkan jumlah pembaca di publik mulai</label>
              <div>
                <input id="st-thr" type="number" min={1} value={threshold} onChange={(e) => setThreshold(e.target.value)} />
                <button className="sm">Simpan</button>
                <span className="muted text-xs" aria-live="polite">{saved}</span>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
