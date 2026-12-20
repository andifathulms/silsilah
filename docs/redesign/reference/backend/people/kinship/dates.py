"""How sure a date is, as a range: the write rules refuse only what is
impossible for every reading of both dates."""
from datetime import date

ABOUT_YEARS = 10  # "sekitar 1960" may mean 1950 to 1970


def bounds(d, precision):
    """(earliest, latest) day a date can mean; None is unbounded."""
    if d is None:
        return (None, None)
    if precision == "year":
        return (date(d.year, 1, 1), date(d.year, 12, 31))
    if precision == "about":
        return (date(max(1, d.year - ABOUT_YEARS), 1, 1), date(min(9999, d.year + ABOUT_YEARS), 12, 31))
    if precision == "before":
        return (None, d)
    if precision == "after":
        return (d, None)
    return (d, d)


def certainly_before(a, b):
    """True when every day a can mean is earlier than every day b can mean."""
    return a[1] is not None and b[0] is not None and a[1] < b[0]
