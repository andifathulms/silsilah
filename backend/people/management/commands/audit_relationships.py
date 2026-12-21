"""Report links and dates that the rules of people/rules.py would refuse.

Read-only: run it against production before the deploy that contains
people/0016_dedupe_relationships. Prints ids, never names.

Usage:
    python manage.py audit_relationships [--tree ID] [--json]
"""
import json
from collections import Counter

from django.core.management.base import BaseCommand

from people.kinship.dates import bounds, certainly_before
from people.models import Person, Relationship
from people.rules import LIMITS, parent_bucket
from trees.models import Tree

PC, SP = Relationship.TYPE_PARENT_CHILD, Relationship.TYPE_SPOUSE

# finding -> what its ids are
FINDINGS = {
    "duplicate_links": "relationship ids repeating an earlier link, same order",
    "reversed_spouses": "relationship ids repeating an earlier marriage, other way round",
    "too_many_bio": "child ids with more than two birth parents",
    "too_many_adopted": "child ids with more than two adoptive parents",
    "too_many_raised": "child ids with more than four raising parents",
    "direct_line_spouses": "marriage ids between an ancestor and a descendant",
    "end_reason_on_parent": "parent link ids with an end_reason",
    "dates_on_parent": "parent link ids with a date that kind can't have",
    "non_biological_spouse": "marriage ids marked not biological",
    "nonbio_kind_mismatch": "relationship ids with an adopted/raised kind on a birth parent or a marriage",
    "link_dates": "relationship ids ending before they start",
    "living_with_death_date": "person ids living, with a death date",
    "person_dates": "person ids who died before they were born",
}


def audit(tree):
    """{finding: [ids]} for one tree, every finding present."""
    out = {key: [] for key in FINDINGS}
    people = list(Person.objects.filter(tree=tree).order_by("id"))
    links = list(Relationship.objects.filter(tree=tree).order_by("id"))
    active = {p.id for p in people if not p.is_archived}

    seen, parents, kinds = {}, {}, {}
    for r in links:
        key = (r.type, r.person_a_id, r.person_b_id)
        if key in seen:
            out["duplicate_links"].append(r.id)
        elif r.type == SP and (r.type, r.person_b_id, r.person_a_id) in seen:
            out["reversed_spouses"].append(r.id)
        seen.setdefault(key, r.id)
        if r.type == PC:
            parents.setdefault(r.person_b_id, set()).add(r.person_a_id)
            if r.person_a_id in active:
                kinds.setdefault(r.person_b_id, Counter())[parent_bucket(r.is_biological, r.nonbio_kind)] += 1
            if r.end_reason:
                out["end_reason_on_parent"].append(r.id)
            bucket = parent_bucket(r.is_biological, r.nonbio_kind)
            if (r.end_date and bucket != "raised") or (bucket == "bio" and r.start_date):
                out["dates_on_parent"].append(r.id)
            if r.is_biological and r.nonbio_kind:
                out["nonbio_kind_mismatch"].append(r.id)
        else:
            if not r.is_biological:
                out["non_biological_spouse"].append(r.id)
            if r.nonbio_kind:
                out["nonbio_kind_mismatch"].append(r.id)
        if certainly_before(
            bounds(r.end_date, r.end_date_precision), bounds(r.start_date, r.start_date_precision)
        ):
            out["link_dates"].append(r.id)

    for child, counts in sorted(kinds.items()):
        for bucket, n in counts.items():
            if n > LIMITS[bucket]:
                out[f"too_many_{bucket}"].append(child)

    def ancestors(start):
        found, stack = set(), [start]
        while stack:
            for parent in parents.get(stack.pop(), ()):
                if parent not in found:
                    found.add(parent)
                    stack.append(parent)
        return found

    for r in links:
        if r.type == SP and (r.person_a_id in ancestors(r.person_b_id) or r.person_b_id in ancestors(r.person_a_id)):
            out["direct_line_spouses"].append(r.id)

    for p in people:
        if p.is_living and p.death_date:
            out["living_with_death_date"].append(p.id)
        if certainly_before(
            bounds(p.death_date, p.death_date_precision), bounds(p.birth_date, p.birth_date_precision)
        ):
            out["person_dates"].append(p.id)
    return out


class Command(BaseCommand):
    help = "Report (never change) family links and dates the write rules would refuse."

    def add_arguments(self, parser):
        parser.add_argument("--tree", type=int, help="Only this tree id.")
        parser.add_argument("--json", action="store_true", help="Machine-readable output.")

    def handle(self, *args, **options):
        trees = Tree.objects.order_by("id")
        if options["tree"]:
            trees = trees.filter(pk=options["tree"])
        totals, reports = Counter({key: 0 for key in FINDINGS}), []
        for tree in trees:
            found = {key: ids for key, ids in audit(tree).items() if ids}
            totals.update({key: len(ids) for key, ids in found.items()})
            if found:
                reports.append({"tree": tree.id, "findings": found})

        if options["json"]:
            self.stdout.write(json.dumps({"checked": trees.count(), "totals": dict(totals), "trees": reports}))
            return
        for report in reports:
            self.stdout.write(f"Tree {report['tree']}")
            for key, ids in report["findings"].items():
                self.stdout.write(f"  {key}: {len(ids)} ({', '.join(map(str, ids))})")
        self.stdout.write(f"Checked {trees.count()} trees. Totals:")
        for key, about in FINDINGS.items():
            self.stdout.write(f"  {key}: {totals[key]} ({about})")
