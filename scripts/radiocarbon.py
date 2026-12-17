"""Rebuild one representative dated sample per site from pinned research archives.

AIDA v6 (Palmisano et al., doi:10.5281/zenodo.17794379), NeoNet (Huet et al.,
doi:10.5334/joad.87) and IntCal20 (Reimer et al., doi:10.1017/RDC.2020.41).
AIDA ranges use equal-tailed 95% intervals computed here. NeoNet ranges
use the published bounds. Both describe individual samples. Settlement
duration and discovery dates cannot be inferred from these bounds.
"""

import csv
import hashlib
import io
import json
import math
import re
from pathlib import Path
from urllib.request import urlopen

ROOT = "https://raw.githubusercontent.com/"
AIDA = ROOT + "apalmisano82/AIDA/a915fe8d3b8d65ef5bf3f6fe64b1851291fa7fb1/"
NEONET = ROOT + "zoometh/neonet/cb7dc7cf1b4eda80f1e7ec84398ff30c946736b1/"
INTCAL = ROOT + "cran/rintcal/6f87e0f28ffaeb0a1ca0e62afd53618ea8a8569b/inst/extdata/intcal20.14c"
OUT = Path(__file__).resolve().parents[1] / "src/data/europe"


def fetch(url, expected):
    with urlopen(url, timeout=60) as response:
        payload = response.read()
    if hashlib.sha256(payload).hexdigest() != expected:
        raise ValueError(f"Unexpected SHA-256 for {url}")
    return payload.decode("utf-8")


def curve():
    """Linear interpolation to annual steps from 0 to 16000 cal BP."""
    data = fetch(INTCAL, "974a66649f2ac8a53e6c99e256b019ac6982f999b12dcf7193162d4c1c09168e")
    nodes = [
        tuple(map(int, row.split(",")[:3])) for row in data.splitlines() if not row.startswith("#")
    ]
    nodes.reverse()
    points = []
    for (bp, age, sd), (bp2, age2, sd2) in zip(nodes, nodes[1:]):
        if bp > 16000:
            break
        for year in range(bp, bp2):
            t = (year - bp) / (bp2 - bp)
            points.append((age + (age2 - age) * t, sd + (sd2 - sd) * t))
    return points


def calibrate(points, age, error):
    """Gaussian likelihood with measurement and curve variance and a uniform calendar prior."""
    weights = []
    for value, std in points:
        var = error**2 + std**2
        weights.append(math.exp(-0.5 * (value - age) ** 2 / var) / math.sqrt(var))

    def quantile(p):
        target = p * sum(weights)
        total = 0
        for bp, weight in enumerate(weights):
            total += weight
            if total >= target:
                # The year preceding 1 CE is 1 BCE.
                return 1950 - bp if bp < 1950 else 1949 - bp

    return quantile(0.975), quantile(0.025)


def publication_index(text):
    refs = {}
    for line in text.split("\n"):
        line = " ".join(line.split())
        year = re.search(r"(?:19|20)\d\d[a-z]?(?:-\d+)?", line)
        if year and len(line) > 60:
            key = line.partition(",")[0].lower(), year.group().lower()
            refs.setdefault(key, []).append(line)
    return refs


def citation(index, source):
    source = " ".join(source.split())
    if len(source) > 100 and "ﾖ" not in source and "ﾔ" not in source:
        return source.split("; http")[0]
    match = re.fullmatch(r"(.+?)(?: et al\.?| and .+?)? ((?:19|20)\d\d[a-zA-Z]?(?:-\d+)?)", source)
    if match:
        author, year = match.groups()
        refs = index.get((author.lower(), year.lower().replace("1997-98", "1997-8")), [])
        if " and " in source:
            second = source.split(" and ")[1].rsplit(" ", 1)[0].lower()
            refs = [r for r in refs if second in r.lower().partition(year)[0]]
        elif " et al" not in source:
            refs = [r for r in refs if " and " not in r.partition(year)[0]]
        if len(refs) == 1:
            return refs[0]
    return source if re.search(r"(?:19|20)\d\d", source) else ""


