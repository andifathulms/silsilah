// The owner's values the app itself shows (checkout, patungan, poster pages), cut from lib/legal-copy.ts, which spreads
// them back into its own OWNER. Edit them here only (docs/redesign/OWNER-INPUTS.md Part B); each stays a `{{OWNER_…}}`
// placeholder until the owner supplies it, and production images are not built while one is left
// (scripts/check-owner-values.mjs). App code imports OWNER from here, never from legal-copy (the legal texts would come
// into the bundle), and reads OWNER.shippingRule[locale].
export const OWNER = {
  shippingRule: {
    id: "Saat ini kami tidak menerima pesanan cetak dan tidak mengirim barang. Poster diunduh sebagai PDF, lalu bisa Anda cetak sendiri.",
    en: "We do not take print orders or ship goods at the moment. Posters are downloaded as a PDF that you can print yourself.",
  },
  deliveryEstimate: {
    id: "Poster PDF bisa diunduh langsung dari halaman poster, tanpa waktu pengiriman.",
    en: "The PDF poster can be downloaded straight from the poster page, with no delivery time.",
  },
  refundPolicy: {
    id: "Dana paket dikembalikan penuh jika Anda memintanya dalam 7 hari setelah membayar. Setelah itu, dana dikembalikan jika terjadi pembayaran ganda atau kesalahan dari pihak kami. Jika patungan dibatalkan sebelum paket aktif, setiap kontribusi dikembalikan penuh kepada pembayarnya. Pengembalian kami proses paling lambat 14 hari kerja setelah permintaan atau pembatalan.",
    en: "A plan is refunded in full if you ask within 7 days of paying. After that, we refund double payments and mistakes on our side. If a patungan is cancelled before the plan starts, every contribution is returned in full to the person who paid it. We process refunds within 14 working days of the request or cancellation.",
  },
  paymentMethods: {
    id: "Transfer bank atau QRIS. Petunjuknya muncul setelah Anda memilih paket.",
    en: "Bank transfer or QRIS. The instructions appear after you choose a plan.",
  },
};
