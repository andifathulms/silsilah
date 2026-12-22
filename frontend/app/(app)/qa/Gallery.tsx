"use client";

import { useEffect, useRef, useState } from "react";
import { Archive, ArrowDown, ArrowLeftRight, ArrowUp, Copy, Heart, Info, Pencil, Plus, Trash2, Users } from "lucide-react";
import GarisKeluarga from "@/components/brand/GarisKeluarga";
import Mark from "@/components/brand/Mark";
import Wordmark from "@/components/brand/Wordmark";
import Avatar from "@/components/ui/Avatar";
import BottomSheet, { type Detent } from "@/components/ui/BottomSheet";
import Button from "@/components/ui/Button";
import Breadcrumbs from "@/components/ui/Breadcrumbs";
import Card from "@/components/ui/Card";
import Checkbox from "@/components/ui/Checkbox";
import Chip, { ChipGroup } from "@/components/ui/Chip";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import CountBadge from "@/components/ui/CountBadge";
import DateInput, { type DateValue } from "@/components/ui/DateInput";
import DateText from "@/components/ui/DateText";
import Dialog from "@/components/ui/Dialog";
import { useFeedback } from "@/components/ui/Feedback";
import Field, { Input, Select, Textarea } from "@/components/ui/Field";
import GenderChoice, { type GenderValue } from "@/components/ui/GenderChoice";
import GenderGlyph from "@/components/ui/GenderGlyph";
import IconButton from "@/components/ui/IconButton";
import Lightbox from "@/components/ui/Lightbox";
import Menu, { MenuItem, MenuLabel, MenuSeparator } from "@/components/ui/Menu";
import NoticeRow from "@/components/ui/NoticeRow";
import PageHeader from "@/components/ui/PageHeader";
import PersonPicker, { usePersonIndex } from "@/components/ui/PersonPicker";
import PersonRow from "@/components/ui/PersonRow";
import Popover from "@/components/ui/Popover";
import RadioGroup from "@/components/ui/Radio";
import RadioCardGroup from "@/components/ui/RadioCard";
import SegmentedControl from "@/components/ui/SegmentedControl";
import StatusPill from "@/components/ui/StatusPill";
import EmptyState from "@/components/ui/states/EmptyState";
import ErrorState from "@/components/ui/states/ErrorState";
import Skeleton from "@/components/ui/states/Skeleton";
import Switch from "@/components/ui/Switch";
import Tabs, { TabPanel } from "@/components/ui/Tabs";
import Tag from "@/components/ui/Tag";
import SearchField from "@/components/ui/SearchField";
import PlanMeter from "@/components/billing/PlanMeter";
import ThemeChoice from "@/components/chrome/ThemeChoice";
import LanguageChoice from "@/components/chrome/LanguageChoice";
import SiteHeader from "@/components/chrome/SiteHeader";
import ContextBar from "@/components/workspace/ContextBar";
import SheetAddFooter from "@/components/workspace/SheetAddFooter";
import { lifeLine, lifespan, type LifeFields } from "@/lib/format";
import { ApiError } from "@/lib/api";
import type { Person, Relationship } from "@/lib/types";

const living = (o: Partial<LifeFields>): LifeFields => ({ is_living: true, birth_date: null, death_date: null, ...o });
const LIFE: [string, LifeFields][] = [
  ["Hidup, tanggal lengkap", living({ birth_date: "1965-11-02" })],
  ["Sudah wafat, tanggal lengkap", living({ is_living: false, birth_date: "1940-03-12", death_date: "2015-06-01" })],
  ["Perkiraan", living({ is_living: false, birth_date: "1943-01-01", birth_date_precision: "about", death_date: "2020-01-15" })],
  ["Sudah wafat, tahun belum diisi", living({ is_living: false })],
  ["Disembunyikan", living({ _private_redacted: true })],
];
const person = (id: number, name: string, gender: string, title_prefix = "", title_suffix = "") => ({ id, name, gender, title_prefix, title_suffix });
const AHMAD = person(3, "Ahmad Rahman", "male");
const SITI = person(2, "Ibu Siti Rahmawati Nasution", "female", "Hj.");
const GILANG = person(13, "Gilang", "");