def italian():
    data = fetch(
        AIDA + "dates.csv", "d310f186fdea3663bc08d0430ba63659b8f179adddca9f18b99d6495368aa730"
    )
    index = publication_index(
        fetch(
            AIDA + "references.txt",
            "172adce5b471599d6a4f367b9ec680cb306a6ec8056c7b3b0f3e6b87bdc3b5a0",
        )
    )
    best = {}
    # Exclusions retained from the manual review of this specific snapshot.
    skip = (
        "Albenga wreck",
        "Arma dell'Aquila",
        "Caivano",
        "Chiaravalle",
        "Grotta Aisone",
        "Grotta dell'Edera",
        "Grotta del Fauno",
        "Lugo di Romagna",
        "Lavagnone",
        "Lagozza",
        "Molina di Ledro",
        "Manerba",
        "Piano di Cerreto",
        "Ponte di Val Gabbia",
        "Villa Comunale, Foggia",
        "Rome",
        "Parma-Via Guidorossi",
        "Fimon-Molino Casarotto",
        "San Paolo Belsito",
        "Privernum",
        "Monte Bagioletto",
        "Mondeval de Sora",
        "Latronico",
        "Grotta di Su Coluru",
        "Grotta di Filiestru",
        "Riparo di Romagnano",
        "Colle Santo Stefano",
        "Cala Giovanna",
        "Portonovo",
        "Forum Romanum",
    )
    for row in csv.DictReader(io.StringIO(data)):
        if (
            row["LocQual"] not in {"A", "B"}
            or row["Problems"]
            or not re.search(r"\d", row["LabID"])
        ):
            continue
        name = row["SiteName"].strip()
        if (
            name.startswith(skip)
            or "Basilicata" in name
            or row["LabID"] in {"OxA-21358", "Hd-20394"}
        ):
            continue
        material, context = row["Material"].strip(), row["SiteType"].strip().lower()
        if not context or not re.fullmatch(
            r"(?:charcoal|wood|grains?|seeds?|charred caryopsis|nutshells?|plant matter|vegetal material)(?: \((?:charred|twig)\))?",
            material,
        ):
            continue
        age, error = int(row["CRA"]), int(row["Error"])
        lat, lng = float(row["Latitude"]), float(row["Longitude"])
        if not (
            1500 <= age <= 11000 and 0 < error <= 150 and 35.4 < lat < 47.15 and 6.6 < lng < 18.6
        ):
            continue
        ref = citation(index, row["Source"])
        if len(ref) < 60 or "unpublished" in ref.lower() or any(c in ref for c in "ﾖﾔ?"):
            continue
        score = (row["LocQual"], material in {"charcoal", "wood"}, error, row["LabID"])
        key = lat, lng
        if key not in best or score < best[key][0]:
            best[key] = (
                score,
                dict(
                    name=name,
                    country="Italy",
                    lat=lat,
                    lng=lng,
                    material=material,
                    context=context,
                    period="",
                    refs=[ref],
                    key=row["LabID"],
                    id=row["DateID"],
                    precision=row["LocQual"],
                    age=age,
                    error=error,
                ),
            )
    seen = set()
    for _, row in sorted(best.values(), key=lambda item: item[0]):
        if row["name"] not in seen:
            seen.add(row["name"])
            yield row


