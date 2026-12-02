"use client";

import { use, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft, Bold, ExternalLink, Heading2, Heading3, ImagePlus, Italic, Link2, List, ListOrdered, Minus, Quote, Trash2, Upload,
} from "lucide-react";
import TopBar from "@/components/TopBar";
import { ApiError, staffBlog, type ArticleFields, type StaffArticle } from "@/lib/api";
import { STATE_LABEL, toWibInput, useStaff, wibLabel } from "@/components/staff/useStaff";
import "@/components/blog/blog.css";
import "@/components/staff/staff.css";

type Form = Required<Pick<StaffArticle, "title" | "slug" | "excerpt" | "body" | "category" | "cover_alt" | "author_name" | "seo_title">>;
const FIELDS: (keyof Form)[] = ["title", "slug", "excerpt", "body", "category", "cover_alt", "author_name", "seo_title"];

function formOf(a: StaffArticle): Form {
  return Object.fromEntries(FIELDS.map((k) => [k, a[k] ?? ""])) as Form;
}

/** /staf/blog/<id>: write in the Markdown subset with a live preview, set the
 * cover, then save as a draft, publish now or schedule (times in WIB). */
export default function ArticleEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: idParam } = use(params);
  const id = Number(idParam);
  const user = useStaff();
  const router = useRouter();
  const [article, setArticle] = useState<StaffArticle | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [when, setWhen] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [preview, setPreview] = useState<{ html: string; words: number; reading_minutes: number } | null>(null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const imageInput = useRef<HTMLInputElement>(null);

  const adopt = useCallback((a: StaffArticle) => {
    setArticle(a);
    setForm(formOf(a));
    setWhen(toWibInput(a.status === "published" ? a.published_at : null));
    setErrors({});
  }, []);

  useEffect(() => {
    if (user) staffBlog.get(id).then(adopt).catch(() => setNotice("Artikel tidak ditemukan."));
  }, [user, id, adopt]);

  const dirty = !!(article && form && FIELDS.some((k) => (article[k] ?? "") !== form[k]));

  // Leaving with unsaved text asks first.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  // Live preview, rendered by the same code readers get.
  const body = form?.body ?? "";
  useEffect(() => {
    if (!user) return;
    const t = setTimeout(() => {
      staffBlog.preview(body).then(setPreview).catch(() => {});
    }, 400);
    return () => clearTimeout(t);
  }, [body, user]);

  async function save(extra: ArticleFields = {}, done = "Tersimpan") {
    if (!form || !article) return;
    setBusy(true);
    setNotice("");
    try {
      const changed = Object.fromEntries(FIELDS.filter((k) => (article[k] ?? "") !== form[k]).map((k) => [k, form[k]]));
      adopt(await staffBlog.save(id, { ...changed, ...extra }));
      setNotice(done);
    } catch (e) {
      if (e instanceof ApiError && e.status === 400 && e.data && typeof e.data === "object") {
        setErrors(e.data as Record<string, string>);
        setNotice("Periksa isian yang ditandai.");
      } else setNotice(e instanceof Error ? e.message : "Gagal menyimpan.");
    } finally {
      setBusy(false);
    }
  }

  // ⌘S / Ctrl+S saves.
  const saveRef = useRef(save);
  saveRef.current = save;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        saveRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function set<K extends keyof Form>(k: K, v: Form[K]) {
    setForm((f) => (f ? { ...f, [k]: v } : f));
  }

  /** Wraps the selection (or inserts at the start of its lines) in the body. */
  function mark(kind: "h2" | "h3" | "bold" | "italic" | "link" | "ul" | "ol" | "quote" | "hr") {
    const el = bodyRef.current;
    if (!el || !form) return;
    const { selectionStart: s, selectionEnd: e, value } = el;
    const sel = value.slice(s, e);
    let insert = sel;
    const lineStart = value.lastIndexOf("\n", s - 1) + 1;
    let from = s;
    if (kind === "bold") insert = `**${sel || "teks tebal"}**`;
    else if (kind === "italic") insert = `*${sel || "teks miring"}*`;
    else if (kind === "link") insert = `[${sel || "teks tautan"}](https://)`;
    else if (kind === "hr") insert = `\n---\n`;
    else {
      const prefix = { h2: "## ", h3: "### ", ul: "- ", ol: "1. ", quote: "> " }[kind];
      from = lineStart;
      const block = value.slice(lineStart, e) || "";
      insert = (block || "Judul").split("\n").map((l, i) => `${kind === "ol" ? `${i + 1}. ` : prefix}${l.replace(/^(#{1,3}\s+|[-*]\s+|\d+[.)]\s+|>\s?)/, "")}`).join("\n");
    }
    const next = value.slice(0, from) + insert + value.slice(e);
    set("body", next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(from + insert.length, from + insert.length);
    });
  }

  async function addImage(file: File) {
    const el = bodyRef.current;
    if (!form) return;
    setBusy(true);
    try {
      const alt = window.prompt("Teks alternatif gambar (untuk pembaca layar dan mesin pencari):", "") ?? "";
      const { markdown } = await staffBlog.uploadImage(file, id, alt);
      const at = el ? el.selectionEnd : form.body.length;
      const v = form.body;
      const line = `${v.slice(0, at).endsWith("\n") || at === 0 ? "" : "\n\n"}${markdown}\n\n`;
      set("body", v.slice(0, at) + line + v.slice(at));
      setNotice("Gambar ditambahkan.");
    } catch (e) {
      setNotice(e instanceof ApiError ? Object.values((e.data as Record<string, string>) ?? {}).join(" ") || e.message : "Gagal mengunggah.");
    } finally {
      setBusy(false);
    }
  }

  async function setCover(file: File) {
    setBusy(true);
    try {
      const a = await staffBlog.setCover(id, file);
      setArticle((prev) => (prev ? { ...prev, cover: a.cover, updated_at: a.updated_at } : a));
      setNotice("Sampul diganti.");
    } catch (e) {
      setNotice(e instanceof ApiError ? Object.values((e.data as Record<string, string>) ?? {}).join(" ") || e.message : "Gagal mengunggah.");
    } finally {
      setBusy(false);
    }
  }

  async function removeCover() {
    const a = await staffBlog.removeCover(id);
    setArticle((prev) => (prev ? { ...prev, cover: a.cover } : a));
  }

  async function remove() {
    if (!article || !window.confirm(`Hapus "${article.title}" untuk selamanya? Ini tidak bisa dibatalkan.`)) return;
    await staffBlog.remove(id);
    router.push("/staf/blog");
  }

  if (!user || !article || !form) {
    return (
      <>
        <TopBar />
        <main className="container st-page"><p className="muted">{notice || "Memuat…"}</p></main>
      </>
    );
  }

  const state = article.state;
  const future = when && new Date(`${when}:00+07:00`).getTime() > Date.now();
  const err = (k: string) => errors[k] && <span className="st-err">{errors[k]}</span>;

  return (
    <>
      <TopBar context={<Link href="/staf/blog" className="st-crumb"><ArrowLeft size={14} /> Artikel</Link>} />
      <main className="st-editor">
        <div className="st-editor-main">
          <input
            className="st-title-input"
            value={form.title}
            onChange={(e) => set("title", e.target.value)}
            placeholder="Judul artikel"
            aria-label="Judul"
            maxLength={140}
          />
          {err("title")}
          <textarea
            className="st-excerpt"
            value={form.excerpt}
            onChange={(e) => set("excerpt", e.target.value)}
            placeholder="Ringkasan satu-dua kalimat. Tampil di bawah judul, di kartu, dan sebagai deskripsi di Google."
            aria-label="Ringkasan"
            maxLength={200}
            rows={2}
          />
          <div className="st-counter muted text-xs">{form.excerpt.length}/200 {err("excerpt")}</div>

          <div className="st-pane-tabs" role="tablist" aria-label="Isi">
            <button role="tab" aria-selected={tab === "write"} className="st-tab" onClick={() => setTab("write")}>Tulis</button>
            <button role="tab" aria-selected={tab === "preview"} className="st-tab" onClick={() => setTab("preview")}>Pratinjau</button>
            {preview && <span className="muted text-xs st-wc">{preview.words.toLocaleString("id-ID")} kata · {preview.reading_minutes} menit baca</span>}
          </div>

          <div className={`st-panes show-${tab}`}>
            <div className="st-write">
              <div className="st-tools" role="toolbar" aria-label="Format">
                <button type="button" className="ghost icon-btn sm" onClick={() => mark("h2")} title="Judul bagian (##)"><Heading2 size={16} /></button>
                <button type="button" className="ghost icon-btn sm" onClick={() => mark("h3")} title="Sub-judul (###)"><Heading3 size={16} /></button>
                <button type="button" className="ghost icon-btn sm" onClick={() => mark("bold")} title="Tebal (**…**)"><Bold size={16} /></button>
                <button type="button" className="ghost icon-btn sm" onClick={() => mark("italic")} title="Miring (*…*)"><Italic size={16} /></button>
                <button type="button" className="ghost icon-btn sm" onClick={() => mark("link")} title="Tautan"><Link2 size={16} /></button>
                <button type="button" className="ghost icon-btn sm" onClick={() => mark("ul")} title="Daftar"><List size={16} /></button>
                <button type="button" className="ghost icon-btn sm" onClick={() => mark("ol")} title="Daftar bernomor"><ListOrdered size={16} /></button>
                <button type="button" className="ghost icon-btn sm" onClick={() => mark("quote")} title="Kutipan"><Quote size={16} /></button>
                <button type="button" className="ghost icon-btn sm" onClick={() => mark("hr")} title="Pemisah"><Minus size={16} /></button>
                <button type="button" className="ghost icon-btn sm" onClick={() => imageInput.current?.click()} title="Sisipkan gambar" disabled={busy}><ImagePlus size={16} /></button>
                <input ref={imageInput} type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) addImage(f); }} />
              </div>
              <textarea
                ref={bodyRef}
                className="st-body"
                value={form.body}
                onChange={(e) => set("body", e.target.value)}
                aria-label="Isi artikel"
                placeholder={"Tulis di sini.\n\n## Judul bagian\n\nParagraf biasa. **Tebal**, *miring*, [tautan](https://…).\n\n- daftar\n\n> kutipan"}
                spellCheck
              />
              {err("body")}
            </div>
            <div className="st-preview">
              {/* Safe: rendered and escaped by the server (backend blog/markdown.py). */}
              <div className="bl-prose" dangerouslySetInnerHTML={{ __html: preview?.html || '<p class="muted">Pratinjau muncul di sini.</p>' }} />
            </div>
          </div>
        </div>

        <aside className="st-side" aria-label="Pengaturan artikel">
          <section className="st-box">
            <div className="st-box-head">
              <span className={`st-state ${state}`}>{STATE_LABEL[state]}</span>
              {state !== "draft" && <span className="muted text-xs">{wibLabel(article.published_at)}</span>}
            </div>
            <label htmlFor="st-when">Waktu terbit (WIB)</label>
            <input id="st-when" type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
            <p className="muted text-xs">Kosongkan untuk terbit sekarang. Waktu di masa depan menjadwalkan artikel.</p>
            {err("published_at")}
            <div className="st-actions">
              <button onClick={() => save({}, "Tersimpan")} disabled={busy || !dirty}>{dirty ? "Simpan" : "Tersimpan"}</button>
              {future ? (
                <button className="primary" onClick={() => save({ status: "published", published_at: when }, "Dijadwalkan")} disabled={busy}>
                  {state === "scheduled" ? "Perbarui jadwal" : "Jadwalkan"}
                </button>
              ) : (
                <button className="primary" onClick={() => save({ status: "published", published_at: when || null }, state === "live" ? "Diperbarui" : "Terbit!")} disabled={busy}>
                  {state === "live" ? "Perbarui" : "Terbitkan"}
                </button>
              )}
            </div>
            {state !== "draft" && (
              <button className="ghost sm" onClick={() => save({ status: "draft" }, "Kembali jadi draf")} disabled={busy}>
                Tarik kembali jadi draf
              </button>
            )}
            {state === "live" && (
              <a className="btn sm" href={`/blog/${article.slug}`} target="_blank" rel="noopener">
                Lihat artikel <ExternalLink size={13} />
              </a>
            )}
            <p className="st-notice text-sm" aria-live="polite">{notice}</p>
          </section>

          <section className="st-box">
            <h2>Sampul</h2>
            {article.cover ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="st-cover" src={article.cover} alt="" />
            ) : (
              <p className="muted text-sm">Belum ada. Gambar mendatar (3:2) paling bagus; juga tampil di pratinjau WhatsApp.</p>
            )}
            <div className="st-row-actions">
              <label className="btn sm">
                <Upload size={14} /> {article.cover ? "Ganti" : "Unggah"}
                <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) setCover(f); }} />
              </label>
              {article.cover && <button className="ghost sm" onClick={removeCover}>Lepas</button>}
            </div>
            <label htmlFor="st-alt">Teks alt sampul</label>
            <input id="st-alt" value={form.cover_alt} onChange={(e) => set("cover_alt", e.target.value)} maxLength={160} placeholder="Apa yang terlihat di gambar" />
          </section>

          <section className="st-box">
            <h2>Detail</h2>
            <label htmlFor="st-cat">Kategori</label>
            <select id="st-cat" value={form.category} onChange={(e) => set("category", e.target.value)}>
              {article.options.categories.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
            </select>
            <label htmlFor="st-author">Penulis</label>
            <input id="st-author" value={form.author_name} onChange={(e) => set("author_name", e.target.value)} maxLength={80} />
            <label htmlFor="st-slug">Alamat</label>
            <div className="st-slug">
              <span className="muted">/blog/</span>
              <input id="st-slug" value={form.slug} onChange={(e) => set("slug", e.target.value)} disabled={state === "live"} maxLength={120} />
            </div>
            {state === "live" && <p className="muted text-xs">Artikel yang sudah terbit tidak bisa ganti alamat.</p>}
            {err("slug")}
            <label htmlFor="st-seo">Judul di Google <span className="muted">({form.seo_title.length}/70)</span></label>
            <input id="st-seo" value={form.seo_title} onChange={(e) => set("seo_title", e.target.value)} maxLength={70} placeholder={form.title} />
            <div className="st-serp" aria-label="Contoh di hasil pencarian">
              <span className="st-serp-url">jejaksilsilah.id › blog › {form.slug}</span>
              <span className="st-serp-title">{(form.seo_title || form.title)} · Silsilah</span>
              <span className="st-serp-desc">{form.excerpt || "Tulis ringkasan supaya deskripsi di Google rapi."}</span>
            </div>
          </section>

          <section className="st-box">
            <h2>Pembaca</h2>
            <dl className="st-kpis small">
              <div><dt>Dibaca</dt><dd className="num">{article.stats.views.toLocaleString("id-ID")}</dd></div>
              <div><dt>{article.stats.days} hari</dt><dd className="num">{article.stats.views_period.toLocaleString("id-ID")}</dd></div>
              <div><dt>Dibagikan</dt><dd className="num">{article.stats.shares.toLocaleString("id-ID")}</dd></div>
            </dl>
          </section>

          {article.options.can_delete && (
            <button className="danger sm st-delete" onClick={remove}><Trash2 size={14} /> Hapus artikel</button>
          )}
        </aside>
      </main>
    </>
  );
}
