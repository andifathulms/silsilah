"""Write people/kinship/cases.json: what family() and relate() answer for the
fixture families Uji 1 to 7, as an editor and as a public visitor see them.

frontend/lib/kin-path.test.mjs reads the file and checks that the TypeScript
engine gives the same answers; CI runs `--check` so the file can't go stale.
No database is used. Run it after any change to people/kinship/ or
people/structures.py.
"""
import json
from pathlib import Path

from django.core.management.base import BaseCommand, CommandError

from people import structures
from people.kinship.family import family
from people.kinship.graph import TreeGraph
from people.kinship.relate import BLANK, relate
from people.privacy import FULL, PUBLIC, redact_edges

PATH = Path(__file__).resolve().parents[2] / "kinship" / "cases.json"
PLANS = [getattr(structures, f"uji{n}") for n in range(1, 8)]
NO_DATA = {
    "start_date": None, "end_date": None, "start_date_precision": "exact", "end_date_precision": "exact",
    "end_reason": "", "is_biological": True, "nonbio_kind": "",
}


def plan_rows(plan):
    """(people, links, {name: id}) of a fixture, as rows with ids 1..n."""
    ids = {p["name"]: n for n, p in enumerate(plan.people, start=1)}
    people = [{"id": ids[p["name"]], "twin_group": None, "is_placeholder": False, **p} for p in plan.people]
    links = []
    for a, b, start, end, reason in plan.marriages:
        links.append({
            **NO_DATA, "id": len(links) + 1, "type": "spouse", "person_a": ids[a], "person_b": ids[b],
            "start_date": start, "end_date": end, "end_reason": reason,
        })
    for _type, parent, child, bio, kind in plan.edges:
        links.append({
            **NO_DATA, "id": len(links) + 1, "type": "parent_child", "person_a": ids[parent], "person_b": ids[child],
            "is_biological": bio, "nonbio_kind": kind,
        })
    return people, links, ids


def seen_by(people, links, audience):
    """The rows an audience receives: what the app's own graph is built from."""
    if audience == FULL:
        return {"people": people, "relationships": links}
    shown = [{**p, "birth_date": None} if p["is_living"] else p for p in people]
    return {"people": shown, "relationships": redact_edges(links, {p["id"]: p for p in people}, audience)}


def _short(kin):
    """Only what differs from BLANK (the test adds the rest back)."""
    out = {key: value for key, value in kin.items() if value != BLANK[key]}
    if kin["also"]:
        out["also"] = _short(kin["also"])
    return out


def build():
    def row(value):
        return json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"))

    def block(rows):
        return "[\n" + ",\n".join(rows) + "\n]"

    blocks = []
    for plan in (make() for make in PLANS):
        people, links, _ids = plan_rows(plan)
        for audience in (FULL, PUBLIC):
            g = TreeGraph.from_rows(people, links, audience)
            ids = sorted(g.nodes)
            blocks.append(
                "{" + f'"name":{row(plan.name)},"audience":"{audience}",\n'
                f'"graph":{row(seen_by(people, links, audience))},\n'
                f'"family":{block([row(family(g, pid)) for pid in ids])},\n'
                '"kin":' + block([
                    row({"me": a, "other": b, "kin": _short(relate(g, a, b))}) for a in ids for b in ids
                ]) + "}"
            )
    return f'{{"version":1,\n"blank":{row(BLANK)},\n"cases":[\n' + ",\n".join(blocks) + "\n]}\n"


class Command(BaseCommand):
    help = "Write people/kinship/cases.json, or check that it is up to date."

    def add_arguments(self, parser):
        parser.add_argument("--check", action="store_true", help="exit 1 if the file is out of date")

    def handle(self, *args, check=False, **options):
        text = build()
        if check:
            if not PATH.exists() or PATH.read_text(encoding="utf-8") != text:
                raise CommandError("people/kinship/cases.json is out of date: run manage.py export_kin_cases")
            self.stdout.write("cases.json is up to date.")
            return
        PATH.write_text(text, encoding="utf-8")
        self.stdout.write(f"Wrote {PATH.name}: {len(text) // 1024} KB.")
