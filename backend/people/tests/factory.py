"""Turns a plan from people/structures.py into rows, for tests and for the
`seed_structures` command."""
from types import SimpleNamespace

from django.contrib.auth.models import User

from people.models import Person, Relationship
from trees.models import Tree, TreeMembership

PLAN_CODES = {"uji7": "gratis"}


def persist(plan, tree, *, bulk=False):
    """Create the plan's people and links in `tree`; returns {name: Person}.

    Normally every row goes through save() (change log, full_clean), so each
    fixture is also a test of the rules. ``bulk`` writes the rows directly:
    for the generated trees (Uji 8, Uji 9), where 1,700 checked saves are slow."""
    people = [Person(tree=tree, **row) for row in plan.people]
    if bulk:
        people = Person.objects.bulk_create(people)
    else:
        for person in people:
            person.save()
    p = {person.name: person for person in people}
    links = [
        Relationship(
            tree=tree, type=Relationship.TYPE_SPOUSE, person_a=p[a], person_b=p[b],
            start_date=start, end_date=end, end_reason=reason,
        )
        for a, b, start, end, reason in plan.marriages
    ] + [
        Relationship(
            tree=tree, type=Relationship.TYPE_PARENT_CHILD, person_a=p[parent], person_b=p[child],
            is_biological=bio, nonbio_kind=kind,
        )
        for _, parent, child, bio, kind in plan.edges
    ]
    if bulk:
        Relationship.objects.bulk_create(links)
    else:
        for link in links:
            link.save()
    return {person.name: person for person in Person.objects.filter(tree=tree)}


def build(plan, owner=None, plan_code=None, *, bulk=False):
    """A plan as a saved tree: SimpleNamespace(tree, owner, id={name: pk},
    p={name: Person}). Uji 7 is on Gratis, the others on Keluarga."""
    if owner is None:
        owner = User.objects.create_user(f"{plan.key}-owner", f"{plan.key}@example.com", "pass12345")
    tree = Tree.objects.create(
        name=plan.name, owner=owner, kinship_style=plan.kinship,
        plan=plan_code or PLAN_CODES.get(plan.key, "keluarga"),
    )
    TreeMembership.objects.create(tree=tree, user=owner, role="owner")
    p = persist(plan, tree, bulk=bulk)
    return SimpleNamespace(tree=tree, owner=owner, p=p, id={name: person.pk for name, person in p.items()})


def member(tree, username, role):
    """A fresh user with this role in the tree."""
    user = User.objects.create_user(username, f"{username}@example.com", "pass12345")
    TreeMembership.objects.create(tree=tree, user=user, role=role)
    return user


def link(tree, parent_or_spouse, other, type_=Relationship.TYPE_PARENT_CHILD):
    """The one relationship row between two people (either order for spouses)."""
    qs = Relationship.objects.filter(tree=tree, type=type_)
    found = qs.filter(person_a=parent_or_spouse, person_b=other).first()
    if found is None and type_ == Relationship.TYPE_SPOUSE:
        found = qs.filter(person_a=other, person_b=parent_or_spouse).first()
    return found
