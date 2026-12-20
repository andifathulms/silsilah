import type { Locale } from "./locale.ts";

/** The words of the years-line fit cascade (DECISIONS §12.2): step 2 drops `andaSuffix` from the end of a relation
 * word; steps 3 and 4 replace `shorten[0]` and `shorten[1]` when they are the whole line. */
export interface FitWords {
  andaSuffix: string | null;
  shorten: [string, string][];
}

export type LegendKey =
  | "descent" | "couple" | "divorce" | "widowed" | "coparent" | "adopted" | "raised" | "twins" | "deceased"
  | "gender" | "pending" | "placeholder" | "unknownPerson" | "reference" | "path";

export type ViewKey = "lineage" | "all" | "ancestors" | "descendants";

/** Every string the tree draws or announces (DECISIONS §8, §12.1-§12.3). Templates use {name}-style holes. */
export interface TreeWords {
  redactedLiving: string;
  pending: string;
  archived: string;
  unknownPerson: string;
  shownElsewhere: string;
  you: string;
  fit: FitWords;
  aria: { deceased: string; pending: string; redactedLiving: string; unknownPerson: string; reference: string; you: string; male: string; female: string };
  slot: { pendingEdit: string; centred: string; claimed: string; archived: string };
  chip: { marriageNo: string; rujuk: string; rujukYear: string; until: string; divorce: string; divorceNoYear: string; adopted: string; raised: string; twins: string; pending: string; approved: string; join: string };
  fold: { children: string; child: string; open: string };
  placeholder: { father: string; mother: string };
  legend: { title: string; button: string; close: string; rows: Record<LegendKey, string> };
  zoom: { toolbar: string; zoomIn: string; zoomOut: string; fitAll: string; toMe: string; tooBig: string; readout: string };
  rail: { decade: string };
  views: Record<ViewKey, string>;
  /** The name of the view switch (a radiogroup): "Tampilan". */
  viewsLabel: string;
  canvas: { label: string; describe: string; selected: string; selectedChild: string; and: string; view: string };
}

const ID: TreeWords = {
  redactedLiving: "Masih hidup",
  pending: "Usulan",
  archived: "Diarsipkan",
  unknownPerson: "Belum diketahui",
  shownElsewhere: "sudah tampil",
  you: "Anda",
  fit: { andaSuffix: " Anda", shorten: [["wafat, tahun belum diisi", "wafat"], ["tahun belum diisi", "belum diisi"]] },
  aria: {
    deceased: "sudah wafat",
    pending: "usulan, menunggu persetujuan",
    redactedLiving: "masih hidup",
    unknownPerson: "belum diketahui",
    reference: "{name}, sudah tampil di tempat lain. Ketuk untuk menuju.",
    you: "Anda: ",
    male: "laki-laki",
    female: "perempuan",
  },
  slot: { pendingEdit: "usulan perubahan menunggu", centred: "pusat tampilan", claimed: "Akun keluarga terhubung", archived: "diarsipkan" },
  chip: {
    marriageNo: "ke-{n}", rujuk: "rujuk", rujukYear: "rujuk {year}", until: "hingga {year}", divorce: "cerai {year}",
    divorceNoYear: "cerai", adopted: "angkat", raised: "asuh", twins: "kembar", pending: "Usulan", approved: "Disetujui", join: " · ",
  },
  fold: { children: "{n} anak", child: "1 anak", open: "{text}, buka" },
  placeholder: { father: "Ayah belum diisi", mother: "Ibu belum diisi" },
  legend: {
    title: "Keterangan",
    button: "Keterangan",
    close: "Tutup",
    rows: {
      descent: "Garis keturunan",
      couple: "Menikah",
      divorce: "Bercerai",
      widowed: "Pernikahan berakhir karena wafat",
      coparent: "Orang tua bersama, tanpa garis pernikahan",
      adopted: "Anak angkat",
      raised: "Anak asuh",
      twins: "Kembar",
      deceased: "Sudah wafat (bingkai ganda)",
      gender: "Laki-laki kotak, perempuan bulat, belum diisi belah ketupat",
      pending: "Usulan, menunggu persetujuan",
      placeholder: "Belum diisi",
      unknownPerson: "Belum diketahui siapa",
      reference: "Sudah tampil di tempat lain",
      path: "Jalur orang terpilih",
    },
  },
  zoom: {
    toolbar: "Perbesaran", zoomIn: "Perbesar", zoomOut: "Perkecil", fitAll: "Lihat semua", toMe: "Ke Anda",
    tooBig: "Pohon terlalu besar untuk ditampilkan sekaligus. Gunakan Cari untuk pindah ke seseorang.", readout: "{n}%",
  },
  rail: { decade: "{d}-an" },
  views: { lineage: "Garis keturunan", all: "Semua", ancestors: "Leluhur", descendants: "Keturunan" },
  viewsLabel: "Tampilan",
  canvas: {
    label: "Pohon keluarga {tree}",
    describe: "Gunakan panah untuk berpindah antar orang. Enter untuk memilih.",
    selected: "Dipilih: {name}.",
    selectedChild: "Dipilih: {name}, anak {parents}.",
    and: " dan ",
    view: "Tampilan: {view}, {n} orang.",
  },
};

