import type { Locale } from "./locale";

/** The owner's values: the only place to edit. Each stays a `{{OWNER_…}}` placeholder until the owner supplies it
 * (docs/redesign/OWNER-INPUTS.md Part B); production images are not built while one is left
 * (scripts/check-owner-values.mjs). Policies are written once per language. Never invent one. */
export const OWNER = {
  legalName: "{{OWNER_LEGAL_NAME}}",
  address: "{{OWNER_ADDRESS}}",
  email: "{{OWNER_EMAIL}}",
  /** Digits only, with the country code: 62812… */
  whatsapp: "{{OWNER_WA}}",
  hours: { id: "{{OWNER_HOURS}}", en: "{{OWNER_HOURS}}" },
  effectiveDate: { id: "{{OWNER_EFFECTIVE_DATE}}", en: "{{OWNER_EFFECTIVE_DATE}}" },
  processors: { id: "{{OWNER_PROCESSORS}}", en: "{{OWNER_PROCESSORS}}" },
  pdpStatement: { id: "{{OWNER_PDP_STATEMENT}}", en: "{{OWNER_PDP_STATEMENT}}" },
  retentionPolicy: { id: "{{OWNER_RETENTION_POLICY}}", en: "{{OWNER_RETENTION_POLICY}}" },
  changeNotice: { id: "{{OWNER_CHANGE_NOTICE}}", en: "{{OWNER_CHANGE_NOTICE}}" },
  liability: { id: "{{OWNER_LIABILITY}}", en: "{{OWNER_LIABILITY}}" },
  governingLaw: { id: "{{OWNER_GOVERNING_LAW}}", en: "{{OWNER_GOVERNING_LAW}}" },
  refundPolicy: { id: "{{OWNER_REFUND_POLICY}}", en: "{{OWNER_REFUND_POLICY}}" },
  shippingRule: { id: "{{OWNER_SHIPPING_RULE}}", en: "{{OWNER_SHIPPING_RULE}}" },
  deliveryEstimate: { id: "{{OWNER_DELIVERY_ESTIMATE}}", en: "{{OWNER_DELIVERY_ESTIMATE}}" },
  paymentMethods: { id: "{{OWNER_PAYMENT_METHODS}}", en: "{{OWNER_PAYMENT_METHODS}}" },
};

export type LegalSlug = "privacy" | "terms" | "refunds" | "contact";

export interface LegalSection {
  id: string;
  h: string;
  p: string[];
  list?: string[];
}

export interface LegalDoc {
  title: string;
  /** Under the title. */
  subtitle: string;
  /** Meta description. */
  description: string;
  sections: LegalSection[];
}

const O = OWNER;

