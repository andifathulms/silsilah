"""GEDCOM 5.5.1 import and export.

The export keeps everything Silsilah stores about who is related to whom:
every parent with the kind of link (PEDI), marriages with their dates and how
they ended, parents who were never married, undated deaths and people nobody
has identified yet. The import reads the same back, and files from other apps.
Tags starting with "_" are Silsilah's own (GEDCOM 5.5.1 allows them; other
apps ignore them). Details with no standard tag (places, notes, photos, twin
groups) are not exported.
"""
import datetime
import re

from django.core.exceptions import ValidationError
from django.db import transaction

from .kinship.dates import bounds, certainly_before
from .models import Person, Relationship
from .rules import error_payload

_MONTHS = {
    "JAN": 1, "FEB": 2, "MAR": 3, "APR": 4, "MAY": 5, "JUN": 6,
    "JUL": 7, "AUG": 8, "SEP": 9, "OCT": 10, "NOV": 11, "DEC": 12,
}
_MONTH_NAMES = {v: k for k, v in _MONTHS.items()}

BIO, ADOPTED, RAISED = "bio", "adopted", "raised"
_PEDI_OUT = {BIO: "birth", ADOPTED: "adopted", RAISED: "foster"}
_PEDI_IN = {"adopted": ADOPTED, "foster": RAISED}  # anything else is a birth link

NAMELESS = "Tanpa nama"
MAX_OTHER_NAMES, MAX_OTHER_NAME = 12, 120
MAX_WARNINGS = 200


# --------------------------------------------------------------------------
# Export
# --------------------------------------------------------------------------
def _split_name(name):
    parts = name.strip().split()
    if not parts:
        return "", ""
    if len(parts) == 1:
        return parts[0], ""
    return " ".join(parts[:-1]), parts[-1]


_PRECISION_PREFIX = {"about": "ABT ", "before": "BEF ", "after": "AFT "}


def _ged_date(d, precision="exact"):
    """GEDCOM date, keeping how sure it is: "ABT 1920", "BEF 1945", "1931"."""
    if precision == "exact":
        return f"{d.day} {_MONTH_NAMES[d.month]} {d.year}"
    return f"{_PRECISION_PREFIX.get(precision, '')}{d.year}"


def _bucket(rel):
    if rel.is_biological:
        return BIO
    return RAISED if rel.nonbio_kind == "raised" else ADOPTED


def _parent_sets(child_edges, people):
    """One child's parents as [(frozenset of one or two ids, kind)]: one set per
    kind of link. Old rows with more than two parents of one kind: the first two
    (men first, then id) make the family, each other parent gets a family alone,
    so nobody is dropped."""
    by_kind = {}
    for rel in child_edges:
        by_kind.setdefault(_bucket(rel), set()).add(rel.person_a_id)
    sets = []
    for kind in (BIO, ADOPTED, RAISED):
        ids = sorted(by_kind.get(kind, ()), key=lambda pid: (people[pid].gender != "male", pid))
        if ids:
            sets.append((frozenset(ids[:2]), kind))
            sets.extend((frozenset([pid]), kind) for pid in ids[2:])
    return sets


def _event(tag, date, precision, value="Y"):
    """["1 MARR", "2 DATE 9 SEP 1990"], or ["1 MARR Y"] without a date."""
    if date is None:
        return [f"1 {tag} {value}"]
    return [f"1 {tag}", f"2 DATE {_ged_date(date, precision)}"]


def _marriage_lines(rel):
    lines = _event("MARR", rel.start_date, rel.start_date_precision)
    if rel.end_reason == "divorce":
        lines += _event("DIV", rel.end_date, rel.end_date_precision)
    elif rel.end_reason == "death" or rel.end_date:
        lines.append("1 _END death" if rel.end_reason == "death" else "1 _END Y")
        if rel.end_date:
            lines.append(f"2 DATE {_ged_date(rel.end_date, rel.end_date_precision)}")
    return lines