const EN: TreeWords = {
  redactedLiving: "Living",
  pending: "Proposal",
  archived: "Archived",
  unknownPerson: "Not known",
  shownElsewhere: "already shown",
  you: "You",
  fit: { andaSuffix: null, shorten: [] },
  aria: {
    deceased: "deceased",
    pending: "proposal, waiting for approval",
    redactedLiving: "living",
    unknownPerson: "not known",
    reference: "{name}, already shown elsewhere. Tap to go there.",
    you: "You: ",
    male: "male",
    female: "female",
  },
  slot: { pendingEdit: "proposed change waiting", centred: "centre of the view", claimed: "Family account linked", archived: "archived" },
  chip: {
    marriageNo: "no. {n}", rujuk: "remarried", rujukYear: "remarried {year}", until: "until {year}", divorce: "divorced {year}",
    divorceNoYear: "divorced", adopted: "adopted", raised: "fostered", twins: "twins", pending: "Proposal", approved: "Approved", join: " · ",
  },
  fold: { children: "{n} children", child: "1 child", open: "{text}, open" },
  placeholder: { father: "Father not added yet", mother: "Mother not added yet" },
  legend: {
    title: "Key",
    button: "Key",
    close: "Close",
    rows: {
      descent: "Line of descent",
      couple: "Married",
      divorce: "Divorced",
      widowed: "Marriage ended by death",
      coparent: "Parents together, without a marriage line",
      adopted: "Adopted child",
      raised: "Foster child",
      twins: "Twins",
      deceased: "Deceased (double frame)",
      gender: "Men square, women round, not yet filled in diamond",
      pending: "Proposal, waiting for approval",
      placeholder: "Not filled in yet",
      unknownPerson: "Not known who",
      reference: "Already shown elsewhere",
      path: "Path of the selected person",
    },
  },
  zoom: {
    toolbar: "Zoom", zoomIn: "Zoom in", zoomOut: "Zoom out", fitAll: "Show all", toMe: "To you",
    tooBig: "The tree is too big to show at once. Use Search to go to someone.", readout: "{n}%",
  },
  rail: { decade: "{d}s" },
  views: { lineage: "Family line", all: "Everyone", ancestors: "Ancestors", descendants: "Descendants" },
  viewsLabel: "View",
  canvas: {
    label: "Family tree {tree}",
    describe: "Use the arrow keys to move between people. Enter selects.",
    selected: "Selected: {name}.",
    selectedChild: "Selected: {name}, child of {parents}.",
    and: " and ",
    view: "View: {view}, {n} people.",
  },
};

/** The tree's words in `locale` (Indonesian unless "en"). Pure: no i18n runtime, so server components can use it. */
export function treeWords(locale: Locale): TreeWords {
  return locale === "en" ? EN : ID;
}

/** Fills {holes} in a template: wordFill("ke-{n}", { n: 2 }) === "ke-2". Unknown holes stay as written. */
export function wordFill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}