export const LEGAL: Record<LegalSlug, Record<Locale, LegalDoc>> = {
  privacy: {
    id: {
      title: "Kebijakan privasi",
      subtitle: `Berlaku sejak ${O.effectiveDate.id}`,
      description: "Data apa yang disimpan Jejak Silsilah, untuk apa, siapa yang bisa melihatnya, dan hak Anda atas data itu.",
      sections: [
        { id: "siapa-kami", h: "Siapa kami", p: [`Jejak Silsilah dikelola oleh ${O.legalName}, ${O.address}. Untuk pertanyaan privasi, hubungi ${O.email}.`] },
        {
          id: "data", h: "Data yang kami simpan", p: ["Kami menyimpan data berikut:"],
          list: [
            "Data akun: nama, email, nama pengguna, dan cara masuk dengan Google bila Anda memakainya.",
            "Data pohon yang Anda dan kerabat isi: nama, tanggal, tempat, foto, cerita, dan rekaman.",
            "Data pembayaran: jumlah, status, serta nama dan email pembayar patungan. Data kartu atau rekening diproses oleh penyedia pembayaran.",
            "Data teknis: catatan galat browser dan waktu terakhir akun aktif.",
          ],
        },
        {
          id: "kegunaan", h: "Untuk apa data dipakai", p: ["Data dipakai untuk:"],
          list: ["menampilkan dan menjalankan pohon keluarga Anda;", "mengirim email undangan dan pemberitahuan usulan;", "memproses pembayaran dan pengiriman cetakan;", "menjaga keamanan layanan."],
        },
        { id: "kerabat-hidup", h: "Kerabat yang masih hidup", p: ["Tanggal lahir, foto, dan kontak orang yang masih hidup disembunyikan dari Pembaca dan dari tautan berbagi. Nama tetap terlihat di tautan berbagi."] },
        {
          id: "siapa-melihat", h: "Siapa yang bisa melihat pohon Anda",
          p: [
            "Anggota pohon melihat data sesuai perannya: Pemilik, Kontributor, atau Pembaca. Tautan berbagi bisa dicabut kapan saja.",
            "Staf kami hanya melihat jumlah dan metadata. Isi pohon hanya dibuka untuk bantuan, dengan alasan yang tercatat, dalam sesi 30 menit dengan tampilan Pembaca.",
          ],
        },
        { id: "pihak-lain", h: "Pihak lain yang memproses data", p: [O.processors.id] },
        {
          id: "hak", h: "Hak Anda",
          p: ["Anda bisa melihat dan memperbaiki data Anda, mengekspor pohon sebagai GEDCOM (gratis di semua paket), dan meminta penghapusan data. Hak ini dijamin Undang-Undang Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi.", O.pdpStatement.id],
        },
        { id: "penyimpanan", h: "Penyimpanan dan penghapusan", p: ["Jika paket berakhir, data tidak dihapus.", O.retentionPolicy.id] },
        { id: "perubahan", h: "Perubahan kebijakan", p: [O.changeNotice.id] },
      ],
    },
    en: {
      title: "Privacy policy",
      subtitle: `In force since ${O.effectiveDate.en}`,
      description: "What data Jejak Silsilah keeps, what for, who can see it, and your rights over it.",
      sections: [
        { id: "who-we-are", h: "Who we are", p: [`Jejak Silsilah is run by ${O.legalName}, ${O.address}. For privacy questions, write to ${O.email}.`] },
        {
          id: "data", h: "The data we keep", p: ["We keep:"],
          list: [
            "Account data: name, email, username, and Google sign-in if you use it.",
            "Tree data that you and your relatives enter: names, dates, places, photos, stories, and recordings.",
            "Payment data: amount, status, and the name and email of people who chip in to a patungan. Card and account details are processed by the payment provider.",
            "Technical data: browser error reports and when an account was last active.",
          ],
        },
        {
          id: "use", h: "What the data is for", p: ["We use it to:"],
          list: ["show and run your family tree;", "send invitation emails and notices about suggestions;", "process payments and ship prints;", "keep the service secure."],
        },
        { id: "living-relatives", h: "Living relatives", p: ["Birth dates, photos, and contact details of living people are hidden from viewers and from share links. Names stay visible on share links."] },
        {
          id: "who-can-see", h: "Who can see your tree",
          p: [
            "Members see data according to their role: owner, editor, or viewer. A share link can be revoked at any time.",
            "Our staff see only counts and metadata. They open the contents of a tree only to help, with a recorded reason, in a 30-minute session that shows what a viewer sees.",
          ],
        },
        { id: "processors", h: "Others who process data", p: [O.processors.en] },
        {
          id: "rights", h: "Your rights",
          p: ["You can see and correct your data, export the tree as GEDCOM (free on every plan), and ask for your data to be deleted. These rights are protected by Indonesian Law No. 27 of 2022 on Personal Data Protection.", O.pdpStatement.en],
        },
        { id: "retention", h: "Keeping and deleting data", p: ["If a plan lapses, no data is deleted.", O.retentionPolicy.en] },
        { id: "changes", h: "Changes to this policy", p: [O.changeNotice.en] },
      ],
    },
  },
  terms: {
    id: {
      title: "Syarat dan ketentuan",
      subtitle: `Berlaku sejak ${O.effectiveDate.id}`,
      description: "Aturan memakai Jejak Silsilah: akun, isi pohon keluarga, paket dan pembayaran, serta pesanan cetak.",
      sections: [
        { id: "layanan", h: "Layanan", p: ["Jejak Silsilah adalah aplikasi web untuk mencatat silsilah keluarga, membagikannya kepada kerabat, dan mencetaknya."] },
        { id: "akun", h: "Akun Anda", p: ["Gunakan nama dan email yang benar, dan jaga kerahasiaan kata sandi Anda. Melihat pohon lewat tautan berbagi tidak memerlukan akun."] },
        { id: "isi-pohon", h: "Isi pohon keluarga dan tanggung jawab", p: ["Data pohon adalah milik keluarga Anda. Pemilik pohon menentukan siapa yang diundang, peran setiap orang, dan usulan mana yang diterima.", "Isi data kerabat dengan benar dan dengan sepengetahuan keluarga."] },
        { id: "paket", h: "Paket dan pembayaran", p: ["Paket dibeli per pohon, dengan satu pembayaran untuk seluruh keluarga. Kerabat bisa ikut membayar lewat patungan. Jika paket berakhir, tidak ada data yang dihapus.", O.refundPolicy.id] },
        { id: "cetak", h: "Pesanan cetak", p: [O.shippingRule.id, O.deliveryEstimate.id] },
        {
          id: "larangan", h: "Yang tidak boleh dilakukan", p: ["Jangan memakai Jejak Silsilah untuk:"],
          list: ["menyebarkan data pribadi orang lain tanpa hak;", "mengisi data palsu untuk menipu atau melecehkan;", "mengganggu layanan atau mencoba membuka pohon yang bukan hak Anda."],
        },
        { id: "penghentian", h: "Penghentian layanan", p: ["Anda bisa berhenti kapan saja dan mengekspor pohon sebagai GEDCOM lebih dulu. Akun yang melanggar ketentuan ini bisa dinonaktifkan."] },
        { id: "tanggung-jawab", h: "Batas tanggung jawab", p: [O.liability.id] },
        { id: "hukum", h: "Hukum yang berlaku", p: [O.governingLaw.id] },
        { id: "kontak", h: "Kontak", p: [`Pertanyaan tentang ketentuan ini: ${O.email}.`] },
      ],
    },
    en: {
      title: "Terms of service",
      subtitle: `In force since ${O.effectiveDate.en}`,
      description: "The rules for using Jejak Silsilah: accounts, what goes into a family tree, plans and payments, and print orders.",
      sections: [
        { id: "service", h: "The service", p: ["Jejak Silsilah is a web app for recording a family tree, sharing it with relatives, and printing it."] },
        { id: "account", h: "Your account", p: ["Use a correct name and email, and keep your password secret. Viewing a tree through a share link needs no account."] },
        { id: "tree-content", h: "What goes into a tree, and who is responsible", p: ["The data in a tree belongs to your family. The tree's owner decides who is invited, what role each person has, and which suggestions are accepted.", "Enter relatives' details truthfully and with the family's knowledge."] },
        { id: "plans", h: "Plans and payments", p: ["Plans are bought per tree, one payment for the whole family. Relatives can chip in through a patungan. If a plan lapses, no data is deleted.", O.refundPolicy.en] },
        { id: "prints", h: "Print orders", p: [O.shippingRule.en, O.deliveryEstimate.en] },
        {
          id: "not-allowed", h: "What is not allowed", p: ["Do not use Jejak Silsilah to:"],
          list: ["spread other people's personal data without the right to;", "enter false data to deceive or harass;", "disrupt the service or try to open trees you have no right to see."],
        },
        { id: "ending", h: "Ending the service", p: ["You can stop at any time and export the tree as GEDCOM first. An account that breaks these terms can be deactivated."] },
        { id: "liability", h: "Limits of liability", p: [O.liability.en] },
        { id: "law", h: "Governing law", p: [O.governingLaw.en] },
        { id: "contact", h: "Contact", p: [`Questions about these terms: ${O.email}.`] },
      ],
    },
  },
  refunds: {
    id: {
      title: "Kebijakan pengembalian dana",
      subtitle: `Berlaku sejak ${O.effectiveDate.id}`,
      description: "Kapan dan bagaimana dana untuk paket, patungan, dan pesanan cetak Jejak Silsilah dikembalikan.",
      sections: [
        { id: "kebijakan", h: "Paket, patungan, dan cetakan", p: [O.refundPolicy.id] },
        { id: "cara", h: "Cara mengajukan", p: [`Kirim email ke ${O.email} dengan ID pesanan (diawali SIL-) dan alasannya.`] },
        { id: "data", h: "Data Anda", p: ["Pengembalian dana tidak menghapus data pohon."] },
      ],
    },
    en: {
      title: "Refund policy",
      subtitle: `In force since ${O.effectiveDate.en}`,
      description: "When and how payments for Jejak Silsilah plans, patungan, and print orders are refunded.",
      sections: [
        { id: "policy", h: "Plans, patungan, and prints", p: [O.refundPolicy.en] },
        { id: "how", h: "How to ask", p: [`Email ${O.email} with the order ID (it starts with SIL-) and your reason.`] },
        { id: "data", h: "Your data", p: ["A refund does not delete the tree's data."] },
      ],
    },
  },
  contact: {
    id: {
      title: "Hubungi kami",
      subtitle: `Kami membalas pada ${O.hours.id}.`,
      description: "Hubungi Jejak Silsilah lewat WhatsApp atau email.",
      sections: [],
    },
    en: {
      title: "Contact us",
      subtitle: `We reply ${O.hours.en}.`,
      description: "Contact Jejak Silsilah by WhatsApp or email.",
      sections: [],
    },
  },
};

export const CONTACT = {
  id: { whatsapp: "Chat lewat WhatsApp", email: "Email", address: "Alamat", faq: "Pertanyaan yang sering diajukan" },
  en: { whatsapp: "Chat on WhatsApp", email: "Email", address: "Address", faq: "Frequently asked questions" },
};

export const LEGAL_UI = {
  id: { draft: "Draf: wajib ditinjau pemilik dan penasihat hukum sebelum terbit.", toc: "Isi halaman" },
  en: { draft: "Draft: the owner and a lawyer must review this before it is published.", toc: "On this page" },
};

/** The third note under the landing's plans. */
export const PAYMENT_NOTE = {
  id: { b: "Cara bayar.", t: O.paymentMethods.id },
  en: { b: "How to pay.", t: O.paymentMethods.en },
};
