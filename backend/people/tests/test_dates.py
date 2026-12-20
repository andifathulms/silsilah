"""Dates as ranges (people/kinship/dates.py)."""
from datetime import date

from django.test import SimpleTestCase

from people.kinship.dates import bounds, certainly_before

DAY = date(1960, 6, 1)


class DateRangeTests(SimpleTestCase):
    def test_bounds(self):
        self.assertEqual(bounds(None, "exact"), (None, None))
        for precision in ("exact", "", None):
            self.assertEqual(bounds(DAY, precision), (DAY, DAY))
        self.assertEqual(bounds(DAY, "year"), (date(1960, 1, 1), date(1960, 12, 31)))
        self.assertEqual(bounds(DAY, "about"), (date(1950, 1, 1), date(1970, 12, 31)))
        self.assertEqual(bounds(DAY, "before"), (None, DAY))
        self.assertEqual(bounds(DAY, "after"), (DAY, None))

    def test_only_certain_order_counts(self):
        about = bounds(date(1985, 1, 1), "about")
        self.assertFalse(certainly_before(bounds(date(1980, 1, 1), "exact"), about))  # 1975 to 1995
        self.assertTrue(certainly_before(bounds(date(1974, 1, 1), "exact"), about))
        self.assertFalse(certainly_before(bounds(DAY, "exact"), bounds(DAY, "before")))
        self.assertFalse(certainly_before(bounds(DAY, "after"), bounds(DAY, "exact")))
        self.assertFalse(certainly_before(bounds(None, "exact"), bounds(DAY, "exact")))