/** One specimen block. `id` is what BOARDS §2.2 item 10 calls the row. */
function Row({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={`qa-${id}`} data-row={id} style={{ display: "grid", gap: "var(--s-4)" }}>
      <h2 id={`qa-${id}`}>{title}</h2>
      {children}
    </section>
  );
}
const Line = ({ children }: { children: React.ReactNode }) => (
  <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--s-3)" }}>{children}</div>
);

/** A DateInput holding its own value. `script` types into it after mount, as a reader would, for the states that
 *  only typing reaches (a lone year, a month without a day, a day that does not exist). */
type Step = { day?: string; month?: string; year?: string; chip?: string; leave?: boolean };
function DemoDate({ label, start = { date: null, precision: "exact" }, script }: { label: string; start?: DateValue; script?: Step[] }) {
  const [value, setValue] = useState<DateValue>(start);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root || !script) return;
    let stop = false;
    const tick = () => new Promise((r) => setTimeout(r, 30));
    const type = (el: HTMLInputElement, v: string) => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(el, v);
      el.dispatchEvent(new Event("input", { bubbles: true }));
    };
    (async () => {
      for (const step of script) {
        if (stop) return;
        const [day, year] = root.querySelectorAll<HTMLInputElement>("input");
        const month = root.querySelector<HTMLButtonElement>(".date-month")!;
        if (step.day) type(day, step.day);
        if (step.month)
          for (const key of step.month) {
            month.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
            await tick();
          }
        if (step.year) type(year, step.year);
        if (step.chip) [...root.querySelectorAll<HTMLButtonElement>('[role="radio"]')].find((b) => b.textContent === step.chip)?.click();
        if (step.leave) {
          if (root.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
          else root.querySelector(".date-input")!.dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: null }));
        }
        await tick();
      }
    })();
    return () => {
      stop = true;
    };
  }, [script]);
  return (
    <div ref={ref} style={{ maxWidth: 400 }}>
      <DateInput label={label} value={value} onChange={setValue} />
    </div>
  );
}
const YEAR_ONLY: Step[] = [{ year: "2011" }, { leave: true }];
const UNKNOWN: Step[] = [{ chip: "Tidak diketahui" }];
const NEED_DAY: Step[] = [{ month: "jun" }, { year: "1995" }, { leave: true }];
const NOT_REAL: Step[] = [{ day: "31" }, { month: "feb" }, { year: "2001" }, { leave: true }];
function DemoGender({ start }: { start: GenderValue }) {
  const [value, setValue] = useState<GenderValue>(start);
  return <GenderChoice value={value} onChange={setValue} />;
}