def neonet(italy):
    data = fetch(
        NEONET + "R/app-dev-neonet2/c14_dataset_med_x_atl_2.tsv",
        "ea74e8509685a80082bcabb9e89de719c005947a0bb683a1cd7235f01262326a",
    )
    flags = fetch(
        NEONET + "inst/extdata/c14_aberrant_dates.tsv",
        "b1eb9d968860419c0fab5e59dea3b83d315c5a6e84267a74b01a0522d262dac1",
    )
    excluded = {r["key"] for r in italy}
    excluded.update(
        r["LabCode"]
        for r in csv.DictReader(io.StringIO(flags), delimiter="\t")
        if r["sourcedb"].startswith("neonet")
    )
    periods = {
        "EM": "Early Mesolithic",
        "MM": "Middle Mesolithic",
        "LM": "Late Mesolithic",
        "LMEN": "Late Mesolithic / Early Neolithic",
        "EN": "Early Neolithic",
        "EMN": "Early / Middle Neolithic",
        "MN": "Middle Neolithic",
        "LN": "Late Neolithic",
    }
    countries = {"Swiss": "Switzerland", "Andorre": "Andorra", "Corfu": "Greece"}
    best = {}
    for row in csv.DictReader(io.StringIO(data), delimiter="\t"):
        material, period = row["Material"].strip(), row["Period"].strip()
        lab = row["LabCode"].strip()
        if lab in excluded or not re.search(r"\d", lab) or "n/a" in lab or "?" in lab:
            continue
        if material not in {"plant seed", "wood charcoal", "animal bone"} or period not in periods:
            continue
        doi = re.search(r"10\.\d{4,9}/\S+", row["bib_url"].strip().rstrip(".,"))
        if not doi:
            continue
        country = countries.get(row["Country"], row["Country"])
        lat, lng = float(row["Latitude"]), float(row["Longitude"])
        name = row["SiteName"].strip()
        if "?" in name or name in {
            "Maisons-Alfort",
            "Torretta di Sezze",
            "Gospodska Pecina",
            "Cueva de La Fragua",
            "Cueva la Fragua",
            "Roucadour",
            "Cueva Murcielagos Zuheros",
            "Tumul del Padro",
            "Grotta di Latronico 3",
            "Abri du Roc Troue",
        }:
            continue
        # The two source tables order their calibrated bounds differently.
        start, end = sorted([int(row["taq"]), int(row["tpq"])])
        age, error = int(row["C14Age"]), int(row["C14SD"])
        if not (
            35 < lat < 50 and -10 < lng < 21 and -13000 < start < end < -2000 and 0 < error <= 150
        ):
            continue
        if country == "Italy" and any(
            name.lower() in r["name"].lower() or abs(lat - r["lat"]) + abs(lng - r["lng"]) < 0.02
            for r in italy
        ):
            continue
        score = (material != "plant seed", error, lab)
        key = name.lower(), country
        if key not in best or score < best[key][0]:
            best[key] = (
                score,
                dict(
                    name=name,
                    country=country,
                    lat=lat,
                    lng=lng,
                    material=material,
                    context="",
                    period=periods[period],
                    refs=[row["bib"].strip(), "https://doi.org/" + doi.group()],
                    key=lab,
                    age=age,
                    error=error,
                    start=start,
                    end=end,
                ),
            )
    seen = set()
    for _, row in sorted(best.values(), key=lambda item: item[0]):
        point = row["lat"], row["lng"]
        if point not in seen:
            seen.add(point)
            yield row


def main():
    italy = list(italian())
    points = curve()
    for row in italy:
        row["start"], row["end"] = calibrate(points, row["age"], row["error"])
    mediterranean = list(neonet(italy))
    rows = italy + mediterranean
    if (
        len(italy) != 252
        or len(mediterranean) != 278
        or len({r["refs"][1] for r in mediterranean}) != 117
    ):
        raise ValueError("Unexpected site or DOI count")
    if len({r["key"] for r in rows}) != len(rows) or len(
        {(r["lat"], r["lng"]) for r in rows}
    ) != len(rows):
        raise ValueError("Repeated laboratory code or coordinates")
    OUT.mkdir(parents=True, exist_ok=True)
    for dataset, records in [("aida", italy), ("neonet", mediterranean)]:
        records.sort(key=lambda r: (r["country"], r["name"]))
        text = json.dumps(records, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
        (OUT / f"{dataset}.json").write_text(text + "\n", encoding="utf-8")
        print(f"{dataset}: {len(records)} sites")


if __name__ == "__main__":
    main()
