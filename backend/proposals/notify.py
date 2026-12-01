"""Plain-text emails about proposals and the backup admin. Delivery problems
are logged, never raised: a failed email must not fail a request."""
import logging

from django.conf import settings
from django.core.mail import send_mail

log = logging.getLogger(__name__)


def tree_url(tree):
    return f"{settings.FRONTEND_URL}/trees/{tree.id}"


def _send(to, subject, body):
    to = [addr for addr in to if addr]
    if not to:
        return False
    try:
        send_mail(subject, body, settings.DEFAULT_FROM_EMAIL, to)
        return True
    except Exception:  # noqa: BLE001 — any transport error is non-fatal
        log.exception("Could not send email %r", subject)
        return False


def digest(tree, recipient, pending_count, oldest):
    subject = f"{pending_count} usulan menunggu di {tree.name}"
    body = (
        f"Halo {recipient.username},\n\n"
        f"Ada {pending_count} usulan perubahan di pohon \"{tree.name}\" yang menunggu "
        f"persetujuan Anda (terlama sejak {oldest:%d %b %Y}).\n\n"
        f"Tinjau di: {tree_url(tree)}\n\n"
        "— Silsilah"
    )
    return _send([recipient.email], subject, body)


def takeover_requested(tree):
    owner = tree.owner
    backup = tree.backup_owner
    subject = f"{backup.username} meminta menjadi admin {tree.name}"
    body = (
        f"Halo {owner.username},\n\n"
        f"Anda belum membuka pohon \"{tree.name}\" selama {tree.owner_inactive_days()} hari. "
        f"Admin cadangan, {backup.username}, meminta untuk mengambil alih sebagai admin.\n\n"
        f"Jika Anda masih ingin mengelola pohon ini, cukup buka {tree_url(tree)} dalam "
        f"{tree.TAKEOVER_NOTICE_DAYS} hari dan permintaan ini otomatis batal.\n\n"
        "— Silsilah"
    )
    return _send([owner.email], subject, body)


def takeover_done(tree, previous_owner):
    subject = f"{tree.owner.username} sekarang admin {tree.name}"
    body = (
        f"Halo {previous_owner.username},\n\n"
        f"{tree.owner.username} sekarang menjadi admin pohon \"{tree.name}\". "
        "Anda tetap anggota pohon ini dan tidak ada data yang dihapus.\n\n"
        f"{tree_url(tree)}\n\n"
        "— Silsilah"
    )
    return _send([previous_owner.email], subject, body)


def _join_url(code):
    return f"{settings.FRONTEND_URL}/join/{code}"


def invite_code(inv, inviter):
    """Email an invite code to someone who doesn't have an account yet."""
    from trees.models import display_code

    role = "kontributor" if inv.role == "editor" else "penonton"
    subject = f"{inviter.username} mengundang Anda ke pohon keluarga {inv.tree.name}"
    body = (
        f"Halo,\n\n"
        f"{inviter.username} mengundang Anda bergabung ke pohon keluarga \"{inv.tree.name}\" "
        f"di Silsilah sebagai {role}.\n\n"
        f"Kode undangan: {display_code(inv.code)}\n"
        f"Atau buka: {_join_url(inv.code)}\n\n"
        "Daftar dengan email ini, lalu masukkan kode di \"Punya kode undangan?\". "
        "Kode ini hanya bisa dipakai sekali.\n\n"
        "— Silsilah"
    )
    return _send([inv.email], subject, body)


def added_to_tree(tree, user, inviter, role):
    """Tell someone with an account that they were added to a tree."""
    role_name = "kontributor" if role == "editor" else "penonton"
    subject = f"Anda ditambahkan ke pohon keluarga {tree.name}"
    body = (
        f"Halo {user.username},\n\n"
        f"{inviter.username} menambahkan Anda ke pohon keluarga \"{tree.name}\" sebagai {role_name}.\n\n"
        f"Buka: {tree_url(tree)}\n\n"
        "— Silsilah"
    )
    return _send([user.email], subject, body)
