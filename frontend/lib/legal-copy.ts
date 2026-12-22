import type { Locale } from "./locale";

/** The owner's values: the only place to edit. Each stays a `{{OWNER_…}}` placeholder until the owner supplies it
 * (docs/redesign/OWNER-INPUTS.md Part B); production images are not built while one is left
 * (scripts/check-owner-values.mjs). Policies are written once per language. Never invent one. */
export const OWNER = {
  legalName: "Andi Fathul Mukminin",
  address: "Rusun ASN 3 T3, Sepaku, Kabupaten Penajam Paser Utara, Kalimantan Timur",
  email: "officialandifathul@gmail.com",
  /** Digits only, with the country code: 62812… */
  whatsapp: "6281355056456",
  hours: {
    id: "hari yang sama, biasanya dalam beberapa jam",
    en: "the same day, usually within a few hours",
  },
  effectiveDate: {
    id: "22 Desember 2026",
    en: "22 December 2026",
  },
  processors: {
    id: "Kami memakai penyedia server untuk menyimpan basis data dan foto, Brevo untuk mengirim email, Google jika Anda memilih masuk dengan akun Google, serta Midtrans atau bank untuk memproses pembayaran. Masing-masing hanya menerima data yang diperlukan untuk tugasnya. Kami tidak menjual data keluarga Anda.",
    en: "We use a server provider to store the database and photos, Brevo to send email, Google if you choose to sign in with a Google account, and Midtrans or a bank to process payments. Each receives only the data its task needs. We do not sell your family's data.",
  },
  pdpStatement: {
    id: "Untuk memakai hak Anda, kirim email ke officialandifathul@gmail.com dari alamat email akun Anda. Kami menanggapi paling lambat 3 x 24 jam. Kami bisa meminta bukti bahwa permintaan itu benar dari Anda. Jika Anda tercatat di pohon yang dibuat kerabat, Anda juga bisa meminta data Anda diperbaiki atau dihapus.",
    en: "To use your rights, email officialandifathul@gmail.com from your account's email address. We respond within 3 x 24 hours. We may ask you to show that the request is really yours. If a relative has recorded you in their tree, you can also ask us to correct or delete your data.",
  },
  retentionPolicy: {
    id: "Data disimpan selama akun atau pohon masih ada. Jika Pemilik menghapus pohon, datanya langsung dihapus dari aplikasi, lalu berkas foto, dokumen, dan rekamannya kami hapus dari server paling lambat 30 hari. Permintaan penghapusan akun juga kami selesaikan paling lambat 30 hari. Salinan cadangan terhapus sendiri setelah sekitar 14 hari. Catatan pembayaran bisa kami simpan lebih lama jika diwajibkan hukum.",
    en: "We keep data for as long as the account or tree exists. When an owner deletes a tree, its data is removed from the app at once, and we delete its photo, document and recording files from the server within 30 days. We also complete account deletion requests within 30 days. Backup copies delete themselves after about 14 days. We may keep payment records longer where the law requires it.",
  },
  changeNotice: {
    id: "Jika kebijakan ini berubah, kami memperbarui tanggal di atas halaman ini. Perubahan penting kami beritahukan lewat email paling lambat 7 hari sebelum berlaku.",
    en: "If this policy changes, we update the date at the top of this page. We announce important changes by email at least 7 days before they take effect.",
  },
  liability: {
    id: "Kami menjaga layanan ini sebaik mungkin, tetapi tidak menjamin layanan selalu tersedia tanpa gangguan. Ketepatan isi pohon adalah tanggung jawab orang yang mengisinya. Simpan salinan GEDCOM secara berkala. Sejauh diizinkan hukum, tanggung jawab kami atas kerugian dibatasi sebesar biaya yang Anda bayarkan dalam 12 bulan terakhir. Batas ini tidak mengurangi hak Anda yang dijamin undang-undang.",
    en: "We look after the service as well as we can, but do not guarantee that it is always available without interruption. The people who fill in a tree are responsible for its accuracy. Keep a GEDCOM copy from time to time. As far as the law allows, our liability for losses is limited to what you paid in the last 12 months. This limit does not reduce any right the law guarantees you.",
  },
  governingLaw: {
    id: "Ketentuan ini tunduk pada hukum Republik Indonesia. Perselisihan diselesaikan lebih dulu secara musyawarah. Jika tidak tercapai kesepakatan, perselisihan diselesaikan melalui pengadilan yang berwenang di Indonesia.",
    en: "These terms are governed by the laws of the Republic of Indonesia. We first try to settle any dispute by talking it through. If that fails, the competent court in Indonesia decides.",
  },
  refundPolicy: {
    id: "Dana paket dikembalikan penuh jika Anda memintanya dalam 7 hari setelah membayar. Setelah itu, dana dikembalikan jika terjadi pembayaran ganda atau kesalahan dari pihak kami. Jika patungan dibatalkan sebelum paket aktif, setiap kontribusi dikembalikan penuh kepada pembayarnya. Pengembalian kami proses paling lambat 14 hari kerja setelah permintaan atau pembatalan.",
    en: "A plan is refunded in full if you ask within 7 days of paying. After that, we refund double payments and mistakes on our side. If a patungan is cancelled before the plan starts, every contribution is returned in full to the person who paid it. We process refunds within 14 working days of the request or cancellation.",
  },
  shippingRule: {
    id: "Saat ini kami tidak menerima pesanan cetak dan tidak mengirim barang. Poster diunduh sebagai PDF, lalu bisa Anda cetak sendiri.",
    en: "We do not take print orders or ship goods at the moment. Posters are downloaded as a PDF that you can print yourself.",
  },
  deliveryEstimate: {
    id: "Poster PDF bisa diunduh langsung dari halaman poster, tanpa waktu pengiriman.",
    en: "The PDF poster can be downloaded straight from the poster page, with no delivery time.",
  },
  paymentMethods: {
    id: "Transfer bank atau QRIS. Petunjuknya muncul setelah Anda memilih paket.",
    en: "Bank transfer or QRIS. The instructions appear after you choose a plan.",
  },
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
          list: ["menampilkan dan menjalankan pohon keluarga Anda;", "mengirim email undangan dan pemberitahuan usulan;", "memproses pembayaran;", "menjaga keamanan layanan."],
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
          list: ["show and run your family tree;", "send invitation emails and notices about suggestions;", "process payments;", "keep the service secure."],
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
      description: "Aturan memakai Jejak Silsilah: akun, isi pohon keluarga, paket dan pembayaran, serta poster.",
      sections: [
        { id: "layanan", h: "Layanan", p: ["Jejak Silsilah adalah aplikasi web untuk mencatat silsilah keluarga, membagikannya kepada kerabat, dan mengunduhnya sebagai poster."] },
        { id: "akun", h: "Akun Anda", p: ["Gunakan nama dan email yang benar, dan jaga kerahasiaan kata sandi Anda. Melihat pohon lewat tautan berbagi tidak memerlukan akun."] },
        { id: "isi-pohon", h: "Isi pohon keluarga dan tanggung jawab", p: ["Data pohon adalah milik keluarga Anda. Pemilik pohon menentukan siapa yang diundang, peran setiap orang, dan usulan mana yang diterima.", "Isi data kerabat dengan benar dan dengan sepengetahuan keluarga."] },
        { id: "paket", h: "Paket dan pembayaran", p: ["Paket dibeli per pohon, dengan satu pembayaran untuk seluruh keluarga. Kerabat bisa ikut membayar lewat patungan. Jika paket berakhir, tidak ada data yang dihapus.", O.refundPolicy.id] },
        { id: "cetak", h: "Poster dan cetakan", p: [O.shippingRule.id, O.deliveryEstimate.id] },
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
      description: "The rules for using Jejak Silsilah: accounts, what goes into a family tree, plans and payments, and posters.",
      sections: [
        { id: "service", h: "The service", p: ["Jejak Silsilah is a web app for recording a family tree, sharing it with relatives, and downloading it as a poster."] },
        { id: "account", h: "Your account", p: ["Use a correct name and email, and keep your password secret. Viewing a tree through a share link needs no account."] },
        { id: "tree-content", h: "What goes into a tree, and who is responsible", p: ["The data in a tree belongs to your family. The tree's owner decides who is invited, what role each person has, and which suggestions are accepted.", "Enter relatives' details truthfully and with the family's knowledge."] },
        { id: "plans", h: "Plans and payments", p: ["Plans are bought per tree, one payment for the whole family. Relatives can chip in through a patungan. If a plan lapses, no data is deleted.", O.refundPolicy.en] },
        { id: "prints", h: "Posters and prints", p: [O.shippingRule.en, O.deliveryEstimate.en] },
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
      description: "Kapan dan bagaimana dana untuk paket dan patungan Jejak Silsilah dikembalikan.",
      sections: [
        { id: "kebijakan", h: "Paket dan patungan", p: [O.refundPolicy.id] },
        { id: "cara", h: "Cara mengajukan", p: [`Kirim email ke ${O.email} dengan ID pesanan (diawali SIL-) dan alasannya.`] },
        { id: "data", h: "Data Anda", p: ["Pengembalian dana tidak menghapus data pohon."] },
      ],
    },
    en: {
      title: "Refund policy",
      subtitle: `In force since ${O.effectiveDate.en}`,
      description: "When and how payments for Jejak Silsilah plans and patungan are refunded.",
      sections: [
        { id: "policy", h: "Plans and patungan", p: [O.refundPolicy.en] },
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
