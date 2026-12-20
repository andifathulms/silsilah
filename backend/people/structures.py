"""Family-structure fixtures: the "Uji" trees of spec-kinship §6.1, as pure data.

No Django imports: `people/tests/factory.py` (tests) and the `seed_structures`
command (dev and QA seed) persist these plans. Every name is fictional.

Plan phase 01 copies this file byte for byte to `backend/people/structures.py`.
Run `python people/structures.py` to print each plan's summary.

Table notation used by `Plan.person`:
- born / died: "1947-09-12" exact, "1947" year only, "~1920" about (both stored
  as 1 January of that year, like PersonForm does);
- dead=True with no `died`: deceased, death date unknown.
- `kind` on parent edges: "" (biological), "adopted" (angkat), "raised" (asuh).
  Until commit K4 (phase 04) the persisters map every non-biological edge to
  `is_biological=False` and ignore `kind`.
"""
import random

GENDERS = {"L": "male", "P": "female", "-": ""}


def d(text):
    """A table date -> (iso date or None, precision)."""
    if not text:
        return None, "exact"
    if text.startswith("~"):
        return f"{text[1:]}-01-01", "about"
    if len(text) == 4:
        return f"{text}-01-01", "year"
    return text, "exact"


class Plan:
    """One fixture tree: people, marriages and parent edges, in creation order."""

    def __init__(self, key, name, plan="keluarga", kinship="umum"):
        self.key = key
        self.name = name
        self.plan = plan
        self.kinship = kinship
        self.people = []
        self.marriages = []
        self.edges = []
        self._names = set()

    def person(self, name, sex="-", born="", died="", dead=False, order=None):
        if name in self._names:
            raise ValueError(f"{self.key}: duplicate name {name}")
        self._names.add(name)
        birth, birth_p = d(born)
        death, death_p = d(died)
        self.people.append({
            "name": name,
            "gender": GENDERS[sex],
            "birth_date": birth,
            "birth_date_precision": birth_p,
            "death_date": death,
            "death_date_precision": death_p,
            "is_living": not (dead or death),
            "birth_order": order,
        })
        return name

    def marry(self, a, b, start=None, end=None, reason=""):
        self.marriages.append((a, b, start, end, reason))

    def kids(self, parents, children, bio=True, kind=""):
        for child in children:
            for parent in parents:
                self.edges.append(("pc", parent, child, bio, kind if not bio else ""))

    def summary(self):
        """(people, parent edges, marriages)."""
        return len(self.people), len(self.edges), len(self.marriages)


# ---------------------------------------------------------------- Uji 1-7

def uji1():
    p = Plan("uji1", "Uji 1 · Poligami")
    abdullah = p.person("Abdullah", "L", "~1920", "1990-08-21")
    siti = p.person("Siti Aminah", "P", "1925-02-17", "2001-10-03")
    umar = p.person("Umar", "L", "1922", "1949-11-05")
    fatimah = p.person("Fatimah", "P", "1928-06-09", "2005-04-12")
    khadijah = p.person("Khadijah", "P", "1935-12-25", "2012-01-30")
    yusuf = p.person("Yusuf", "L", "1947-09-12")
    ahmad = p.person("Ahmad", "L", "1944-05-02", "2010-03-18")
    aisyah = p.person("Aisyah", "P", "1947-11-20")
    hasan = p.person("Hasan", "L", "1954-01-15")
    zainab = p.person("Zainab", "P", "1958-04-04")
    ali = p.person("Ali", "L", "1960-09-09")
    ibrahim = p.person("Ibrahim", "L", "1963-12-01")
    nur = p.person("Nur Aini", "P", "1957-08-17")
    farhan = p.person("Farhan", "L", "1982-03-03")
    nabila = p.person("Nabila", "P", "1985-10-25")
    p.marry(abdullah, siti, "1942-06-10")
    p.marry(umar, fatimah, "1946-01-20", "1949-11-05", "death")
    p.marry(abdullah, fatimah, "1952-03-02")
    p.marry(abdullah, khadijah, "1956-07-15")
    p.marry(hasan, nur, "1980-02-10")
    p.kids([umar, fatimah], [yusuf])
    p.kids([abdullah, siti], [ahmad, aisyah])
    p.kids([abdullah, fatimah], [hasan])
    p.kids([abdullah, khadijah], [zainab, ali, ibrahim])
    p.kids([hasan, nur], [farhan, nabila])
    return p


