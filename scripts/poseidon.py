#!/usr/bin/env python3
"""Reproduce the atlas's archaeological index from the Poseidon AADR v62 metadata.

Mallick & Reich (2024). Allen Ancient DNA Resource v62.0, September 16, 2024,
Harvard Dataverse. https://doi.org/10.7910/DVN/FFIDCW
Mallick et al. (2024). Scientific Data 11. https://doi.org/10.1038/s41597-024-03031-7

Only the ancient European locality, date, archaeological material and bibliography
fields are used. No genotypes, personal identifiers, or record identifiers are output.
The year bounds apply only to a representative dated record, not the site's lifespan.
"""

import csv
import hashlib
import html
import io
import json
import re
import unicodedata
from collections import Counter, defaultdict
from pathlib import Path
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1] / "src/data/europe"
BASE = "https://raw.githubusercontent.com/poseidon-framework/aadr-archive/7406a4162bbde48dbae41dc8e68381a30ce0116e"
FILES = {
    "North.janno": "0c8a106a54d9fbf9d6998817f2e9e140b1551ae5ea3ef4086fede04b894d64bd",
    "South.janno": "27343a8ccc509c95bb7cc102bb76efd9da2add13a5ba79e961ea2f0413a79c05",
    "North.bib": "77184db3a09b8643d56aba874e7f7bb6e04cf720a76e908027e51d136fc97b5c",
    "South.bib": "8ca9678f69e2ba3aa99899fc0da79a7c13d66e6e5793608c96a174b5cc44544a",
}


def source(name):
    part, ext = name.split(".")
    key = "AADR_v62_1240K_EuropeAncient" + part
    path = ROOT / name
    if path.exists():
        data = path.read_bytes()
    else:
        with urlopen(f"{BASE}/{key}/{key}.{ext}", timeout=40) as response:
            data = response.read()
    if hashlib.sha256(data).hexdigest() != FILES[name]:
        raise ValueError(f"{name}: source checksum mismatch")
    return data.decode()


def references():
    papers = {}
    for package in ["North.bib", "South.bib"]:
        for item in re.split("^@", source(package), flags=re.M):
            if not item.lower().startswith("article{"):
                continue
            key = item.split("{", 1)[1].split(",", 1)[0].strip()
            fields = {}
            for name, value in re.findall(r"^\s*(\w+)\s*=\s*(.+)$", item, re.M):
                val = value.strip().rstrip(",").strip('"{ }')
                fields[name.lower()] = html.unescape(re.sub(r"\s+", " ", val))
            if not all(fields.get(k) for k in ["doi", "author", "journal", "year", "title"]):
                continue
            if not re.fullmatch(r"10\.\d{4,9}/[a-zA-Z0-9._/-]+", fields["doi"]):
                continue
            if re.search(
                r"bioRxiv|medRxiv|preprint|target enrichment|protocol for|multiple sclerosis",
                " ".join((fields["journal"], fields["title"])),
                flags=re.I,
            ):
                continue
            author = (
                fields["author"].split(" and ")[0].replace("{", "").replace("}", "").split(",")[0]
            )
            if key == "GelabertNatHumBeh2025":
                author = "Pere Gelabert"
                fields["journal"] = "Nature Human Behaviour"
            papers[key] = dict(
                doi=fields["doi"],
                author=author,
                title=fields["title"],
                year=int(fields["year"]),
                journal=fields["journal"],
            )
    return papers


def material(value):
    value = value.lower()
    if value == "chewed birch pitch":
        return "birchPitch"
    if value == "calculus":
        return "calculus"
    if re.search("tooth|teeth|incisive|molar|canine|m2 upper", value):
        return "tooth"
    if re.search(
        "petrou|petro|cochlea|ossicle|bone|femur|tibia|radius|ulna|skull|crani|phalanx|clavicle|fibula|humerus|mandible|rib|metatarsal|parietal|temporal",
        value,
    ):
        return "bone"


