"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ExternalLink, Plus } from "lucide-react";
import Button from "@/components/ui/Button";
import { useFeedback } from "@/components/ui/Feedback";
import Field, { Input } from "@/components/ui/Field";
import Skeleton from "@/components/ui/states/Skeleton";
import {
  ARTICLE_STATUS, Empty, ErrorNote, Filters, Head, KpiTile, Panel, Range, SearchBox, StatusPill, staffError, useStaffUser,
  type RangeDays,
} from "@/components/staff/ui";
import { staffBlog, type BlogAnalytics, type StaffArticleRow } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { dateTime, n } from "@/lib/staff-format";

type StateKey = "" | "draft" | "scheduled" | "live";

/** /staf/blog: every article by state, the blog's readers, and a button to start a new one. Staff only (is_staff). */
export default function StaffBlogPage() {
  const user = useStaffUser();
  const router = useRouter();
  const { t } = useI18n();
  const { toast } = useFeedback();
  const [state, setState] = useState<StateKey>("");
  const [q, setQ] = useState("");
  const [rows, setRows] = useState<StaffArticleRow[] | null>(null);
  const [counts, setCounts] = useState({ draft: 0, scheduled: 0, live: 0 });
  const [error, setError] = useState<unknown>(null);
  const [creating, setCreating] = useState(false);

  const load = useCallback(() => {
    setError(null);
    staffBlog
      .list({ state, q })
      .then((d) => {
        setRows(d.results);
        setCounts(d.state_counts);
      })
      .catch(setError);
  }, [state, q]);

  useEffect(() => {
    if (!user) return;
    const id = setTimeout(load, q ? 250 : 0);
    return () => clearTimeout(id);
  }, [user, load, q]);

  async function create() {
    setCreating(true);
    try {
      const a = await staffBlog.create({ title: "Artikel tanpa judul" });
      router.push(`/staf/blog/${a.id}`);
    } catch (e) {
      toast({ tone: "error", message: staffError(e, t) });
      setCreating(false);
    }
  }

  if (!user) return null;
  const total = counts.draft + counts.scheduled + counts.live;

  return (
    <>
      <Head
        title="Artikel blog"
        actions={
          <>
            <a className="btn" href="/blog" target="_blank" rel="noopener">
              Lihat blog <ExternalLink className="icon" aria-hidden />
            </a>
            <Button variant="filled" icon={Plus} loading={creating} onClick={create}>Artikel baru</Button>
          </>
        }
      />

      <Analytics />

      <section className="bo-section" aria-labelledby="st-articles">
        <h2 id="st-articles">Daftar artikel</h2>
        <div className="bo-tools">
          <Filters label="Status" value={state} onChange={setState} items={[
            ["", "Semua", total], ["live", "Terbit", counts.live], ["scheduled", "Terjadwal", counts.scheduled],
            ["draft", "Draf", counts.draft],
          ]} />
          <SearchBox value={q} onChange={setQ} placeholder="Cari judul atau alamat" label="Cari artikel" />
        </div>
        {error ? (
          <ErrorNote error={error} onRetry={load} />
        ) : rows === null ? (
          <Skeleton height={240} radius="md" />
        ) : rows.length === 0 ? (
          <Empty>
            {total
              ? "Tidak ada artikel yang cocok."
              : "Belum ada artikel. Tulis yang pertama: cerita keluarga, istilah kekerabatan, atau cara menelusuri leluhur."}
          </Empty>
        ) : (
          <ul className="card bo-list">
            {rows.map((a) => (
              <li key={a.id}>
                <Link href={`/staf/blog/${a.id}`} className="st-article">
                  {a.cover ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img className="st-thumb" src={a.cover} alt="" />
                  ) : (
                    <span className="st-thumb" aria-hidden />
                  )}
                  <span className="bo-stack">
                    <span className="st-article-title">{a.title}</span>
                    <span className="bo-small">{a.category_label} · {n(a.words)} kata · diubah {dateTime(a.updated_at)}</span>
                  </span>
                  <span className="st-article-end">
                    <span className="bo-small">{n(a.views)} baca · {n(a.shares)} bagi</span>
                    <span className="bo-stack">
                      <StatusPill map={ARTICLE_STATUS} status={a.state} />
                      {a.state === "scheduled" && <span className="bo-small">{dateTime(a.published_at)}</span>}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

/** Readers per day, where they came from, the most read, shares, and the public threshold (superuser). */
function Analytics() {
  const { t } = useI18n();
  const { toast } = useFeedback();
  const [days, setDays] = useState<RangeDays>(30);
  const [data, setData] = useState<BlogAnalytics | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [threshold, setThreshold] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    setError(null);
    staffBlog.analytics(days).then((d) => {
      setData(d);
      setThreshold(String(d.public_views_threshold));
    }).catch(setError);
  }, [days]);
  useEffect(load, [load]);

  async function saveThreshold(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const r = await staffBlog.setThreshold(Number(threshold));
      setThreshold(String(r.public_views_threshold));
      toast({ tone: "success", message: "Tersimpan" });
    } catch (err) {
      toast({ tone: "error", message: staffError(err, t) });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Panel title="Pembaca">
      <Range value={days} onChange={setDays} />
      {error ? (
        <ErrorNote error={error} onRetry={load} />
      ) : !data ? (
        <Skeleton height={200} radius="md" />
      ) : (
        <AnalyticsBody data={data} days={days}>
          {data.can_change_settings && (
            <form className="bo-form" onSubmit={saveThreshold}>
              <Field label="Tampilkan jumlah pembaca di publik mulai">
                <Input type="number" min={1} inputMode="numeric" value={threshold} onChange={(e) => setThreshold(e.target.value)} />
              </Field>
              <span><Button type="submit" loading={saving}>Simpan</Button></span>
            </form>
          )}
        </AnalyticsBody>
      )}
    </Panel>
  );
}

function AnalyticsBody({ data, days, children }: { data: BlogAnalytics; days: number; children?: React.ReactNode }) {
  const max = Math.max(1, ...data.daily.map((d) => d.views));
  const peak = Math.max(0, ...data.daily.map((d) => d.views));
  const sources = data.by_source.filter((s) => s.views);
  const channels = data.shares_by_channel.filter((c) => c.shares);
  return (
    <>
      <dl className="bo-kpis is-three">
        <KpiTile label={`${days} hari terakhir`} value={n(data.total_period)} note="pembaca" />
        <KpiTile label="Sepanjang waktu" value={n(data.total_all_time)} note="pembaca" />
        <KpiTile label={`Dibagikan (${days} hari)`} value={n(data.shares_period)} note="kali" />
      </dl>
      <div className="st-bars" role="img" aria-label={`Pembaca per hari selama ${days} hari, tertinggi ${peak}`}>
        {data.daily.map((d) => (
          <span key={d.day} style={{ height: `${Math.max(2, (d.views / max) * 100)}%` }} className={d.views ? undefined : "is-zero"} />
        ))}
      </div>
      <div className="bo-grid3">
        <div className="bo-section">
          <h3>Asal pembaca</h3>
          {sources.length ? (
            <ul className="bo-meter">
              {sources.map((s) => (
                <li key={s.key}>
                  <span>{s.label}</span>
                  <span>{n(s.views)}</span>
                  <span className="track" aria-hidden><i style={{ width: `${((s.views ?? 0) / Math.max(1, data.total_period)) * 100}%` }} /></span>
                </li>
              ))}
            </ul>
          ) : <p className="bo-small">Belum ada pembaca di rentang ini.</p>}
        </div>
        <div className="bo-section">
          <h3>Paling dibaca</h3>
          {data.top.length ? (
            <ol className="bo-list">
              {data.top.slice(0, 5).map((a) => (
                <li key={a.id}><Link href={`/staf/blog/${a.id}`} className="bo-a">{a.title}</Link><span className="bo-small">{n(a.views_period)}</span></li>
              ))}
            </ol>
          ) : <p className="bo-small">Belum ada.</p>}
        </div>
        <div className="bo-section">
          <h3>Dibagikan lewat</h3>
          {channels.length ? (
            <ul className="bo-list">
              {channels.map((c) => <li key={c.key}><span>{c.label}</span><span className="bo-small">{n(c.shares)}</span></li>)}
            </ul>
          ) : <p className="bo-small">Belum ada.</p>}
        </div>
      </div>
      {children}
    </>
  );
}