def uji2():
    p = Plan("uji2", "Uji 2 · Cerai & menikah lagi")
    budi = p.person("Budi Santoso", "L", "1960-02-14")
    ani = p.person("Ani Wulandari", "P", "1963-07-08")
    eko = p.person("Eko Prasetyo", "L", "1986-09-01")
    dian = p.person("Dian Lestari", "P", "1989-12-12")
    citra = p.person("Citra Dewi", "P", "1968-04-25")
    fajar = p.person("Fajar Santoso", "L", "1999-01-30")
    dodi = p.person("Dodi Hermawan", "L", "1958-11-03")
    ina = p.person("Ina Marlina", "P", "1960-03-03", "1990-02-02")
    hendra = p.person("Hendra Hermawan", "L", "1984-05-05")
    gita = p.person("Gita Hermawan", "P", "2000-08-17")
    p.marry(budi, ani, "1985-05-12", "1995-03-20", "divorce")
    p.marry(budi, citra, "1997-10-10")
    p.marry(dodi, ina, "1982-04-04", "1990-02-02", "death")
    p.marry(ani, dodi, "1998-06-06")
    p.kids([budi, ani], [eko, dian])
    p.kids([budi, citra], [fajar])
    p.kids([dodi, ina], [hendra])
    p.kids([ani, dodi], [gita])
    return p


def uji3():
    p = Plan("uji3", "Uji 3 · Turun ranjang & ipar", kinship="jawa")
    karto = p.person("Mbah Karto", "L", "1915", "1985-04-14")
    painem = p.person("Mbah Painem", "P", "~1920", dead=True)
    joko = p.person("Joko", "L", "1946-02-10")
    slamet = p.person("Slamet", "L", "1949-06-21")
    harjo = p.person("Pak Harjo", "L", "1918", "1988-09-09")
    bu_harjo = p.person("Bu Harjo", "P", "~1922", "1999-12-01")
    sri = p.person("Sri", "P", "1950-01-05", "1980-07-14")
    tuti = p.person("Tuti", "P", "1953-03-30")
    umi = p.person("Umi", "P", "1956-11-11")
    agung = p.person("Agung", "L", "1971-04-04")
    wati = p.person("Wati", "P", "1974-09-09")
    yanti = p.person("Yanti", "P", "1984-06-06")
    bagus = p.person("Bagus", "L", "1980-10-10")
    p.marry(karto, painem)
    p.marry(harjo, bu_harjo)
    p.marry(joko, sri, "1970-05-20", "1980-07-14", "death")
    p.marry(joko, tuti, "1982-02-14")
    p.marry(slamet, umi, "1978-08-08")
    p.kids([karto, painem], [joko, slamet])
    p.kids([harjo, bu_harjo], [sri, tuti, umi])
    p.kids([joko, sri], [agung, wati])
    p.kids([joko, tuti], [yanti])
    p.kids([slamet, umi], [bagus])
    return p