def clean(value):
    text = unicodedata.normalize("NFC", value.strip())
    if text.startswith("'") and text.endswith("'"):
        text = text[1:-1].replace("''", "'")
    return re.sub(r"\s+", " ", text)


def project(row, papers):
    iso = row["Country_ISO"]
    if iso in {"DZ", "MA", "TN", "TR", "CY"}:
        return
    lat, lng = (round(float(row[k]), 6) for k in ["Latitude", "Longitude"])
    if not (35 <= lat <= 72 and -25 <= lng <= 45):
        return
    try:
        start, end = int(row["Date_BC_AD_Start"]), int(row["Date_BC_AD_Stop"])
    except ValueError:
        return
    if not (-18000 <= start <= end <= 1800) or not start or not end:
        return
    method = row["Date_Type"]
    if method == "C14" and not re.search(r"cal\s*B?CE", row["AADR_Date_Full_Info"], re.I):
        return
    if method not in ["C14", "contextual"] or end - start > 1500:
        return
    content = material(row["Source_Tissue"])
    if not content:
        return
    key = row["Publication"].split(";")[0]
    if key not in papers:
        return
    doi = row["AADR_Publication_DOI"].strip().removeprefix("doi:").strip()
    if doi.lower() != papers[key]["doi"].lower():
        return
    # Poseidon links this preprint to its published peer-reviewed successor.
    if key == "GelabertBioRxiv2023":
        if "GelabertNatHumBeh2025" not in row["Publication"]:
            return
        key = "GelabertNatHumBeh2025"
    label = clean(row["Location"])
    if re.search(r"^(n/a|\.|\?|unknown)|unknown.site|undetermined|unprovenanced", label, re.I):
        return
    name, _, location = label.partition(" (")
    location = location.removesuffix(")").replace(") (", ", ")
    if name == "Racton Man'":
        name = "Racton Man"
    # Exclude mismatched country/coordinate assignments seen in this release;
    # preserve offshore island and North Sea archaeological locations.
    if name in {
        "Bolores",
        "Weyhe-Dreye",
        "Hegenheim",
        "Karos-1",
        "Karos-2",
        "Karos-3",
        "Szederkény Kukorica-dűlő",
        "Szederkény-Kukorica-dülö",
        "Versend-Gilencsa",
        "Ballynahatty",
        "Keentagh Td.",
        "Rathlin Island",
        "Langenenslingen 'Alte Burg'",
        "Balladoole",
        "Strandhall",
    }:
        return
    if not name.strip():
        return
    return dict(
        name=name,
        location=location,
        iso=iso,
        country="Ukraine" if iso == "UA" else row["Country"],
        lat=lat,
        lng=lng,
        start=start,
        end=end,
        material=content,
        method=method,
        paper=key,
    )


def run():
    papers = references()
    groups = defaultdict(list)
    for part in ["North.janno", "South.janno"]:
        for row in csv.DictReader(io.StringIO(source(part)), delimiter="\t"):
            record = project(row, papers)
            if record:
                # For repeated records, keep a single representative dated find per locality.
                groups[(record["iso"], record["name"].casefold())].append(record)
    chosen = []
    for _, candidates in sorted(groups.items()):
        best = min(
            candidates,
            key=lambda s: (s["method"] != "C14", s["end"] - s["start"], s["start"], s["paper"]),
        )
        chosen.append(best)
    used = sorted(set(s["paper"] for s in chosen))
    ROOT.mkdir(exist_ok=True, parents=True)
    for name, obj in [("papers", {k: papers[k] for k in used}), ("locations", chosen)]:
        (ROOT / (name + ".json")).write_text(json.dumps(obj, ensure_ascii=False, indent=2) + "\n")
    print(
        len(chosen),
        "sites;",
        len(used),
        "papers; years",
        min(s["start"] for s in chosen),
        max(s["end"] for s in chosen),
    )
    for col in ["method", "iso", "material"]:
        print(Counter(s[col] for s in chosen))


if __name__ == "__main__":
    run()
