"""E-mails about proposals, joining and the backup admin, on the one template (silsilah.emails.send_email,
DECISIONS §11.22). Delivery problems are logged, never raised: a failed e-mail must not fail a request."""
from django.conf import settings
from django.utils import timezone

from accounts.display import display_name
from silsilah.emails import send_email

MONTHS = (
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember",
)


def tree_url(tree, page=""):
    return f"{settings.FRONTEND_URL}/trees/{tree.id}{page}"


def _date(value):
    """'5 Maret 2026'."""
    if hasattr(value, "hour") and timezone.is_aware(value):
        value = timezone.localtime(value)
    return f"{value.day} {MONTHS[value.month - 1]} {value.year}"


def _role(role):
    """The role words of DECISIONS §11.16."""
    return "Kontributor" if role == "editor" else "Pembaca"


def digest(tree, recipient, pending_count, oldest):
    return send_email(
        [recipient.email],
        f"{pending_count} usulan menunggu di {tree.name}",
        [
            f"Halo {display_name(recipient)},",
            f"Ada {pending_count} usulan perubahan di pohon \"{tree.name}\" yang menunggu persetujuan Anda, "
            f"yang terlama sejak {_date(oldest)}.",
        ],
        ("Tinjau usulan", tree_url(tree, "/usulan")),
    )


def join_requested(join_request):
    """Tell the owner that someone asked to join and waits for them."""
    tree = join_request.tree
    name = display_name(join_request.user)
    asked = f"{name} ingin bergabung ke pohon \"{tree.name}\" sebagai {_role(join_request.role)}."
    if join_request.person_id:
        asked += f" Dia mengaku sebagai {join_request.person.name}."
    return send_email(
        [tree.owner.email],
        f"{name} ingin bergabung ke {tree.name}",
        [f"Halo {display_name(tree.owner)},", asked, "Permintaan ini menunggu persetujuan Anda."],
        ("Tinjau permintaan", tree_url(tree, "/anggota")),
    )


def takeover_requested(tree):
    owner = tree.owner
    backup = display_name(tree.backup_owner)
    return send_email(
        [owner.email],
        f"{backup} meminta menjadi admin {tree.name}",
        [
            f"Halo {display_name(owner)},",
            f"Anda belum membuka pohon \"{tree.name}\" selama {tree.owner_inactive_days()} hari. "
            f"Admin cadangan, {backup}, meminta untuk mengambil alih sebagai admin.",
            "Jika Anda masih ingin mengelola pohon ini, cukup buka pohonnya dalam "
            f"{tree.TAKEOVER_NOTICE_DAYS} hari dan permintaan ini otomatis batal.",
        ],
        ("Buka pohon", tree_url(tree)),
    )


def takeover_done(tree, previous_owner):
    owner = display_name(tree.owner)
    return send_email(
        [previous_owner.email],
        f"{owner} sekarang admin {tree.name}",
        [
            f"Halo {display_name(previous_owner)},",
            f"{owner} sekarang menjadi admin pohon \"{tree.name}\". "
            "Anda tetap anggota pohon ini dan tidak ada data yang dihapus.",
        ],
        ("Buka pohon", tree_url(tree)),
    )


def invite_code(inv, inviter):
    """E-mail an invite code to someone who doesn't have an account yet."""
    from trees.models import display_code

    name = display_name(inviter)
    return send_email(
        [inv.email],
        f"{name} mengundang Anda ke pohon keluarga {inv.tree.name}",
        [
            "Halo,",
            f"{name} mengundang Anda bergabung ke pohon keluarga \"{inv.tree.name}\" di Jejak Silsilah "
            f"sebagai {_role(inv.role)}.",
            f"Kode undangan: {display_code(inv.code)}. Kode ini hanya bisa dipakai sekali.",
        ],
        ("Buka undangan", f"{settings.FRONTEND_URL}/join/{inv.code}"),
    )


def added_to_tree(tree, user, inviter, role):
    """Tell someone with an account that they were added to a tree."""
    return send_email(
        [user.email],
        f"Anda ditambahkan ke pohon keluarga {tree.name}",
        [
            f"Halo {display_name(user)},",
            f"{display_name(inviter)} menambahkan Anda ke pohon keluarga \"{tree.name}\" sebagai {_role(role)}.",
        ],
        ("Buka pohon", tree_url(tree)),
    )
