"""The fictional blog of the QA seed (seed_demo): one worked article and six short ones, each with its own text."""
from datetime import datetime
from io import BytesIO

from django.core.files.base import ContentFile
from PIL import Image

from .models import Article, ArticleImage
from .services import WIB

REMARRIAGE = """Di bagan kertas, pernikahan kedua sering digambar berdempetan, sehingga anak dari pernikahan pertama dan kedua tercampur. Di Jejak Silsilah, setiap pernikahan punya garisnya sendiri.

## Tambahkan pasangan kedua

Pilih orangnya di pohon, lalu ketuk Pasangan. Tulis nama pasangan barunya dan tanggal menikah bila tahu. Jejak Silsilah akan menanyakan status pernikahan yang pertama: masih menikah, bercerai, atau ditinggal wafat.

Jawaban itu menentukan urutan dan tanda di pohon. Pada contoh Keluarga Besar Rahman, Ahmad Rahman menikah dengan Nadia pada 1990 dan bercerai pada 2001, lalu menikah dengan Rina pada 2003. Di pohon tertulis ke-1 · cerai 2001 dan ke-2.

## Anak tetap di bawah kedua orang tuanya

Saat menambah anak, pilih dari pernikahan mana anak itu lahir. Budi dan Citra menggantung dari garis Ahmad Rahman dan Nadia; Eka dari garis Ahmad Rahman dan Rina. Di panel, Eka tercatat sebagai adik seayah Citra, bukan saudara tiri.

Yang masih hidup tetap terlindungi: di tautan berbagi, pernikahan yang sudah berakhir antara dua orang yang masih hidup tidak ditampilkan."""

# (slug, category, title, excerpt, body, day in December 2026, has a cover, views)
ARTICLES = [
    ("mencatat-pernikahan-kedua", "panduan", "Cara mencatat pernikahan kedua di pohon keluarga",
     "Banyak keluarga punya kakek, ayah, atau paman yang menikah lebih dari sekali. Begini mencatatnya supaya setiap anak tetap di bawah kedua orang tuanya.",
     REMARRIAGE, 13, True, 0),
    ("bertanya-kepada-sesepuh", "cerita", "Lima pertanyaan pertama untuk sesepuh keluarga",
     "Mulai dari nama dan tempat, lalu biarkan ceritanya mengalir.",
     "Tanyakan nama lengkap kedua orang tuanya, tempat mereka lahir, dan siapa saja saudaranya.\n\n## Catat dengan kata-katanya\n\nTulis cerita seperti yang diucapkan. Ejaan nama bisa diperiksa belakangan.\n\n## Simpan rekamannya\n\nRekaman suara bisa disimpan di profil orangnya.", 12, True, 134),
    ("kakak-dan-adik", "tradisi", "Kakak, adik, dan urutan lahir",
     "Mengapa urutan lahir penting saat menyusun silsilah.",
     "Dalam bahasa Indonesia, kakak dan adik dibedakan oleh urutan lahir, bukan jenis kelamin.\n\n- Isi tanggal lahir bila tahu.\n- Bila tidak, atur urutannya di menu Urutan lahir.", 11, False, 0),
    ("tanggal-yang-tidak-pasti", "riset", "Saat tanggal lahir tidak diketahui pasti",
     "Tahun saja sudah cukup. Perkiraan pun berguna.",
     "Pilih Hanya tahun bila bulan dan harinya tidak diketahui.\n\n> Sekitar 1943, kata Ibu.\n\nTanda ± di pohon menunjukkan bahwa tahunnya perkiraan.", 10, False, 0),
    ("mengundang-keluarga", "panduan", "Mengundang keluarga untuk ikut mengisi",
     "Satu kode untuk satu grup keluarga.",
     "Buka Anggota, buat kode undangan, lalu kirim ke grup.\n\n1. Pilih peran Kontributor atau Pembaca.\n2. Kirim kodenya.\n3. Setujui yang Anda kenal.", 9, False, 0),
    ("cerita-di-balik-foto", "cerita", "Cerita di balik satu foto lama",
     "Siapa yang memotret, di mana, dan siapa yang tidak terlihat.",
     "Tulis nama orang di foto dari kiri ke kanan.\n\nTambahkan satu kalimat tentang hari itu.", 8, False, 0),
    ("panggilan-untuk-ipar", "tradisi", "Ipar, besan, dan keluarga lewat pernikahan",
     "Istilah untuk kerabat yang bukan sedarah.",
     "Ipar adalah saudara dari pasangan, atau pasangan dari saudara.\n\nBesan adalah orang tua dari menantu.", 7, False, 0),
]


def _cover(article):
    """A flat picture: the seed must not ship anyone's photo."""
    for image in article.images.all():
        image.image.delete(save=False)
    article.images.all().delete()
    buffer = BytesIO()
    Image.new("RGB", (1600, 900), (227, 232, 220)).save(buffer, "PNG")
    row = ArticleImage(article=article, content_type="image/png")
    row.image.save(f"contoh-{article.slug}.png", ContentFile(buffer.getvalue()))
    article.cover, article.cover_alt = row, "Gambar contoh untuk sampul artikel"


def seed_articles(author):
    for slug, category, title, excerpt, body, day, has_cover, views in ARTICLES:
        article, _ = Article.objects.update_or_create(slug=slug, defaults={
            "category": category, "title": title, "excerpt": excerpt, "body": body, "status": "published",
            "published_at": datetime(2026, 12, day, 8, 0, tzinfo=WIB), "author_name": "Tim Jejak Silsilah",
            "created_by": author, "cover": None, "cover_alt": "", "views": views})
        if has_cover:
            _cover(article)
            article.save()
