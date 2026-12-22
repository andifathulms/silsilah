"use client";

import { use, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft, Bold, ExternalLink, Heading2, Heading3, ImagePlus, Italic, Link2, List, ListOrdered, Minus, Quote, Trash2, Upload,
  type LucideIcon,
} from "lucide-react";
import Button from "@/components/ui/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import Dialog from "@/components/ui/Dialog";
import { useFeedback } from "@/components/ui/Feedback";
import Field, { Input, Select, Textarea } from "@/components/ui/Field";
import SegmentedControl from "@/components/ui/SegmentedControl";
import Skeleton from "@/components/ui/states/Skeleton";
import { ARTICLE_STATUS, ErrorNote, Panel, StatusPill, staffError, useStaffUser } from "@/components/staff/ui";
import { ApiError, staffBlog, type ArticleFields, type StaffArticle } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { dateTime, n, toWibInput } from "@/lib/staff-format";

type Form = Required<Pick<StaffArticle, "title" | "slug" | "excerpt" | "body" | "category" | "cover_alt" | "author_name" | "seo_title">>;
const FIELDS: (keyof Form)[] = ["title", "slug", "excerpt", "body", "category", "cover_alt", "author_name", "seo_title"];

function formOf(a: StaffArticle): Form {
  return Object.fromEntries(FIELDS.map((k) => [k, a[k] ?? ""])) as Form;
}

type Mark = "h2" | "h3" | "bold" | "italic" | "link" | "ul" | "ol" | "quote" | "hr";
/** The format buttons, with words: an icon alone is not allowed here (DECISIONS §6.4). */
const TOOLS: { mark: Mark | "image"; label: string; icon: LucideIcon }[] = [
  { mark: "h2", label: "Judul bagian", icon: Heading2 },
  { mark: "h3", label: "Sub-judul", icon: Heading3 },
  { mark: "bold", label: "Tebal", icon: Bold },
  { mark: "italic", label: "Miring", icon: Italic },
  { mark: "link", label: "Tautan", icon: Link2 },
  { mark: "ul", label: "Daftar", icon: List },
  { mark: "ol", label: "Daftar bernomor", icon: ListOrdered },
  { mark: "quote", label: "Kutipan", icon: Quote },
  { mark: "hr", label: "Pemisah", icon: Minus },
  { mark: "image", label: "Gambar", icon: ImagePlus },
];

/** /staf/blog/<id>: write in the Markdown subset with a live preview, set the cover, then save as a draft, publish
 *  now or schedule (times in WIB). */
