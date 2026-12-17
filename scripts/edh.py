"""Import cited inscriptions from the Heidelberg Academy of Sciences and Humanities.
Derived data: CC BY-SA 4.0, https://github.com/epigraphic-database-heidelberg/data
Pass a local copy of the archived ZIP at REV. Keep the TEI and bibliography keys.
"""

import json, re, sys, zipfile
from collections import defaultdict
from pathlib import Path
from xml.etree import ElementTree as ET

REV = "45f166654ab4551a1954617a0df8e56fa7724ccb"
COUNTRIES = set(
    "al at ba be bg ch cz de dk es fr gb gr hr hu ie it lu me mk mt nl pl pt ro rs si sk ua uk xk".split()
)


def bibliography(data):
    papers, index = {}, defaultdict(list)
    for entry in re.split("^@", data, flags=re.M):
        if not entry.startswith("article{"):
            continue
        key = entry[8:].split(",")[0]
        record = dict(re.findall(r"^\s*(\w+) = \{(.*)\},?$", entry, re.M))
        if not all(record.get(f) for f in ("author", "title", "year", "journal", "note")):
            continue
        papers[key] = record
        for match in re.findall(r"\b\d{4}, \d{4}[a-z]?\b", record["note"]):
            index[match].append(key)
    return papers, index


def findspots(data):
    result = defaultdict(list)
    for feature in data["features"]:
        props = feature["properties"]
        name = props.get("modern_findspot", "")
        tm = props.get("trismegistos_geo_uri", "").split("/")[-1]
        geometry = feature.get("geometry")
        if not name or not tm.isdigit() or not geometry or geometry["type"] != "Point":
            continue
        lng, lat = geometry["coordinates"]
        if 35 < lat < 64 and -11 < lng < 41:
            geo = int(props["uri"].split("/")[-1])
            result[int(tm), name].append((geo, lng, lat, props.get("ancient_findspot", "")))
    return result


def read(xml, locations, index, papers):
    root = ET.fromstring(xml.replace(b' xmlns="http://www.tei-c.org/ns/1.0"', b""))
    date = root.find(".//origDate")
    if date is None:
        return
    try:
        start, end = [int(date.attrib[k + "-custom"]) for k in ("notBefore", "notAfter")]
    except (ValueError, KeyError):
        return
    if not start or not end or start > end or start < -1500 or end > 1500:
        return
    prov = root.find('.//provenance[@type="found"]')
    if prov is None:
        return
    country = prov.find('placeName[@type="modernCountry"]')
    if country is None:
        return
    iso = country.get("ref", "").strip("/").split("/")[-1]
    if iso not in COUNTRIES:
        return
    name = prov.findtext("placeName") or ""
    if not name or re.search("[�?\x00-\x1f]", name) or "unbekannt" in name:
        return
    ancient = root.findall(".//origPlace/placeName")
    if not ancient or ancient[-1].get("type"):
        return
    tm = ancient[-1].get("ref", "").split("/")[-1]
    if not tm.isdigit():
        return
    # Require both the Trismegistos ID and the modern name. Skip ambiguous matches.
    points = locations.get((int(tm), name))
    if not points or any(
        abs(v[1] - points[0][1]) > 0.05 or abs(v[2] - points[0][2]) > 0.05 for v in points
    ):
        return
    geo, lng, lat, old = min(points)
    # Omit inconsistent localities, including misplaced Valencian and Italian finds.
    if geo in {12018, 12093, 3944, 9169, 9194, 19772, 18996}:
        return
    refs = [" ".join("".join(el.itertext()).split()) for el in root.findall(".//bibl")]
    keys = {}
    for ref in refs:
        for ae in re.findall(r"\bAE (\d{4}, \d{4}[a-z]?)\b", ref):
            for key in index.get(ae, []):
                p = papers[key]
                author = p["author"].split(",")[0]
                if len(author) > 2 and any(author in b and p["year"] in b for b in refs):
                    keys[key] = ae
    if not keys:
        return
    key = min(keys)
    hd = root.findtext('.//idno[@type="localID"]')
    term = root.findtext(".//keywords/term")
    kind = root.findtext(".//objectType")
    material = root.findtext(".//material")
    if not term or not kind or "?" in term + kind:
        return
    transcription = re.search(rb'<!--(.*?)-->\s*<div type="edition"', xml, re.S)
    quote = " ".join(transcription[1].decode().split()) if transcription else ""
    date = prov.find("date")
    latest = date.get("notAfter", "") if date is not None else ""
    return dict(
        key=hd,
        name=name.removesuffix(", bei"),
        near=name.endswith(", bei"),
        iso="GB" if iso == "uk" else iso.upper(),
        lat=round(lat, 5),
        lng=round(lng, 5),
        start=start,
        end=end,
        geo=geo,
        term=term,
        kind=kind,
        material=material,
        quote=quote[:168] + ("…" if len(quote) > 168 else ""),
        by=latest if re.fullmatch(r"[12]\d{3}", latest) else "",
        paper=key,
        ae=keys[key],
    )


def run(archive, output):
    base = "data-" + REV + "/"
    with zipfile.ZipFile(archive) as z:
        papers, index = bibliography(z.read(base + "bibliography/edhBibliography.bib").decode())
        locations = findspots(json.loads(z.read(base + "geography/edhGeographicData.json")))
        sites = []
        invalid = 0
        for path in z.namelist():
            if path.startswith(base + "inscriptions/") and path.endswith(".xml"):
                try:
                    s = read(z.read(path), locations, index, papers)
                except ET.ParseError:
                    invalid += 1
                    continue
                if s:
                    sites.append(s)
    used = {s["paper"] for s in sites}
    sources = {
        k: {field: v for field, v in papers[k].items() if field != "note"} for k in sorted(used)
    }
    print(
        len(sites),
        "records",
        len(used),
        "articles;",
        invalid,
        "empty or malformed XML files skipped",
    )
    Path(output).write_text(
        json.dumps(dict(sites=sites, papers=sources), ensure_ascii=False), encoding="utf-8"
    )


if __name__ == "__main__":
    run(*sys.argv[1:])
