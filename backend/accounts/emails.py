from django.conf import settings

from silsilah.emails import send_email

from .display import display_name


def password_reset(user, uid, token):
    link = f"{settings.FRONTEND_URL}/login/atur-ulang?uid={uid}&token={token}"
    return send_email(
        [user.email],
        "Atur ulang kata sandi Jejak Silsilah",
        [
            f"Halo {display_name(user)},",
            "Kami menerima permintaan untuk mengatur ulang kata sandi akun Jejak Silsilah Anda. "
            "Buka tautan ini dalam 2 jam.",
            "Jika Anda tidak memintanya, abaikan email ini. Kata sandi Anda tidak berubah.",
        ],
        ("Atur ulang kata sandi", link),
    )


def uses_google(user):
    return send_email(
        [user.email],
        "Akun Anda memakai Masuk dengan Google",
        [
            f"Halo {display_name(user)},",
            "Akun Jejak Silsilah dengan email ini dibuat lewat Google, jadi tidak memakai kata sandi. "
            'Buka halaman masuk, lalu pilih "Lanjutkan dengan Google".',
        ],
        ("Masuk", f"{settings.FRONTEND_URL}/login"),
    )