def uji4():
    p = Plan("uji4", "Uji 4 · Anak angkat")
    rahmat = p.person("Rahmat Hidayat", "L", "1965-03-12")
    nur = p.person("Nur Fadilah", "P", "1967-07-19")
    tono = p.person("Tono", "L", "1974-06-15")
    sari = p.person("Sari", "P", "1975-02-28")
    putri = p.person("Putri Rahmawati", "P", "1993-04-21")
    rudi = p.person("Rudi", "L", "2001-11-30")
    andika = p.person("Andika Pratama", "L", "1990-08-08")
    alya = p.person("Alya", "P", "2018-03-03")
    raka = p.person("Raka", "L", "2021-07-07")
    p.marry(rahmat, nur, "1990-09-09")
    p.marry(putri, andika, "2016-12-12")
    p.kids([rahmat, nur], [putri], bio=False, kind="adopted")
    p.kids([tono, sari], [putri])  # never married
    p.kids([rahmat, nur], [rudi], bio=False, kind="raised")  # anak asuh
    p.kids([putri, andika], [alya, raka])
    return p


def uji5():
    p = Plan("uji5", "Uji 5 · Kembar & urutan lahir")
    agus = p.person("Agus Setiawan", "L", "1975-05-05")
    maya = p.person("Maya Anggraini", "P", "1978-08-18")
    # Created in this scrambled order on purpose.
    kids = [
        p.person("Bima", "L", "2009-12-01", order=6),
        p.person("Aqsa", "L", "2005-07-21", order=5),
        p.person("Shinta", "P", "2002-03-10", order=2),
        p.person("Cahaya", "P", "2012-02-10", "2012-02-15", order=7),
        p.person("Aqila", "P", "2005-07-21", order=3),
        p.person("Rama", "L", "2002-03-10", order=1),
        p.person("Aqil", "L", "2005-07-21", order=4),
    ]
    p.marry(agus, maya, "2000-01-15")
    p.kids([agus, maya], kids)
    return p


def uji6():
    p = Plan("uji6", "Uji 6 · Pernikahan sepupu")
    sastro = p.person("Mbah Sastro", "L", "1922", "1994-03-03")
    sumi = p.person("Mbah Sumi", "P", "1927-05-05", "2006-06-16")
    anton = p.person("Anton", "L", "1952-03-03")
    bambang = p.person("Bambang", "L", "1955-12-12")
    darsono = p.person("Pak Darsono", "L", "1930", "2000-10-10")
    sumarni = p.person("Bu Sumarni", "P", "1934-04-04", "2015-01-15")
    wulan = p.person("Wulan", "P", "1958-02-02")
    lina = p.person("Lina", "P", "1955-05-15")
    dimas = p.person("Dimas", "L", "1980-09-19")
    eka = p.person("Eka", "P", "1982-04-27")
    fikri = p.person("Fikri", "L", "2008-10-10")
    p.marry(sastro, sumi)
    p.marry(darsono, sumarni, "1955-06-01")
    p.marry(anton, lina, "1977-07-07")
    p.marry(bambang, wulan, "1979-09-09")
    p.marry(dimas, eka, "2006-06-06")
    p.kids([sastro, sumi], [anton, bambang])
    p.kids([darsono, sumarni], [wulan])
    p.kids([anton, lina], [dimas])
    p.kids([bambang, wulan], [eka])
    p.kids([dimas, eka], [fikri])
    return p


