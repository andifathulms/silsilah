"""Plans, entitlements and the product catalog — the single source of truth
for what each tier allows and what everything costs (in IDR, whole rupiah).

Pricing model (see the monetization strategy):
- Gratis: free forever, generous enough for a family's first year.
- Keluarga: one payment per *tree* (not per person); relatives can split it.
- Warisan: Keluarga for life, one-time; capped to the first N families.
- Paguyuban: family associations (trah / bani / marga), priced by size.

Viewers and contributors never pay. Privacy protection and GEDCOM export are
never gated.
"""
from dataclasses import asdict, dataclass, field
from typing import Optional

MB = 1024 * 1024


@dataclass(frozen=True)
class Plan:
    code: str
    name: str
    family: str  # "gratis" | "keluarga" | "paguyuban" — for display/grouping
    max_people: Optional[int]  # None = unlimited
    max_editors: Optional[int]  # editors besides the owner; None = unlimited
    storage_mb: int
    max_generations: Optional[int] = None  # longest parent → child chain
    # Photo gallery, document scans and recordings. The one profile photo per
    # person is free on every plan.
    gallery: bool = True
    hd_export: bool = False  # print/poster without watermark
    full_history: bool = True
    reunions: bool = False  # reunion events + RSVP (Paguyuban)
    branding: bool = False  # association name on prints/share page
    print_discount_pct: int = 0

    def entitlements(self):
        d = asdict(self)
        d.pop("code")
        d.pop("name")
        d.pop("family")
        return d


GRATIS = "gratis"

PLANS = {
    p.code: p
    for p in [
        # Free: one household line, shared with unlimited viewers. Editors,
        # the gallery and great-grandparents onward are what families pay for.
        Plan("gratis", "Gratis", "gratis", max_people=50, max_editors=0, storage_mb=100,
             max_generations=4, gallery=False),
        Plan("keluarga", "Keluarga", "keluarga", max_people=None, max_editors=None,
             storage_mb=20 * 1024, hd_export=True),
        Plan("warisan", "Warisan", "keluarga", max_people=None, max_editors=None,
             storage_mb=20 * 1024, hd_export=True),
        Plan("paguyuban_500", "Paguyuban 500", "paguyuban", max_people=500, max_editors=None,
             storage_mb=50 * 1024, hd_export=True, reunions=True, branding=True,
             print_discount_pct=15),
        Plan("paguyuban_2000", "Paguyuban 2000", "paguyuban", max_people=2000, max_editors=None,
             storage_mb=100 * 1024, hd_export=True, reunions=True, branding=True,
             print_discount_pct=15),
        Plan("paguyuban_plus", "Paguyuban Plus", "paguyuban", max_people=None, max_editors=None,
             storage_mb=250 * 1024, hd_export=True, reunions=True, branding=True,
             print_discount_pct=20),
    ]
}

PLAN_CHOICES = [(code, p.name) for code, p in PLANS.items()]


@dataclass(frozen=True)
class Product:
    code: str
    name: str
    kind: str  # "plan" | "print"
    price: int  # IDR
    plan: Optional[str] = None  # plan granted (kind == "plan")
    days: Optional[int] = None  # duration; None = lifetime
    bulk_min: Optional[int] = None  # print: quantity for bulk discount
    bulk_discount_pct: int = 0
    available: bool = True
    note: str = ""
    extra: dict = field(default_factory=dict)


# Printed posters and books are not sold for now; families download the PDF.
PRINTS_AVAILABLE = False

PRODUCTS = {
    p.code: p
    for p in [
        # Plans — bought per tree.
        Product("keluarga_year", "Keluarga · 1 tahun", "plan", 249_000, plan="keluarga", days=365),
        Product("keluarga_month", "Keluarga · 1 bulan", "plan", 29_000, plan="keluarga", days=30),
        Product("warisan", "Warisan · seumur hidup", "plan", 1_490_000, plan="warisan", days=None),
        Product("paguyuban_500_year", "Paguyuban 500 · 1 tahun", "plan", 2_500_000,
                plan="paguyuban_500", days=365),
        Product("paguyuban_2000_year", "Paguyuban 2000 · 1 tahun", "plan", 3_500_000,
                plan="paguyuban_2000", days=365),
        Product("paguyuban_plus_year", "Paguyuban Plus · 1 tahun", "plan", 5_000_000,
                plan="paguyuban_plus", days=365),
        # Printed keepsakes — fulfilled by a print partner.
        Product("poster_a2", "Poster pohon keluarga · A2", "print", 149_000, available=PRINTS_AVAILABLE),
        Product("poster_a1", "Poster pohon keluarga · A1", "print", 249_000, available=PRINTS_AVAILABLE),
        Product("poster_a1_framed", "Poster pohon keluarga · A1 berbingkai", "print", 349_000,
                available=PRINTS_AVAILABLE),
        Product("book", "Buku silsilah · sampul keras", "print", 175_000, bulk_min=25,
                bulk_discount_pct=10, available=PRINTS_AVAILABLE,
                note="Kami menyusun tata letak dan mengirim contoh untuk disetujui dulu."),
    ]
}

# Warisan (lifetime) is a launch offer for the first N families only.
WARISAN_CAP = 1000

# Patungan (split payment) minimum contribution, so fees stay sensible.
MIN_CONTRIBUTION = 10_000


def get_plan(code):
    return PLANS.get(code) or PLANS[GRATIS]


def catalog():
    """Public catalog for pricing pages and the billing screen."""
    return {
        "currency": "IDR",
        "plans": [
            {"code": p.code, "name": p.name, "family": p.family, **p.entitlements()}
            for p in PLANS.values()
        ],
        "products": [
            {
                "code": p.code,
                "name": p.name,
                "kind": p.kind,
                "price": p.price,
                "plan": p.plan,
                "days": p.days,
                "bulk_min": p.bulk_min,
                "bulk_discount_pct": p.bulk_discount_pct,
                "available": p.available,
                "note": p.note,
            }
            for p in PRODUCTS.values()
        ],
        "warisan_cap": WARISAN_CAP,
        "min_contribution": MIN_CONTRIBUTION,
    }