/** Six people of the Rahman family (BOARDS §1), written here: the pickers need no API. */
const rahman = (id: number, name: string, gender: string, birth: string, extra: Partial<Person> = {}): Person => ({
  id, tree: 1, name, gender, birth_date: birth, death_date: null, is_living: true, photo: null, notes: null,
  is_archived: false, created_at: "2026-01-01T00:00:00Z", birth_date_precision: "exact", ...extra,
});
const RAHMAN: Person[] = [
  rahman(3, "Ahmad Rahman", "male", "1965-11-02"),
  rahman(4, "Nadia", "female", "1968-04-20"),
  rahman(5, "Rina", "female", "1972-09-14"),
  rahman(6, "Dewi Rahman", "female", "1968-02-10", { title_suffix: "S.Pd." }),
  rahman(7, "Budi", "male", "1992-06-01"),
  rahman(8, "Citra", "female", "1995-03-08"),
];
const link = (id: number, type: "spouse" | "parent_child", a: number, b: number): Relationship => ({
  id, tree: 1, type, person_a: a, person_b: b, start_date: null, end_date: null, is_biological: type === "parent_child" ? true : null,
});
const RAHMAN_LINKS: Relationship[] = [
  link(1, "spouse", 3, 4), link(2, "spouse", 3, 5),
  link(3, "parent_child", 3, 7), link(4, "parent_child", 4, 7), link(5, "parent_child", 3, 8), link(6, "parent_child", 4, 8),
];
const NOT_BUDI = new Map([[7, "Tidak bisa: keturunan Nadia"]]);
/** Two drawn pictures (no people) for the Lightbox example. */
const picture = (fill: string, shape: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480" viewBox="0 0 640 480"><rect width="640" height="480" fill="${fill}"/>${shape}</svg>`)}`;
const PICTURES = [
  { src: picture("honeydew", '<circle cx="320" cy="240" r="120" fill="seagreen"/>'), alt: "Lingkaran hijau", caption: "Contoh gambar pertama" },
  { src: picture("beige", '<rect x="200" y="140" width="240" height="200" fill="darkslategray"/>'), alt: "Persegi hijau tua", caption: "Contoh gambar kedua" },
];
function DemoLightbox() {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <Line>
      {PICTURES.map((p, i) => (
        <Button key={i} onClick={() => setOpen(i)}>{`Buka gambar ${i + 1}`}</Button>
      ))}
      {open != null && <Lightbox images={PICTURES} index={open} onIndexChange={setOpen} onClose={() => setOpen(null)} />}
    </Line>
  );
}

function DemoPickers() {
  const index = usePersonIndex(RAHMAN, RAHMAN_LINKS);
  const [ahmad, setAhmad] = useState<number | null>(3);
  const [who, setWho] = useState<number | null>(null);
  const [father, setFather] = useState<number | null>(null);
  const typed = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const input = typed.current?.querySelector<HTMLInputElement>("input");
    if (!input) return;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, "Bud");
    input.dispatchEvent(new Event("input", { bubbles: true }));
  }, []);
  return (
    <div style={{ display: "grid", gap: "var(--s-6)", maxWidth: 400 }}>
      <PersonPicker people={RAHMAN} relationships={RAHMAN_LINKS} index={index} label="Ayah" value={ahmad} onChange={setAhmad} />
      <PersonPicker people={RAHMAN} relationships={RAHMAN_LINKS} index={index} label="Tambah keluarga untuk siapa?" value={who} onChange={setWho} inline youId={6} recent={[3, 8]} />
      <div ref={typed}>
        <PersonPicker people={RAHMAN} relationships={RAHMAN_LINKS} index={index} anchorId={4} label="Ayah Nadia" value={father} onChange={setFather} inline exclude={NOT_BUDI} />
      </div>
    </div>
  );
}

