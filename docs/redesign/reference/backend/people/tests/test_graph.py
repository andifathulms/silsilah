"""GET /api/trees/{id}/graph/: the whole tree, unpaginated, with an ETag
(spec-kinship §1.1 with the ranks of DECISIONS §11.13)."""
from django.db import connection
from django.test.utils import CaptureQueriesContext
from rest_framework.test import APITestCase

from people import structures
from people.models import Person
from people.tests.factory import build, member

PC, SP = "parent_child", "spouse"


def chain(n):
    """One line of n people, each the parent of the next (no real family)."""
    p = structures.Plan("chain", "Satu garis")
    names = [p.person(f"Orang {i}", "L" if i % 2 else "P") for i in range(n)]
    for parent, child in zip(names, names[1:]):
        p.kids([parent], [child])
    return p


class GraphCase(APITestCase):
    def load(self, plan, **kwargs):
        self.t = build(plan, **kwargs)
        self.url = f"/api/trees/{self.t.tree.id}/graph/"
        self.client.force_authenticate(self.t.owner)

    def get(self, user=None, **headers):
        if user:
            self.client.force_authenticate(user)
        return self.client.get(self.url, **headers)


class GraphPayloadTests(GraphCase):
    def test_everyone_in_one_response(self):
        self.load(chain(150), bulk=True)
        data = self.get().json()
        self.assertEqual(len(data["people"]), 150)
        self.assertEqual(len(data["relationships"]), 149)
        self.assertEqual(data["counts"], {"people": 150, "relationships": 149, "archived": 0})
        self.assertEqual((data["tree"], data["audience"]), (self.t.tree.id, "full"))
        self.assertNotIn("next", data)
        for rows in (data["people"], data["relationships"]):
            self.assertEqual([r["id"] for r in rows], sorted(r["id"] for r in rows))

    def test_people_are_the_detail_endpoints_people(self):
        self.load(structures.uji2())
        viewer = member(self.t.tree, "pembaca", "viewer")
        for user in (self.t.owner, viewer):
            for row in self.get(user).json()["people"]:
                row.pop("sibling_rank")
                self.assertEqual(row, self.client.get(f"/api/trees/{self.t.tree.id}/people/{row['id']}/").json())

    def test_archived_people(self):
        self.load(structures.uji2())
        viewer = member(self.t.tree, "pembaca", "viewer")
        gita = self.t.id["Gita Hermawan"]
        Person.objects.filter(pk=gita).update(is_archived=True)
        data = self.get().json()
        self.assertNotIn(gita, [p["id"] for p in data["people"]])
        self.assertFalse([r for r in data["relationships"] if gita in (r["person_a"], r["person_b"])])
        self.assertEqual([p["id"] for p in data["archived"]], [gita])
        self.assertEqual(data["counts"]["archived"], 1)
        self.assertEqual(self.get(viewer).json()["archived"], [])

    def test_viewer_gets_redacted_links_and_coparents(self):
        self.load(structures.uji2())
        viewer = member(self.t.tree, "pembaca", "viewer")
        budi, ani, citra = (self.t.id[n] for n in ("Budi Santoso", "Ani Wulandari", "Citra Dewi"))
        full, seen = self.get().json(), self.get(viewer).json()

        def marriage(data, a, b):
            return [r for r in data["relationships"] if r["type"] == SP and {r["person_a"], r["person_b"]} == {a, b}]

        self.assertEqual(marriage(full, budi, ani)[0]["end_reason"], "divorce")
        self.assertEqual(full["coparents"], [])
        self.assertEqual((seen["audience"], marriage(seen, budi, ani)), ("viewer", []))
        self.assertEqual(
            seen["coparents"], [{"person_a": budi, "person_b": ani, "marriage_rank": {str(budi): 1, str(ani): 1}}]
        )
        for data in (full, seen):  # the same order for every audience
            self.assertEqual(marriage(data, budi, citra)[0]["marriage_rank"], {str(budi): 2, str(citra): 1})
            ranks = {p["id"]: p["sibling_rank"] for p in data["people"]}
            self.assertEqual((ranks[self.t.id["Eko Prasetyo"]], ranks[self.t.id["Dian Lestari"]], ranks[ani]), (1, 2, None))
        self.assertIsNone(marriage(seen, budi, citra)[0]["start_date"])
        self.assertTrue(all(r["is_biological"] is None for r in seen["relationships"] if r["type"] == PC))

    def test_anonymous_needs_the_public_link(self):
        self.load(structures.uji2())
        self.client.force_authenticate(None)
        self.assertIn(self.get().status_code, (401, 403))
        self.t.tree.is_public_link_enabled = True
        self.t.tree.save()
        data = self.get().json()
        self.assertEqual((data["audience"], data["archived"], len(data["coparents"])), ("public", [], 1))
        self.assertNotIn("claimed_by", data["people"][0])


class GraphCachingTests(GraphCase):
    def test_etag_round_trip(self):
        self.load(structures.uji2())
        first = self.get()
        etag = first["ETag"]
        self.assertRegex(etag, r'^W/"[0-9a-f]{20}"$')
        again = self.get(HTTP_IF_NONE_MATCH=etag)
        self.assertEqual((again.status_code, again.content, again["ETag"]), (304, b"", etag))
        for res in (first, again):
            self.assertEqual(res["Cache-Control"], "private, no-cache")
            vary = {v.strip().lower() for v in res["Vary"].split(",")}
            self.assertLessEqual({"authorization", "cookie"}, vary)
        res = self.client.post(
            f"/api/trees/{self.t.tree.id}/change-requests/",
            {"ops": [{"action": "update_person", "target_person": self.t.id["Eko Prasetyo"],
                      "payload": {"nickname": "Eko kecil"}}]},
            format="json",
        )
        self.assertEqual(res.status_code, 201, res.data)
        changed = self.get(HTTP_IF_NONE_MATCH=etag)
        self.assertEqual(changed.status_code, 200)
        self.assertNotEqual(changed["ETag"], etag)

    def test_cross_origin_conditional_requests(self):
        """Dev and QA: the app and the API are on different ports."""
        self.load(structures.uji2())
        origin = "http://localhost:3000"
        with self.settings(CORS_ALLOWED_ORIGINS=[origin]):
            preflight = self.client.options(
                self.url, HTTP_ORIGIN=origin, HTTP_ACCESS_CONTROL_REQUEST_METHOD="GET",
                HTTP_ACCESS_CONTROL_REQUEST_HEADERS="authorization,if-none-match",
            )
            self.assertIn("if-none-match", preflight["Access-Control-Allow-Headers"])
            self.assertIn("ETag", self.get(HTTP_ORIGIN=origin)["Access-Control-Expose-Headers"])


class GraphQueryTests(GraphCase):
    def count(self, user):
        with CaptureQueriesContext(connection) as queries:
            self.assertEqual(self.get(user).status_code, 200)
        return len(queries)

    def test_at_most_eight_queries_whatever_the_size(self):
        counts = set()
        for plan in (structures.uji1(), structures.uji9()):
            self.load(plan, bulk=plan.key == "uji9")
            viewer = member(self.t.tree, f"pembaca-{plan.key}", "viewer")
            counts.add((self.count(self.t.owner), self.count(viewer)))
        self.assertEqual(len(counts), 1, counts)
        self.assertLessEqual(max(counts.pop()), 8)