def uji7():
    p = Plan("uji7", "Uji 7 · Orang tua tidak lengkap", plan="gratis")
    suparman = p.person("Suparman", "L", "1940", "2012-05-05")
    suparmi = p.person("Suparmi", "P", "1944-08-08", "2019-11-11")
    lestari = p.person("Lestari", "P", "1966-06-06")
    siti = p.person("Siti Rohmah", "P", "1970-10-10")
    teguh = p.person("Teguh", "L", "1973-03-03")
    dewi = p.person("Dewi", "P", "1975-05-25")
    wahyu = p.person("Wahyu", "L", "1964-02-02")
    ayu = p.person("Ayu", "P", "1990-09-09")
    ilham = p.person("Ilham", "L", "1995-01-15")
    rizal = p.person("Rizal", "L", "1998-04-04")
    yuni = p.person("Yuni", "P", "1976-06-16")
    ade = p.person("Ade", "-", "2002-12-12")
    hendro = p.person("Hendro", "L", "1972-07-07")
    bayu = p.person("Bayu", "L", "1997-03-17")
    yanto = p.person("Yanto", "L", "1968-09-19")
    salsa = p.person("Salsa", "P", "2005-05-05")
    p.marry(suparman, suparmi, "1964-04-04")
    p.marry(lestari, wahyu, "1988-08-08")
    p.marry(teguh, yuni, "2000-02-20")
    p.marry(dewi, hendro, "1996-01-01", "2000-06-01")  # ended, no reason given
    p.marry(dewi, yanto, "2003-03-03")
    p.kids([suparman, suparmi], [lestari, siti, teguh, dewi])
    p.kids([lestari, wahyu], [ayu])
    p.kids([siti], [ilham])
    p.kids([teguh], [rizal])
    p.kids([teguh, yuni], [ade])
    p.kids([dewi, hendro], [bayu])
    p.kids([dewi, yanto], [salsa])
    return p


# ---------------------------------------------------------------- generators

MALE = [
    "Agus", "Bagas", "Cahyo", "Dimas", "Eko", "Fajar", "Gilang", "Hadi", "Imam", "Joko",
    "Kurnia", "Lukman", "Made", "Nanda", "Oki", "Pandu", "Rizky", "Surya", "Taufik", "Wahyu",
]
FEMALE = [
    "Ayu", "Bunga", "Citra", "Dewi", "Endah", "Fitri", "Gita", "Hana", "Indah", "Juwita",
    "Kartika", "Lestari", "Maya", "Nadia", "Okta", "Putri", "Rina", "Sari", "Tari", "Wulan",
]


class _Names:
    """Unique fictional names: a pool name plus a running number ("Bagas 37")."""

    def __init__(self, rng):
        self.rng = rng
        self.n = 0

    def __call__(self, sex):
        self.n += 1
        pool = MALE if sex == "L" else FEMALE
        return f"{self.rng.choice(pool)} {self.n}"


def _day(rng, year):
    """An exact date in `year` (days 1-28, so every month works)."""
    return f"{year:04d}-{rng.randint(1, 12):02d}-{rng.randint(1, 28):02d}"


def _life(rng, born_year):
    """(born, died) for a generated person: born before 1935 means deceased,
    65 to 85 years later."""
    born = _day(rng, born_year)
    if born_year >= 1935:
        return born, ""
    return born, _day(rng, born_year + rng.randint(65, 85))


def uji8():
    """A founder couple with 12 children; the odd-numbered six marry and have
    two or three children each (spec-structures S28)."""
    rng = random.Random(8_2026)
    p = Plan("uji8", "Uji 8 · Dua belas anak")
    names = _Names(rng)
    soekardi = p.person("Soekardi", "L", "1925", "1995-01-10")
    darmini = p.person("Darmini", "P", "1930", "2005-06-20")
    p.marry(soekardi, darmini, "1948-05-05")
    children = []
    for i in range(1, 13):
        sex = "L" if i % 2 else "P"
        year = 1948 + 2 * i
        born, died = _life(rng, year)
        children.append((p.person(names(sex), sex, born, died, order=i), sex, year, i))
    p.kids([soekardi, darmini], [c[0] for c in children])
    for child, sex, year, i in children:
        if i % 2 == 0:
            continue
        other = "P" if sex == "L" else "L"
        s_born, s_died = _life(rng, year + rng.randint(-2, 3))
        spouse = p.person(names(other), other, s_born, s_died)
        husband, wife = (child, spouse) if sex == "L" else (spouse, child)
        p.marry(husband, wife, _day(rng, year + 23))
        grandkids = []
        for j in range(rng.randint(2, 3)):
            g_sex = rng.choice("LP")
            g_born, g_died = _life(rng, year + 25 + 3 * j)
            grandkids.append(p.person(names(g_sex), g_sex, g_born, g_died, order=j + 1))
        p.kids([husband, wife], grandkids)
    return p