export default function Gallery({ theme }: { theme?: "light" | "dark" }) {
  useEffect(() => {
    if (theme) document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);
  const { toast, confirm } = useFeedback();
  const [busy, setBusy] = useState(false);
  const [view, setView] = useState("garis");
  const [tab, setTab] = useState("ringkasan");
  const [chips, setChips] = useState<string[]>(["tanggal"]);
  const [checked, setChecked] = useState(true);
  const [mother, setMother] = useState<string | null>("rina");
  const [role, setRole] = useState<string | null>("viewer");
  const [relKind, setRelKind] = useState<string | null>(null);
  const [dialog, setDialog] = useState(false);
  const [ask, setAsk] = useState(false);
  const [pop, setPop] = useState(false);
  const [sheet, setSheet] = useState<Detent | null>(null);
  const [picked, setPicked] = useState(3);
  const popAnchor = useRef<HTMLDivElement>(null);

  return (
    <main data-testid="qa-gallery" className="page-content" style={{ display: "grid", gap: "var(--s-9)", paddingBlock: "var(--s-7)" }}>
      <PageHeader overline="Keluarga Besar Rahman" title="Komponen dasar" subtitle="Setiap komponen dalam setiap keadaannya." actions={<Button icon={Plus}>Tambah orang</Button>} />

      <Row id="1" title="1 Button">
        <Line>
          <Button variant="filled" icon={Plus}>Tambah orang</Button>
          <Button icon={Pencil}>Ubah</Button>
          <Button variant="text">Buka profil</Button>
          <Button variant="danger" icon={Trash2}>Hapus hubungan</Button>
          <Button count={2}>Usulan</Button>
          <Button iconEnd={ArrowDown} href="/qa">Tautan</Button>
        </Line>
        <Line>
          <Button size={40}>Tinjau</Button>
          <Button size={56} variant="filled">Simpan</Button>
          <Button variant="filled" disabled>Simpan</Button>
          <Button disabled>Ubah</Button>
          <Button variant="text" disabled>Buka profil</Button>
          <Button href="/qa" disabled>Tautan mati</Button>
        </Line>
        <Line>
          <Button disabled reason="Ayah dan ibu sudah ada">Orang tua</Button>
          <Button variant="filled" disabled reason="Tulis nama dulu">Tambah anak</Button>
          <Button href="/qa" disabled reason="Tunggu 42 detik.">Kirim ulang</Button>
          <Button variant="filled" loading={busy} onClick={() => { setBusy(true); setTimeout(() => setBusy(false), 3000); }}>Coba memuat</Button>
        </Line>
        <div style={{ background: "var(--deep)", padding: "var(--s-5)", borderRadius: "var(--r-md)" }}>
          <Button variant="deep">Buka pohon</Button>
        </div>
      </Row>

      <Row id="2" title="2 IconButton">
        <Line>
          <IconButton kind="close" label="Tutup" />
          <IconButton kind="zoom-out" label="Perkecil" disabled />
          <IconButton kind="zoom-in" label="Perbesar" />
          <IconButton kind="search" label="Cari" pressed />
          <IconButton kind="more" label="Menu lainnya" size={40} />
          <IconButton kind="menu" label="Buka menu" size={40} />
        </Line>
      </Row>

      <Row id="3" title="3 Field">
        <div style={{ display: "grid", gap: "var(--s-5)", maxWidth: 440 }}>
          <Field label="Nama anak" help="Satu nama per baris untuk menambah beberapa sekaligus."><Input defaultValue="Gilang" /></Field>
          <Field label="Nama pasangan"><Input placeholder="mis. Citra" /></Field>
          <Field label="Nama ayah" error="Tulis setidaknya satu nama."><Input /></Field>
          <Field label="Nama ibu"><Input disabled defaultValue="Rina" /></Field>
          <Field label="Catatan"><Textarea defaultValue="Tahun 1962 Bapak berangkat naik kereta." /></Field>
          <Field label="Peran"><Select defaultValue="Pembaca"><option>Pembaca</option><option>Kontributor</option></Select></Field>
        </div>
      </Row>

      <Row id="4" title="4 Checkbox, RadioGroup, Switch">
        <div>
          <Checkbox checked={checked} onChange={setChecked} label="Saya konfirmasi setiap orang sebelum bergabung" help="Permintaan masuk ke Kotak masuk Anda." />
          <Checkbox checked disabled onChange={() => {}} label="Terkunci dan terpilih" />
          <Checkbox checked={false} disabled reason="Ada di paket Keluarga" onChange={() => {}} label="Cetak tanpa tanda air" />
          <Switch checked={checked} onChange={setChecked} label="Perubahan Kontributor perlu persetujuan saya" stateWords={["Aktif", "Mati"]} />
          <Switch checked={false} disabled reason="Hanya pemilik yang bisa mengubah" onChange={() => {}} label="Tautan publik" />
        </div>
        <RadioGroup
          label="Dengan siapa?"
          value={mother}
          onChange={setMother}
          options={[
            { value: "rina", label: "Rina", help: "menikah 2003 – sekarang" },
            { value: "nadia", label: "Nadia", help: "menikah 1990 – 2001" },
            { value: "hana", label: "Hana", disabled: true, reason: "Tidak bisa: keturunan Ahmad Rahman" },
          ]}
        />
      </Row>

      <Row id="5" title="5 SegmentedControl">
        <SegmentedControl
          label="Tampilan"
          value={view}
          onChange={setView}
          options={[{ value: "garis", label: "Garis keturunan" }, { value: "semua", label: "Semua" }, { value: "leluhur", label: "Leluhur" }, { value: "keturunan", label: "Keturunan", disabled: true }]}
        />
      </Row>

      <Row id="6" title="6 Tabs">
        <Tabs
          label="Bagian profil"
          idPrefix="qa"
          active={tab}
          onChange={setTab}
          tabs={[{ id: "ringkasan", label: "Ringkasan" }, { id: "keluarga", label: "Keluarga", count: 7 }, { id: "lini", label: "Lini masa" }, { id: "kenangan", label: "Kenangan" }, { id: "riwayat", label: "Riwayat" }]}
        />
        {["ringkasan", "keluarga", "lini", "kenangan", "riwayat"].map((id) => (
          <TabPanel key={id} id={id} active={tab} idPrefix="qa"><p>Isi tab ini.</p></TabPanel>
        ))}
      </Row>

      <Row id="7" title="7 Chip">
        <ChipGroup label="Yang diubah" multiple value={chips} onChange={setChips} options={[{ value: "nama", label: "Nama" }, { value: "tanggal", label: "Tanggal" }, { value: "orangtua", label: "Orang tua", count: 2 }, { value: "jawa", label: "Jawa", disabled: true }]} />
        <Line><Chip icon={Users}>Masih hidup</Chip></Line>
      </Row>

      <Row id="8-10" title="8-10 Tag, CountBadge, StatusPill">
        <Line>
          <Tag>Keluarga</Tag><Tag variant="contoh">Contoh</Tag><Tag variant="pending">Usulan</Tag><Tag variant="success">Disetujui</Tag><Tag variant="info">Disarankan</Tag><Tag variant="danger">Gagal</Tag>
          <span>Usulan <CountBadge n={2} label="2 usulan" /></span>
        </Line>
        <Line>
          <StatusPill status="danger">Gagal disimpan</StatusPill><StatusPill status="pending">Menunggu persetujuan</StatusPill>
          <StatusPill status="success">Tersimpan</StatusPill><StatusPill status="info">Tautan disalin</StatusPill>
        </Line>
      </Row>

      <Row id="11" title="11 NoticeRow">
        <NoticeRow tone="pending" action={{ label: "Tinjau", onClick: () => {} }} onDismiss={() => {}}>1 usulan menunggu persetujuan Anda<span className="rest"> · Kirana, anak Citra, diusulkan oleh Budi</span></NoticeRow>
        <NoticeRow tone="info">Anda sedang melihat pohon contoh.</NoticeRow>
      </Row>

      <Row id="12" title="12 Toast">
        <Line>
          <Button onClick={() => toast({ message: "Tautan disalin" })}>Toast biasa</Button>
          <Button onClick={() => toast({ tone: "success", message: "Gilang ditambahkan sebagai anak Ahmad Rahman & Rina", action: { label: "Urungkan", onAction: () => {} } })}>Toast dengan Urungkan</Button>
          <Button onClick={() => toast({ tone: "error", message: "Gagal disimpan. Coba lagi." })}>Toast galat</Button>
        </Line>
      </Row>

      <Row id="13-15" title="13-15 Dialog, BottomSheet, Menu, Popover, ConfirmDialog">
        <Line>
          <Button onClick={() => setDialog(true)} data-testid="qa-open-dialog">Buka dialog</Button>
          <Button onClick={() => setAsk(true)} data-testid="qa-open-confirm">Buka konfirmasi</Button>
          <Button onClick={() => confirm({ title: "Hapus pohon ini?", body: "Semua orang dan foto di dalamnya ikut terhapus.", confirmLabel: "Hapus pohon", danger: true, requireText: "Trah Wiryo" })}>Konfirmasi dengan nama</Button>
          <Button onClick={() => setSheet("half")} data-testid="qa-open-sheet">Buka lembar bawah</Button>
          <div ref={popAnchor}><Button onClick={() => setPop(!pop)} data-testid="qa-open-popover">Keterangan</Button></div>
          <Menu trigger="Menu" label="Menu lainnya" align="start" triggerClassName="btn">
            <MenuLabel>Ahmad Rahman</MenuLabel>
            <MenuItem icon={<Pencil />} onSelect={() => {}}>Ubah</MenuItem>
            <MenuItem icon={<Copy />} hint="⌘C" onSelect={() => {}}>Salin tautan</MenuItem>
            <MenuItem disabled>Ciutkan anak</MenuItem>
            <MenuSeparator />
            <MenuItem icon={<Archive />} danger onSelect={() => {}}>Arsipkan Ahmad Rahman</MenuItem>
          </Menu>
        </Line>
        <Dialog
          open={dialog}
          onClose={() => setDialog(false)}
          title="Ubah pernikahan"
          isDirty={() => true}
          footer={<><Button onClick={() => setDialog(false)}>Batal</Button><Button variant="filled" onClick={() => { setDialog(false); toast({ tone: "success", message: "Tersimpan" }); }}>Simpan perubahan</Button></>}
        >
          <Field label="Tahun menikah"><Input defaultValue="1990" inputMode="numeric" /></Field>
          <Field label="Catatan pernikahan"><Textarea /></Field>
        </Dialog>
        <ConfirmDialog open={ask} title="Hapus hubungan ini?" body="Budi tidak lagi tercatat sebagai anak Nadia. Orang-orangnya tetap ada." confirmLabel="Hapus hubungan" danger onConfirm={() => setAsk(false)} onCancel={() => setAsk(false)} />
        <Popover open={pop} onClose={() => setPop(false)} anchorRef={popAnchor} title="Keterangan"><p className="mb-0">Bingkai ganda berarti sudah wafat.</p></Popover>
        {sheet && (
          <BottomSheet detent={sheet} onDetentChange={setSheet} label="Ahmad Rahman" testId="qa-sheet">
            <div style={{ display: "grid", gap: "var(--s-4)" }}>
              <h3>Ahmad Rahman</h3>
              <p className="num mb-0">Lahir 2 November 1965 · 61 tahun</p>
              <Button onClick={() => setSheet(null)}>Tutup lembar</Button>
            </div>
          </BottomSheet>
        )}
      </Row>

      <Row id="16-19" title="16-19 Card, PersonRow, Avatar, GenderGlyph">
        <div style={{ display: "grid", gap: "var(--s-4)", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))" }}>
          <Card><h3>Kartu diam</h3><p className="mb-0">12 orang · 4 generasi</p></Card>
          <Card interactive><h3>Kartu yang bisa ditekan</h3><p className="mb-0">Diubah 2 jam lalu</p></Card>
        </div>
        <div style={{ maxWidth: 400 }}>
          <PersonRow person={AHMAD} meta="lahir 1965" selected={picked === 3} onSelect={setPicked} />
          <PersonRow person={SITI} meta="± 1943–2020" selected={picked === 2} onSelect={setPicked} />
          <PersonRow person={GILANG} reason="Tidak bisa: keturunan Nadia" onSelect={setPicked} />
        </div>
        <Line>
          <Avatar person={AHMAD} /><Avatar person={{ name: "Dewi Rahman", gender: "female" }} /><Avatar person={GILANG} />
          <Avatar person={AHMAD} size={40} /><Avatar person={SITI} size={32} />
          <GenderGlyph gender="male" title="Laki-laki" /><GenderGlyph gender="female" title="Perempuan" /><GenderGlyph gender="" title="Jenis kelamin belum diisi" />
          <GenderGlyph gender="male" size={16} /><GenderGlyph gender="female" size={16} /><GenderGlyph gender="" size={16} />
        </Line>
      </Row>

      <Row id="28-29" title="28-29 Skeleton, EmptyState, ErrorState">
        <div style={{ display: "grid", gap: "var(--s-3)", maxWidth: 352 }}><Skeleton width={120} height={14} /><Skeleton height={48} radius="md" /><Skeleton width="60%" /></div>
        <EmptyState title="Belum ada kode aktif" body="Buat undangan, lalu kirim lewat WhatsApp ke grup keluarga." action={<Button>Buat undangan</Button>} />
        <EmptyState align="start" title="Belum ada peristiwa lain." body="Catat sekolah, pekerjaan, pindah rumah, atau naik haji agar kisahnya lengkap." action={<Button icon={Plus}>Tambah peristiwa</Button>} />
        <ErrorState level="section" error={new ApiError("x", 500, null)} onRetry={() => {}} />
      </Row>

      <Row id="30" title="30 Mark, Wordmark, GarisKeluarga">
        <Line><Wordmark href="/" /><Mark size={32} title="Jejak Silsilah" /><Mark size={16} /><GarisKeluarga on="light" size="empty" /></Line>
        <div style={{ background: "var(--deep)", padding: "var(--s-5)", borderRadius: "var(--r-md)" }}><Line><Wordmark tone="deep" /><GarisKeluarga on="deep" size="cover-phone" /></Line></div>
      </Row>

      <Row id="22" title="22 ContextBar">
        <div style={{ display: "grid", gap: "var(--s-4)", justifyItems: "start", overflowX: "auto" }}>
          <ContextBar personName="Ahmad Rahman" showLabel onAdd={(kind) => toast({ message: `Tambah: ${kind}` })} disabled={{ parent: "Ayah dan ibu sudah ada" }} />
          <ContextBar personName="Ahmad Rahman" showLabel={false} onAdd={(kind) => toast({ message: `Tambah: ${kind}` })} />
          <ContextBar personName="Dewi Rahman" showLabel={false} onAdd={(kind) => toast({ message: `Tambah: ${kind}` })} locked={{ parent: "Batas paket Gratis", child: "Batas paket Gratis" }} />
        </div>
      </Row>

      <Row id="23" title="23 SheetAddFooter">
        <div style={{ display: "grid", gap: "var(--s-5)", maxWidth: 390 }}>
          {(["peek", "half", "full"] as const).map((d) => (
            <SheetAddFooter
              key={d}
              personName="Ahmad Rahman"
              detent={d}
              onAdd={(kind) => toast({ message: `Tambah: ${kind}` })}
              disabled={{ parent: "Ayah dan ibu sudah ada" }}
              locked={d === "full" ? { child: "Batas paket Gratis" } : undefined}
              onExpand={() => toast({ message: "Lembar naik ke tengah" })}
              aside={<Button icon={Pencil}>Ubah</Button>}
            />
          ))}
        </div>
      </Row>

      <Row id="35" title="35 Lightbox">
        <DemoLightbox />
      </Row>

      <Row id="27" title="27 SearchField">
        <Line><SearchField placeholder="Cari nama…" kbd onOpen={() => toast({ message: "Pencarian dibuka" })} /></Line>
      </Row>

      <Row id="32" title="32 PlanMeter">
        <div style={{ display: "grid", gap: "var(--s-5)", maxWidth: 400 }}>
          <PlanMeter used={38} max={50} kind="people" />
          <PlanMeter used={46} max={50} kind="people" />
          <PlanMeter used={50} max={50} kind="people" />
          <Line><PlanMeter compact used={46} max={50} kind="people" href="/qa" /><PlanMeter compact used={50} max={50} kind="people" href="/qa" /></Line>
        </div>
      </Row>

      <Row id="theme-lang" title="Tema dan bahasa">
        <div style={{ display: "grid", gap: "var(--s-4)", maxWidth: 400 }}>
          <ThemeChoice />
          <LanguageChoice variant="segmented" />
          <Line><LanguageChoice variant="button" /></Line>
        </div>
      </Row>

      <Row id="site-header" title="SiteHeader">
        <SiteHeader variant="focused" />
        <SiteHeader variant="app" />
        <SiteHeader variant="app" back={{ label: "Keluarga Besar Rahman", href: "/trees" }} />
        <Breadcrumbs items={[{ label: "Pohon saya", href: "/trees" }, { label: "Keluarga Besar Rahman", href: "/trees" }, { label: "Anggota" }]} />
        <div className="outcome" style={{ maxWidth: 480 }}>
          <Info size={20} aria-hidden />
          <div><p>Email/nama pengguna atau kata sandi tidak cocok. Periksa lagi, atau atur ulang kata sandi.</p></div>
        </div>
      </Row>
      <Row id="33" title="33 RadioCardGroup">
        <div style={{ maxWidth: 560, display: "grid", gap: "var(--s-6)" }}>
          <RadioCardGroup label="Peran" name="peran" value={role} onChange={setRole} options={[{ value: "viewer", title: "Pembaca", text: "Melihat pohon dan menyarankan koreksi. Gratis, tanpa batas." }, { value: "editor", title: "Kontributor", text: "Ikut mengisi pohon.", meta: "2 dari 5 terpakai" }]} />
          <RadioCardGroup label="Tambah keluarga untuk Ahmad Rahman" name="jenis" value={relKind} onChange={setRelKind} options={[
            { value: "parent", title: "Orang tua", icon: ArrowUp, disabled: true, reason: "Ayah dan ibu sudah ada" },
            { value: "spouse", title: "Pasangan", text: "Istri atau suami Ahmad Rahman", icon: Heart },
            { value: "child", title: "Anak", text: "Anak kandung, angkat, atau asuh", icon: ArrowDown },
            { value: "sibling", title: "Saudara", text: "Kakak atau adik Ahmad Rahman", icon: ArrowLeftRight },
          ]} />
        </div>
      </Row>

      <Row id="format" title="Angka dan tanggal">
        <ul style={{ margin: 0, paddingLeft: "var(--s-5)" }}>
          {LIFE.map(([name, p]) => <li key={name} className="num">{name}: {lifespan(p)} / {lifeLine(p, "id", "2026-12-13")}</li>)}
          <li>DateText: <DateText date="1965-11-02" />, <DateText date="1965-11-02" long />, <DateText date="1943-01-01" precision="about" /></li>
          <li>Kode: <span className="code">RAHMA-7K4PQ9</span></li>
        </ul>
      </Row>
      <Row id="editor" title="Editor controls">
        <div style={{ display: "grid", gap: "var(--s-6)", maxWidth: 560 }}>
          <DemoGender start="male" />
          <DemoGender start="female" />
          <DemoGender start="" />
          <DemoDate label="Tanggal lahir" />
          <DemoDate label="Tanggal lahir" start={{ date: "2011-08-03", precision: "exact" }} />
          <DemoDate label="Tanggal lahir" script={YEAR_ONLY} />
          <DemoDate label="Tanggal lahir" start={{ date: "1943-01-01", precision: "about" }} />
          <DemoDate label="Tanggal lahir" start={{ date: "1945-01-01", precision: "before" }} />
          <DemoDate label="Tanggal wafat" script={UNKNOWN} />
          <DemoDate label="Tanggal menikah" script={NEED_DAY} />
          <DemoDate label="Tanggal lahir" script={NOT_REAL} />
          <DemoPickers />
        </div>
      </Row>
    </main>
  );
}