def export_gedcom(tree):
    persons = list(tree.people.filter(is_archived=False).order_by("id"))
    people = {p.id: p for p in persons}
    edges, marriages = {}, {}  # child id -> parent rows; frozenset(pair) -> spouse row
    for rel in tree.relationships.order_by("id"):
        if rel.person_a_id not in people or rel.person_b_id not in people:
            continue
        if rel.type == Relationship.TYPE_PARENT_CHILD:
            edges.setdefault(rel.person_b_id, []).append(rel)
        else:
            marriages.setdefault(frozenset((rel.person_a_id, rel.person_b_id)), rel)

    famc = {child: _parent_sets(rels, people) for child, rels in edges.items()}
    children = {}  # family -> child ids, each once
    for child in sorted(famc):
        for key, _kind in famc[child]:
            kids = children.setdefault(key, [])
            if child not in kids:
                kids.append(child)
    families = sorted(set(children) | set(marriages), key=sorted)
    number = {key: n for n, key in enumerate(families, start=1)}
    fams = {}  # person id -> families they head
    for key in families:
        for pid in key:
            fams.setdefault(pid, []).append(number[key])

    lines = [
        "0 HEAD",
        "1 SOUR Silsilah",
        "1 GEDC",
        "2 VERS 5.5.1",
        "2 FORM LINEAGE-LINKED",
        "1 CHAR UTF-8",
    ]
    for p in persons:
        given, surname = _split_name(p.name)
        lines.append(f"0 @I{p.id}@ INDI")
        lines.append(f"1 NAME {given} /{surname}/")
        if p.title_prefix:
            lines.append(f"2 NPFX {p.title_prefix}")
        if p.nickname:
            lines.append(f"2 NICK {p.nickname}")
        if p.title_suffix:
            lines.append(f"2 NSFX {p.title_suffix}")
        for other in p.other_names or []:
            lines.append(f"1 NAME {other}")
        if p.gender in ("male", "female"):
            lines.append("1 SEX M" if p.gender == "male" else "1 SEX F")
        if p.birth_date:
            lines += _event("BIRT", p.birth_date, p.birth_date_precision)
        if p.death_date or not p.is_living:
            lines += _event("DEAT", p.death_date, p.death_date_precision)
        if p.is_placeholder:
            lines.append("1 _PLACEHOLDER Y")
        lines += [f"1 FAMS @F{n}@" for n in fams.get(p.id, [])]
        for key, kind in famc.get(p.id, []):
            lines += [f"1 FAMC @F{number[key]}@", f"2 PEDI {_PEDI_OUT[kind]}"]

    for key in families:
        lines.append(f"0 @F{number[key]}@ FAM")
        heads = sorted(key)
        husb = next((pid for pid in heads if people[pid].gender == "male"), None)
        wife = next((pid for pid in heads if people[pid].gender == "female"), None)
        for pid in heads:  # unknown or equal genders take the free place
            if pid not in (husb, wife):
                if husb is None:
                    husb = pid
                else:
                    wife = pid
        if husb:
            lines.append(f"1 HUSB @I{husb}@")
        if wife:
            lines.append(f"1 WIFE @I{wife}@")
        if key in marriages:
            lines += _marriage_lines(marriages[key])
        elif len(key) == 2:
            lines.append("1 _UNMARRIED Y")
        lines += [f"1 CHIL @I{child}@" for child in children.get(key, [])]

    lines.append("0 TRLR")
    return "\n".join(lines) + "\n"


# --------------------------------------------------------------------------
# Import
# --------------------------------------------------------------------------
_PREFIXES = {
    "ABT": "about", "ABOUT": "about", "EST": "about", "CAL": "about",
    "BEF": "before", "BEFORE": "before", "AFT": "after", "AFTER": "after",
}
_YEAR = re.compile(r"^(\d{4})(/\d{2})?$")


def _plain_date(text):
    """(date, precision) of one simple date: "12 MAR 1931", "MAR 1931", "1931"."""
    day = month = year = None
    for token in text.replace(",", " ").split():
        found = _YEAR.match(token)
        if found:
            year = int(found.group(1))
        elif token.isdigit() and len(token) <= 2:
            day = int(token)
        elif token in _MONTHS:
            month = _MONTHS[token]
    if not year:
        return None, "exact"
    try:
        if day and month:
            return datetime.date(year, month, day), "exact"
        return datetime.date(year, month or 1, 1), "year"
    except ValueError:  # 30 FEB: keep the year
        return datetime.date(year, 1, 1), "year"