export default function ArticleEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: idParam } = use(params);
  const id = Number(idParam);
  const user = useStaffUser();
  const router = useRouter();
  const { t } = useI18n();
  const { toast } = useFeedback();
  const [article, setArticle] = useState<StaffArticle | null>(null);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [when, setWhen] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [pane, setPane] = useState<"write" | "preview">("write");
  const [preview, setPreview] = useState<{ html: string; words: number; reading_minutes: number } | null>(null);
  const [image, setImage] = useState<File | null>(null);
  const [alt, setAlt] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const imageInput = useRef<HTMLInputElement>(null);
  const toolRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [tool, setTool] = useState(0);

  const adopt = useCallback((a: StaffArticle) => {
    setArticle(a);
    setForm(formOf(a));
    setWhen(toWibInput(a.status === "published" ? a.published_at : null));
    setErrors({});
  }, []);

  const load = useCallback(() => {
    setLoadError(null);
    staffBlog.get(id).then(adopt).catch(setLoadError);
  }, [id, adopt]);
  useEffect(() => {
    if (user) load();
  }, [user, load]);

  const dirty = !!(article && form && FIELDS.some((k) => (article[k] ?? "") !== form[k]));

  // Leaving the page with unsaved text asks first.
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
    const timer = setTimeout(() => {
      staffBlog.preview(body).then(setPreview).catch(() => {});
    }, 400);
    return () => clearTimeout(timer);
  }, [body, user]);

  async function save(extra: ArticleFields = {}, done = "Tersimpan") {
    if (!form || !article) return;
    setBusy(true);
    try {
      const changed = Object.fromEntries(FIELDS.filter((k) => (article[k] ?? "") !== form[k]).map((k) => [k, form[k]]));
      adopt(await staffBlog.save(id, { ...changed, ...extra }));
      toast({ tone: "success", message: done });
    } catch (e) {
      if (e instanceof ApiError && e.status === 400 && e.data && typeof e.data === "object") {
        const fields = Object.fromEntries(
          Object.entries(e.data as Record<string, unknown>).map(([k, v]) => [k, Array.isArray(v) ? v.join(" ") : String(v)])
        );
        setErrors(fields);
        toast({ tone: "error", message: "Periksa isian yang ditandai." });
      } else toast({ tone: "error", message: staffError(e, t) });
    } finally {
      setBusy(false);
    }
  }

  // ⌘S / Ctrl+S saves.
  const saveRef = useRef(save);
  useEffect(() => {
    saveRef.current = save;
  });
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

  /** Wraps the selection (or prefixes the lines it touches) in the body. */
  function mark(kind: Mark) {
    const el = bodyRef.current;
    if (!el || !form) return;
    setPane("write");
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
      insert = (block || "Judul")
        .split("\n")
        .map((l, i) => `${kind === "ol" ? `${i + 1}. ` : prefix}${l.replace(/^(#{1,3}\s+|[-*]\s+|\d+[.)]\s+|>\s?)/, "")}`)
        .join("\n");
    }
    set("body", value.slice(0, from) + insert + value.slice(e));
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(from + insert.length, from + insert.length);
    });
  }

  /** The toolbar is one tab stop; arrow keys move between its buttons. */
  function onToolKey(e: React.KeyboardEvent, i: number) {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    const to = e.key === "Home" ? 0 : e.key === "End" ? TOOLS.length - 1 : step ? (i + step + TOOLS.length) % TOOLS.length : -1;
    if (to < 0) return;
    e.preventDefault();
    setTool(to);
    toolRefs.current[to]?.focus();
  }

  async function insertImage() {
    const el = bodyRef.current;
    if (!form || !image) return;
    setBusy(true);
    try {
      const { markdown } = await staffBlog.uploadImage(image, id, alt.trim());
      const at = el ? el.selectionEnd : form.body.length;
      const v = form.body;
      const line = `${v.slice(0, at).endsWith("\n") || at === 0 ? "" : "\n\n"}${markdown}\n\n`;
      set("body", v.slice(0, at) + line + v.slice(at));
      setImage(null);
      toast({ tone: "success", message: "Gambar ditambahkan." });
    } catch (e) {
      toast({ tone: "error", message: staffError(e, t) });
    } finally {
      setBusy(false);
    }
  }

  async function setCover(file: File) {
    setBusy(true);
    try {
      const a = await staffBlog.setCover(id, file);
      setArticle((prev) => (prev ? { ...prev, cover: a.cover, updated_at: a.updated_at } : a));
      toast({ tone: "success", message: "Sampul diganti." });
    } catch (e) {
      toast({ tone: "error", message: staffError(e, t) });
    } finally {
      setBusy(false);
    }
  }

  async function removeCover() {
    try {
      const a = await staffBlog.removeCover(id);
      setArticle((prev) => (prev ? { ...prev, cover: a.cover } : a));
    } catch (e) {
      toast({ tone: "error", message: staffError(e, t) });
    }
  }

  async function remove() {
    try {
      await staffBlog.remove(id);
      router.push("/staf/blog");
    } catch (e) {
      setDeleting(false);
      toast({ tone: "error", message: staffError(e, t) });
    }
  }

  const crumb = (
    <Link
      href="/staf/blog"
      className="bo-a bo-crumb"
      onClick={(e) => {
        if (!dirty) return;
        e.preventDefault();
        setLeaving(true);
      }}
    >
      <ArrowLeft size={20} aria-hidden /> Semua artikel
    </Link>
  );

  if (!user) return null;
  if (!article || !form)
    return (
      <>
        {crumb}
        {loadError ? <ErrorNote error={loadError} onRetry={load} /> : <Skeleton height={480} radius="md" />}
      </>
    );

  const state = article.state;
  const future = !!when && Date.parse(`${when}:00+07:00`) > Date.now();
  const err = (k: string) => errors[k] || undefined;

  return (
    <>
      {crumb}
      <h1 className="sr-only">Ubah artikel: {form.title || "tanpa judul"}</h1>
      <div className="st-editor">
        <div className="st-editor-main">
          <Field label="Judul" error={err("title")}>
            <Input className="st-title-input" value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="Judul artikel" maxLength={140} />
          </Field>
          <Field label="Ringkasan" error={err("excerpt")} help={`${n(form.excerpt.length)}/200 · tampil di bawah judul, di kartu, dan sebagai deskripsi di Google.`}>
            <Textarea value={form.excerpt} onChange={(e) => set("excerpt", e.target.value)} maxLength={200} rows={2}
              placeholder="Ringkasan satu-dua kalimat." />
          </Field>

          <div className="st-pane-switch">
            <SegmentedControl<"write" | "preview">
              label="Isi artikel"
              options={[{ value: "write", label: "Tulis" }, { value: "preview", label: "Pratinjau" }]}
              value={pane}
              onChange={setPane}
            />
          </div>
          {preview && <p className="bo-small">{n(preview.words)} kata · {n(preview.reading_minutes)} menit baca</p>}

          <div className={`st-panes show-${pane}`}>
            <div className="st-write">
              <Field label="Isi" error={err("body")}>
                <div className="st-tools" role="toolbar" aria-label="Format">
                  {TOOLS.map((tl, i) => (
                    <button
                      key={tl.mark}
                      ref={(el) => { toolRefs.current[i] = el; }}
                      type="button"
                      className="btn btn-dense"
                      tabIndex={i === tool ? 0 : -1}
                      disabled={tl.mark === "image" && busy}
                      onKeyDown={(e) => onToolKey(e, i)}
                      onFocus={() => setTool(i)}
                      onClick={() => (tl.mark === "image" ? imageInput.current?.click() : mark(tl.mark))}
                    >
                      <tl.icon size={16} className="icon" aria-hidden />
                      {tl.label}
                    </button>
                  ))}
                </div>
                <Textarea
                  ref={bodyRef}
                  className="st-body"
                  value={form.body}
                  onChange={(e) => set("body", e.target.value)}
                  placeholder={"Tulis di sini.\n\n## Judul bagian\n\nParagraf biasa. **Tebal**, *miring*, [tautan](https://…).\n\n- daftar\n\n> kutipan"}
                  spellCheck
                />
              </Field>
              <input
                ref={imageInput}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                hidden
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (f) {
                    setAlt("");
                    setImage(f);
                  }
                }}
              />
            </div>
            <section className="st-preview" aria-label="Pratinjau">
              {/* Safe: rendered and escaped by the server (backend blog/markdown.py). */}
              {preview?.html ? (
                <div className="bl-prose" dangerouslySetInnerHTML={{ __html: preview.html }} />
              ) : (
                <p className="bo-small">Pratinjau muncul di sini.</p>
              )}
            </section>
          </div>
        </div>

        <aside className="st-side" aria-label="Pengaturan artikel">
          <Panel title="Terbit">
            <p className="bo-row">
              <StatusPill map={ARTICLE_STATUS} status={state} />
              {state !== "draft" && <span className="bo-small">{dateTime(article.published_at)}</span>}
            </p>
            <Field label="Waktu terbit (WIB)" error={err("published_at")} help="Kosongkan untuk terbit sekarang. Waktu di masa depan menjadwalkan artikel.">
              <Input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
            </Field>
            <div className="bo-row">
              <Button disabled={busy || !dirty} keepFocus onClick={() => save({}, "Tersimpan")}>Simpan</Button>
              {future ? (
                <Button variant="filled" loading={busy} onClick={() => save({ status: "published", published_at: when }, "Dijadwalkan")}>
                  {state === "scheduled" ? "Perbarui jadwal" : "Jadwalkan"}
                </Button>
              ) : (
                <Button variant="filled" loading={busy}
                  onClick={() => save({ status: "published", published_at: when || null }, state === "live" ? "Diperbarui" : "Terbit")}>
                  {state === "live" ? "Perbarui" : "Terbitkan"}
                </Button>
              )}
            </div>
            {state !== "draft" && (
              <span><Button variant="text" disabled={busy} onClick={() => save({ status: "draft" }, "Kembali jadi draf")}>Tarik kembali jadi draf</Button></span>
            )}
            {state === "live" && (
              <a className="bo-a" href={`/blog/${article.slug}`} target="_blank" rel="noopener">
                Lihat artikel <ExternalLink size={16} aria-hidden />
              </a>
            )}
          </Panel>

          <Panel title="Sampul">
            {article.cover ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="st-cover" src={article.cover} alt="" />
            ) : (
              <p className="bo-small">Belum ada. Gambar mendatar (3:2) paling bagus; juga tampil di pratinjau WhatsApp.</p>
            )}
            <div className="bo-row">
              <label className="btn btn-dense">
                <Upload className="icon" aria-hidden /> {article.cover ? "Ganti sampul" : "Unggah sampul"}
                <input type="file" accept="image/jpeg,image/png,image/webp" hidden
                  onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) setCover(f); }} />
              </label>
              {article.cover && <Button variant="text" size={40} onClick={removeCover}>Lepas sampul</Button>}
            </div>
            <Field label="Teks alt sampul">
              <Input value={form.cover_alt} onChange={(e) => set("cover_alt", e.target.value)} maxLength={160} placeholder="Apa yang terlihat di gambar" />
            </Field>
          </Panel>

          <Panel title="Detail">
            <Field label="Kategori">
              <Select value={form.category} onChange={(e) => set("category", e.target.value)}>
                {article.options.categories.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
              </Select>
            </Field>
            <Field label="Penulis">
              <Input value={form.author_name} onChange={(e) => set("author_name", e.target.value)} maxLength={80} />
            </Field>
            <Field label="Alamat" error={err("slug")} help={state === "live" ? "Artikel yang sudah terbit tidak bisa ganti alamat." : `Tampil sebagai /blog/${form.slug || "…"}.`}>
              <Input value={form.slug} onChange={(e) => set("slug", e.target.value)} disabled={state === "live"} maxLength={120} />
            </Field>
            <Field label="Judul di Google" help={`${n(form.seo_title.length)}/70`}>
              <Input value={form.seo_title} onChange={(e) => set("seo_title", e.target.value)} maxLength={70} placeholder={form.title} />
            </Field>
            <div className="st-serp" role="group" aria-label="Contoh di hasil pencarian">
              <span>jejaksilsilah.id › blog › {form.slug}</span>
              <b>{form.seo_title || form.title} · Jejak Silsilah</b>
              <span>{form.excerpt || "Tulis ringkasan supaya deskripsi di Google rapi."}</span>
            </div>
          </Panel>

          <Panel title="Pembaca">
            <dl className="bo-facts">
              <div><dt>Dibaca</dt><dd>{n(article.stats.views)}</dd></div>
              <div><dt>{article.stats.days} hari</dt><dd>{n(article.stats.views_period)}</dd></div>
              <div><dt>Dibagikan</dt><dd>{n(article.stats.shares)}</dd></div>
            </dl>
          </Panel>

          {article.options.can_delete && (
            <span><Button variant="danger" icon={Trash2} onClick={() => setDeleting(true)}>Hapus artikel</Button></span>
          )}
        </aside>
      </div>

      <Dialog
        open={!!image}
        onClose={() => setImage(null)}
        title="Teks alternatif gambar"
        width={440}
        footer={
          <>
            <Button onClick={() => setImage(null)}>Batal</Button>
            <Button variant="filled" loading={busy} onClick={insertImage}>Sisipkan gambar</Button>
          </>
        }
      >
        <Field label="Apa yang terlihat di gambar?" help="Dibaca oleh pembaca layar dan mesin pencari.">
          <Input value={alt} onChange={(e) => setAlt(e.target.value)} maxLength={160}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); insertImage(); } }} />
        </Field>
      </Dialog>
      <ConfirmDialog
        open={deleting}
        title={`Hapus “${article.title}”?`}
        body="Artikel hilang untuk selamanya. Ini tidak bisa dibatalkan."
        confirmLabel="Hapus artikel"
        danger
        onConfirm={remove}
        onCancel={() => setDeleting(false)}
      />
      <ConfirmDialog
        open={leaving}
        title="Buang perubahan?"
        body="Perubahan yang belum disimpan akan hilang."
        confirmLabel="Buang"
        danger
        onConfirm={() => {
          setLeaving(false);
          router.push("/staf/blog");
        }}
        onCancel={() => setLeaving(false)}
      />
    </>
  );
}