def uji9(total=600, generations=8, cross=40, per_gen=8, cap=32):
    """A 600-person, 8-generation tree of four founder families with 40
    marriages between those families (spec-kinship §6.1).

    Each couple has 2 to 4 children. In every generation but the last: first up
    to `per_gen` sons marry a daughter of another founder family born in the
    same generation (while the `cross` budget lasts); then, in birth order, the
    other children marry someone from outside (no parents in the tree) until
    `cap` couples go on. Creation stops at exactly `total` people.
    """
    rng = random.Random(9_2026)
    p = Plan("uji9", "Uji 9 · 600 orang")
    names = _Names(rng)
    family = {}  # person -> founder family index (the father's line)
    couples = []  # (husband, wife, year of the wedding)
    for f in range(4):
        year = 1820 + 3 * f
        h_born, h_died = _life(rng, year)
        w_born, w_died = _life(rng, year + 3)
        h = p.person(names("L"), "L", h_born, h_died)
        w = p.person(names("P"), "P", w_born, w_died)
        family[h] = family[w] = f
        p.marry(h, w, _day(rng, year + 24))
        couples.append((h, w, year + 24))
    cross_left = cross
    for gen in range(2, generations + 1):
        born_now = []  # (person, sex, family, birth year)
        for h, w, wed in couples:
            kids = []
            for i in range(rng.choice([2, 3, 3, 4])):
                if len(p.people) >= total:
                    break
                sex = rng.choice("LP")
                year = wed + 1 + 2 * i
                born, died = _life(rng, year)
                kid = p.person(names(sex), sex, born, died, order=i + 1)
                family[kid] = family[h]
                kids.append(kid)
                born_now.append((kid, sex, family[h], year))
            p.kids([h, w], kids)
        if gen == generations or len(p.people) >= total:
            break
        couples = []
        married = set()
        sons = [b for b in born_now if b[1] == "L"]
        daughters = [b for b in born_now if b[1] == "P"]
        made = 0
        for son, _, fam, year in sons:
            if not cross_left or made == per_gen:
                break
            bride = next((x for x in daughters if x[2] != fam and x[0] not in married), None)
            if bride is None:
                continue
            cross_left -= 1
            made += 1
            married.update({son, bride[0]})
            wed = max(year, bride[3]) + 22
            p.marry(son, bride[0], _day(rng, wed))
            couples.append((son, bride[0], wed))
        for kid, sex, fam, year in born_now:
            if len(couples) >= cap or len(p.people) >= total:
                break
            if kid in married:
                continue
            other = "P" if sex == "L" else "L"
            s_born, s_died = _life(rng, year + rng.randint(-3, 3))
            spouse = p.person(names(other), other, s_born, s_died)
            family[spouse] = fam
            married.add(kid)
            husband, wife = (kid, spouse) if sex == "L" else (spouse, kid)
            wed = year + 23
            p.marry(husband, wife, _day(rng, wed))
            couples.append((husband, wife, wed))
    return p


PLANS = [uji1, uji2, uji3, uji4, uji5, uji6, uji7, uji8, uji9]


def generation_count(plan):
    """Longest parent -> child chain, counted in people (1 = no parent edges)."""
    parents = {}
    for _, parent, child, _, _ in plan.edges:
        parents.setdefault(child, []).append(parent)
    depth = {}

    def walk(name):
        if name not in depth:
            depth[name] = 1 + max((walk(x) for x in parents.get(name, [])), default=0)
        return depth[name]

    return max((walk(person["name"]) for person in plan.people), default=0)


if __name__ == "__main__":
    for build in PLANS:
        plan = build()
        people, edges, marriages = plan.summary()
        print(f"{plan.key}: {people} people, {edges} parent edges, {marriages} marriages, "
              f"{generation_count(plan)} generations ({plan.name}, {plan.plan}, {plan.kinship})")