def _parse_date(value):
    """(date | None, precision) of a GEDCOM date value (spec-kinship §5.3)."""
    text = re.sub(r"@#[^@]*@", " ", value)  # calendar escape
    text = re.sub(r"\(.*?\)", " ", text).upper().strip()
    head, _, rest = text.partition(" ")
    if head in ("BET", "FROM"):
        first, _, last = rest.partition(" AND " if head == "BET" else " TO ")
        low, precision = _plain_date(first)
        high = _plain_date(last)[0]
        if head == "FROM" or low is None or high is None:
            return (low, precision) if low else (high, "about" if high else "exact")
        return datetime.date((low.year + high.year) // 2, 1, 1), "about"
    if head == "TO":
        head, rest = "BEF", rest
    if head in _PREFIXES:
        found = _plain_date(rest)[0]
        return found, _PREFIXES[head] if found else "exact"
    return _plain_date(rest if head == "INT" else text)


def _parse_records(text):
    """(people, families, is_silsilah_file): plain dicts by xref."""
    indis, fams = {}, {}
    silsilah_file = False
    rec = kind = sub = None

    for raw in text.lstrip("\ufeff").splitlines():
        parts = raw.strip().split(" ", 2)
        if not parts[0].isdigit() or len(parts) < 2:
            continue
        level, tag = int(parts[0]), parts[1]
        value = parts[2].strip() if len(parts) > 2 else ""

        if level == 0:
            sub = None
            kind = value if value in ("INDI", "FAM") else tag
            if kind == "INDI":
                rec = indis[tag] = {
                    "names": [], "title_prefix": "", "nickname": "", "title_suffix": "", "sex": "",
                    "birth": (None, "exact"), "death": (None, "exact"), "dead": False,
                    "placeholder": False, "famc": {},
                }
            elif kind == "FAM":
                rec = fams[tag] = {
                    "husb": None, "wife": None, "chil": [], "marr": None, "div": None,
                    "end": None, "end_value": "", "unmarried": False,
                }
            continue
        if level == 1:
            sub = tag
        if kind == "HEAD" and level == 1 and tag == "SOUR":
            silsilah_file = value.upper() == "SILSILAH"
        elif kind == "INDI":
            _read_indi(rec, level, sub, tag, value)
        elif kind == "FAM":
            _read_fam(rec, level, sub, tag, value)
    return indis, fams, silsilah_file


def _read_indi(rec, level, sub, tag, value):
    if level == 1:
        if tag == "NAME":
            rec["names"].append(" ".join(value.replace("/", " ").split()))
        elif tag == "SEX":
            rec["sex"] = value.upper()[:1]
        elif tag == "DEAT":
            rec["dead"] = True
        elif tag == "FAMC":
            rec["famc_open"] = value
            rec["famc"].setdefault(value, "")
        elif tag == "_PLACEHOLDER":
            rec["placeholder"] = value.upper() == "Y"
    elif level == 2:
        if sub == "NAME" and len(rec["names"]) == 1:
            field = {"NPFX": "title_prefix", "NICK": "nickname", "NSFX": "title_suffix"}.get(tag)
            if field:
                rec[field] = value
        elif tag == "DATE" and sub in ("BIRT", "DEAT"):
            rec["birth" if sub == "BIRT" else "death"] = _parse_date(value)
        elif tag == "PEDI" and sub == "FAMC":
            rec["famc"][rec["famc_open"]] = value.lower()


def _read_fam(rec, level, sub, tag, value):
    events = {"MARR": "marr", "DIV": "div", "_END": "end"}
    if level == 1:
        if tag in ("HUSB", "WIFE"):
            rec[tag.lower()] = value
        elif tag == "CHIL":
            rec["chil"].append(value)
        elif tag in events:
            rec[events[tag]] = (None, "exact")
            if tag == "_END":
                rec["end_value"] = value.lower()
        elif tag == "_UNMARRIED":
            rec["unmarried"] = value.upper() == "Y"
    elif level == 2 and tag == "DATE" and sub in events:
        rec[events[sub]] = _parse_date(value)


def count_people(text):
    """How many people a file holds, without reading it in full."""
    return sum(1 for line in text.splitlines() if line.strip().startswith("0 @") and line.strip().endswith("INDI"))


def _cut(field, value):
    return value[: Person._meta.get_field(field).max_length]


def _person(tree, rec, user):
    names = [n for n in rec["names"] if n]
    person = Person(
        tree=tree,
        name=_cut("name", names[0]) if names else NAMELESS,
        other_names=[n[:MAX_OTHER_NAME] for n in names[1 : MAX_OTHER_NAMES + 1]],
        title_prefix=_cut("title_prefix", rec["title_prefix"]),
        nickname=_cut("nickname", rec["nickname"]),
        title_suffix=_cut("title_suffix", rec["title_suffix"]),
        gender={"M": "male", "F": "female"}.get(rec["sex"], ""),
        birth_date=rec["birth"][0],
        birth_date_precision=rec["birth"][1],
        death_date=rec["death"][0],
        death_date_precision=rec["death"][1],
        is_living=not rec["dead"],
        is_placeholder=rec["placeholder"],
    )
    if user:
        person._changed_by = user
    person.save()
    return person


def _marriage_values(rec):
    start = rec["marr"] or (None, "exact")
    if rec["div"]:
        end, reason = rec["div"], "divorce"
    elif rec["end"]:
        end, reason = rec["end"], "death" if rec["end_value"] == "death" else ""
    else:
        end, reason = (None, "exact"), ""
    return {
        "start_date": start[0], "start_date_precision": start[1],
        "end_date": end[0], "end_date_precision": end[1], "end_reason": reason,
    }


@transaction.atomic
def import_gedcom(tree, text, user=None, dry_run=False):
    """Add the file's people and links to `tree`. A link that breaks a family
    rule is left out and reported in `warnings`; everything else goes in. The
    caller rolls a dry run back (GedcomView.post)."""
    indis, fams, silsilah_file = _parse_records(text)
    warnings, created, skipped = [], 0, 0

    people = {}
    for xref, rec in indis.items():
        person = people[xref] = _person(tree, rec, user)
        born = bounds(person.birth_date, person.birth_date_precision)
        died = bounds(person.death_date, person.death_date_precision)
        if certainly_before(died, born):
            warnings.append({"code": "date_order", "params": {"field": "death_date"}, "people": [person.name]})

    def link(type_, a, b, **values):
        nonlocal created, skipped
        try:
            with transaction.atomic():
                Relationship.objects.create(tree=tree, type=type_, person_a=a, person_b=b, **values)
            created += 1
        except ValidationError as exc:
            skipped += 1
            payload = error_payload(exc)
            warnings.append({"code": payload["code"], "params": payload["params"], "people": [a.name, b.name]})

    for rec in fams.values():
        husb, wife = people.get(rec["husb"]), people.get(rec["wife"])
        married = rec["marr"] or rec["div"] or rec["end"] or not silsilah_file
        if husb and wife and married and not rec["unmarried"]:
            link(Relationship.TYPE_SPOUSE, husb, wife, **_marriage_values(rec))
    for xref, rec in fams.items():
        for child_xref in rec["chil"]:
            child = people.get(child_xref)
            if child is None:
                continue
            kind = _PEDI_IN.get(indis[child_xref]["famc"].get(xref, ""), "")
            for parent in (people.get(rec["husb"]), people.get(rec["wife"])):
                if parent is not None:
                    link(
                        Relationship.TYPE_PARENT_CHILD, parent, child,
                        is_biological=not kind, nonbio_kind=kind,
                    )

    result = {
        "people_imported": len(people),
        "relationships_imported": created,
        "skipped": skipped,
        "warnings": warnings[:MAX_WARNINGS],
        "dry_run": dry_run,
    }
    if len(warnings) > MAX_WARNINGS:
        result["warnings_truncated"] = True
    return result
