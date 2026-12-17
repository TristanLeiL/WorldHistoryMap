"""Import published European places and journal records from Pleiades (CC BY 3.0).
Run with GDAL/GEOS Python bindings. Input names are places.tar.gz and countries.geojson.
"""

import csv, gzip, hashlib, html, io, json, re, sys, tarfile, unicodedata
from collections import defaultdict
from pathlib import Path
from osgeo import ogr

ARCHIVE = "https://codeload.github.com/isawnyu/pleiades.datasets/tar.gz/ca350b1029e218e197e5826da3eae4b66143dc8b"
BOUNDARIES = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/ca96624a56bd078437bca8184e78163e5039ad19/geojson/ne_10m_admin_0_countries.geojson"
# Associations refer to journals, not the affiliations of individual authors.
SERIES = {
    "Papers of the British School at Rome": "British School at Rome",
    "Archaeological Reports": "Society for the Promotion of Hellenic Studies · British School at Athens",
    "British School at Athens": "British School at Athens",
    "Britannia": "Society for the Promotion of Roman Studies",
    "Journal of Roman Studies": "Society for the Promotion of Roman Studies",
    "Journal of Hellenic Studies": "Society for the Promotion of Hellenic Studies",
    "Antiquaries Journal": "Society of Antiquaries of London",
    "Archaeological Journal": "Royal Archaeological Institute",
    "Bulletin of the Institute of Classical Studies": "University of London",
    "Internet Archaeology": "University of York",
    "Archaeology Data Service": "University of York",
    "Proceedings of the Prehistoric Society": "The Prehistoric Society",
    "Medieval Archaeology": "Society for Medieval Archaeology",
    "Archaeologia Cantiana": "Kent Archaeological Society",
    "Transactions of the Bristol and Gloucestershire Archaeological Society": "Bristol and Gloucestershire Archaeological Society",
    "Surrey Archaeological Collections": "Surrey Archaeological Society",
    "Cambridge Archaeological Journal": "McDonald Institute for Archaeological Research, University of Cambridge",
    "Bulletin archéologique des Écoles françaises": "Écoles françaises à l’étranger",
    "Bulletin de correspondance hellénique": "École française d’Athènes",
    "École française de Rome": "École française de Rome",
    "Gallia": "CNRS",
    "Comptes rendus des séances de l’Académie des Inscriptions et Belles-Lettres": "Académie des inscriptions et belles-lettres",
    "Bulletin de la Société archéologique d’Eure-et-Loir": "Société archéologique d’Eure-et-Loir",
    "Bulletin de la Société préhistorique française": "Société préhistorique française",
    "Mélanges de la Casa de Velázquez": "Casa de Velázquez",
    "Bullettino della Commissione Archeologica Comunale di Roma": "Commissione Archeologica Comunale di Roma",
    "Scavi di Pompei": "Parco Archeologico di Pompei",
    "FOLD&R Italy": "Associazione Internazionale di Archeologia Classica",
    "Archeologia Classica": "Sapienza Università di Roma",
    "Studi Etruschi": "Istituto Nazionale di Studi Etruschi ed Italici",
    "Annali della Scuola Normale Superiore di Pisa": "Scuola Normale Superiore di Pisa",
    "Pontificia Accademia Romana di Archeologia": "Pontificia Accademia Romana di Archeologia",
    "Archäologischer Anzeiger": "Deutsches Archäologisches Institut",
    "Mitteilungen des deutschen archäologischen Instituts": "Deutsches Archäologisches Institut",
    "Römische Mitteilungen": "Deutsches Archäologisches Institut",
    "e-Forschungsberichte": "Deutsches Archäologisches Institut",
    "Chiron": "Deutsches Archäologisches Institut",
    "Archivo Español de Arqueología": "CSIC",
    "Cuadernos de Prehistoria y Arqueología de la Universidad de Granada": "Universidad de Granada",
    "Cuadernos de Prehistoria y Arqueología de la Universidad Autónoma de Madrid": "Universidad Autónoma de Madrid",
    "Boletín del Seminario de Estudios de Arte y Arqueología": "Universidad de Valladolid",
    "Saguntum": "Universitat de València",
    "Zephyrvs": "Universidad de Salamanca",
    "Complutum": "Universidad Complutense de Madrid",
    "Lucentum": "Universidad de Alicante",
    "Proceedings of the Danish Institute at Athens": "Danish Institute at Athens",
    "Opuscula: Annual of the Swedish Institutes at Athens and Rome": "Swedish Institutes at Athens and Rome",
    "Journal of the Royal Society of Antiquaries of Ireland": "Royal Society of Antiquaries of Ireland",
    "Transactions of the Royal Irish Academy": "Royal Irish Academy",
    "European Journal of Archaeology": "European Association of Archaeologists",
}
OTHER_JOURNALS = (
    "Antiquity",
    "Journal of Roman Archaeology",
    "Zeitschrift für Papyrologie und Epigraphik",
    "Journal of Archaeological Science",
    "Revue archéologique",
    "Rivista di Studi Pompeiani",
    "Oxford Journal of Archaeology",
    "Latomus",
    "Documents d’archéologie méridionale",
    "Archeologia e Calcolatori",
    "Archaeometry",
    "Archaeological and Anthropological Sciences",
    "Archaeological Prospection",
    "Archaeologia Cambrensis",
    "Yorkshire Archaeological Journal",
    "Antike Kunst",
    "Theoretical Roman Archaeology Journal",
    "Open Archaeology",
    "Notizie degli Scavi",
    "Groma. Documenting archaeology",
    "Bulletin Monumental",
    "BABESCH",
    "Bulletin Antieke Beschaving",
    "Glasgow Archaeological Journal",
    "World Archaeology",
    "Studii și Cercetări de Istorie Veche",
    "Archeologia veneta",
    "Bonner Jahrbücher",
    "Archäologisches Korrespondenzblatt",
    "ArcheoSciences",
    "Archaeologia Adriatica",
    "ArcheoLogica Data",
    "Archaeological Institute of Rome",
    "Aquitania",
    "Annuario della Scuola Archeologica di Atene",
    "Anales de Prehistoria y Arqueología",
    "Αρχαιολογικόν Δελτίον",
    "Archaiologikon Deltion",
    "Archaiologike Ephemeris",
    "Cronica Cercetărilor Arheologice",
    "Dacia",
    "Documenta Praehistorica",
    "Cahiers du Centre Gustave Glotz",
    "Cartagine. Studi e Ricerche",
    "Jahrbuch des Römisch-Germanischen Zentralmuseums",
    "Archeologia on line",
    "Archéologie en Languedoc",
    "Kuml",
    "Pontica",
    "Kokalos",
    "Memorias de Arqueología",
    "Anatolian Studies",
    "Iliria",
    "Palaeohistoria",
)


def fold(value):
    return "".join(ch for ch in unicodedata.normalize("NFD", value.casefold()) if ch.isalnum())


PREFIXES = {fold(j): v for j, v in SERIES.items()}
OTHERS = {fold(j) for j in OTHER_JOURNALS}


def institution(journal):
    normalized = fold(journal).removeprefix("the")
    for key, value in PREFIXES.items():
        if key in normalized:
            if key == "archaeologicaljournal" and normalized != key:
                continue
            return value
    if any(normalized.startswith(key) for key in OTHERS):
        return ""


def checked(path, expected):
    with path.open("rb") as f:
        digest = hashlib.sha256()
        while chunk := f.read(1048576):
            digest.update(chunk)
    if digest.hexdigest() != expected:
        raise ValueError(f"Checksum failed for {path}")
    return path


def geoindex(path):
    ogr.UseExceptions()
    ds = ogr.Open(str(path))
    for f in ds.GetLayer():
        if f["CONTINENT"] != "Europe":
            continue
        geo = f.GetGeometryRef()
        for g in (geo if geo.GetGeometryName() == "MULTIPOLYGON" else [geo]):
            xmin, xmax, ymin, ymax = g.GetEnvelope()
            if xmax > -12 and xmin < 42 and ymax > 34:
                yield (
                    (xmin, xmax, ymin, ymax),
                    g.Clone(),
                    f["ISO_A2_EH"],
                    f["NAME_EN"],
                    f["NAME_ZH"],
                )


def country(index, lon, lat):
    test = ogr.Geometry(ogr.wkbPoint)
    test.AddPoint_2D(lon, lat)
    for (xmin, xmax, ymin, ymax), g, code, en, zh in index:
        if xmin <= lon <= xmax and ymin <= lat <= ymax and g.Contains(test):
            if code == "RU" and 32.4 < lon < 36.55 and 44.3 < lat < 46:
                return "UA", "Ukraine", "乌克兰"
            return code, en, zh


def clean(s):
    return " ".join(html.unescape(re.sub("<[^>]+>", "", s or "")).split())


def publication(row):
    if not (
        row["Item Type"] == "journalArticle"
        and row["Publication Title"]
        and row["Title"]
        and row["Author"]
        and row["Publication Year"].isdigit()
    ):
        return
    title = clean(row["Title"])
    journal = clean(row["Publication Title"])
    org = institution(journal)
    if org is None:
        return
    if len(title) > 235 or re.search(
        r"^review|^book reviews|^compte rendu de|^untitled|\(review of |ISBN |\bpp\. \d+|\bPp\. \d+",
        title,
        re.I,
    ):
        return
    url = re.split(r"[?&]fbclid=|[?&]utm_|#ftn", row["Url"])[0].strip()
    doi = row["DOI"].strip()
    if re.fullmatch(r"10\.\d{4,9}/\S+", doi):
        url = "https://doi.org/" + doi
    url = url.replace("http://www.jstor.org", "https://www.jstor.org").replace(
        "http://www.persee.fr", "https://www.persee.fr"
    )
    if not url.startswith("https://") or any(
        s in url
        for s in [
            " ",
            "@",
            "proxy.",
            "ezproxy",
            "library.",
            "login.",
            "login?",
            "google.com",
            "facebook.com",
            "academia.edu",
            "researchgate.net",
        ]
    ):
        return
    return dict(
        key=row["Key"],
        title=title,
        author=clean(row["Author"]),
        year=int(row["Publication Year"]),
        journal=journal,
        url=url,
        institution=org,
    )


def location(site):
    precise = {
        f["id"] for f in site["features"] if f["properties"].get("location_precision") == "precise"
    }
    dated = [
        f
        for f in site["locations"]
        if f["id"] in precise
        and f["review_state"] == "published"
        and f.get("associationCertainty") == "certain"
        and f.get("start")
        and f.get("end")
        and -18000 <= f["start"] <= f["end"] <= 2000
    ]
    if dated:
        return min(f["start"] for f in dated), max(f["end"] for f in dated)


def archive_sites(path, abstracts):
    by_place = defaultdict(list)
    with gzip.open(path) as stream, tarfile.open(
        fileobj=stream, mode="r|", bufsize=262144
    ) as archive:
        for item in archive:
            if not item.isfile():
                continue
            if item.name.endswith("/data/bibliography/zotero.csv"):
                data = io.StringIO(archive.extractfile(item).read().decode("utf-8-sig"))
                publications = []
                for row in csv.DictReader(data):
                    if p := publication(row):
                        publications.append(p)
                        if row["Abstract Note"].strip():
                            abstracts[p["key"]] = hashlib.sha256(
                                row["Abstract Note"].encode()
                            ).hexdigest()
            elif item.name.endswith("/data/bibliography/zotkeys2pids.json"):
                keys = json.loads(archive.extractfile(item).read())
                for p in publications:
                    for pid in keys.get(p["key"], []):
                        by_place[pid].append(p)
            elif "/data/json/" in item.name:
                pid = Path(item.name).stem
                if pid in by_place:
                    yield pid, by_place[pid], json.loads(archive.extractfile(item).read())


def entries(root, abstracts):
    index = list(
        geoindex(
            checked(
                root / "countries.geojson",
                "239eec57ac17f100a11e2536cffc56752c318b50ae765b0918ff7aab4ce8f255",
            )
        )
    )
    archive = checked(
        root / "places.tar.gz", "2d79513bd7293331f874a818de2b40edf8bf85d8a0f0619979ada1e5f902452e"
    )
    for pid, pubs, s in archive_sites(archive, abstracts):
        if not s.get("reprPoint") or s["review_state"] != "published":
            continue
        ignored = set(
            "label settlement-modern people region hill plain forest island lake unlocated province-2 pass road cultural-landscape protected-area-modern spring field".split()
        )
        if (
            not (set(s["placeTypes"]) - ignored)
            or "?" in s["title"]
            or s["title"] == "Unnamed bridge"
        ):
            continue
        if int(pid) in {570336, 590414, 52087519, 965050506} or "unlocated" in s["placeTypes"]:
            continue
        cited = {
            r["bibliographicURI"].split("/")[-1] for r in s["references"] if r["bibliographicURI"]
        }
        pubs = [r for r in pubs if r["key"] in cited]
        if not pubs:
            continue
        lon, lat = s["reprPoint"]
        if not (-12 < lon < 42 and 34 < lat < 72):
            continue
        dates = location(s)
        loc = country(index, lon, lat)
        if not dates or not loc:
            continue
        code, en, zh = loc
        if int(pid) == 157940:
            code, en, zh = "FR", "France", "法国"
        authors = list(dict.fromkeys(c["name"] for c in s["creators"] if c["name"]))
        yield dict(
            pid=int(pid),
            name=clean(s["title"]),
            lat=lat,
            lng=lon,
            start=dates[0],
            end=dates[1],
            countryEn=en,
            countryZh=zh,
            iso2=code,
            types=s["placeTypes"],
            description=clean(s["description"]),
            refs=sorted(pubs, key=lambda r: -r["year"]),
            creators=authors,
        )


if __name__ == "__main__":
    root = Path(sys.argv[1])
    abstracts = {}
    sites = sorted(entries(root, abstracts), key=lambda s: s["pid"])
    papers = {p["key"] for s in sites for p in s["refs"]}
    print(len(sites), "places", len(papers), "journal records")
    if len(sites) != 909 or len(papers) != 925:
        raise ValueError("Check input snapshot or GIS library")
    (root / "entries.json").write_text(
        json.dumps(sites, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    source = Path(__file__).resolve().parent
    notes = source.parent / "src/data/highlights.json"
    if notes.exists():
        summaries = json.loads(notes.read_text())
        pairs = {(str(s["pid"]), p["key"]) for s in sites for p in s["refs"]}
        for pid, note in summaries.items():
            if (pid, note["key"]) not in pairs or note["key"] not in abstracts:
                raise ValueError(f"Invalid abstract {pid}")
        hashes = {r["key"]: abstracts[r["key"]] for r in summaries.values()}
        expected = json.loads((source / "abstract-sha256.json").read_text())
        if expected != hashes:
            raise ValueError("Check original abstracts for changes.")
        descriptions = json.loads((source.parent / "src/data/places.zh.json").read_text())
        if descriptions.keys() != {
            str(s["pid"])
            for s in sites
            if str(s["pid"]) not in summaries
            and not s["description"].startswith("An ancient place, cited:")
        }:
            raise ValueError("Check translations against original places.")
        (root / "abstract-sha256.json").write_text(json.dumps(hashes, indent=2))
        print(len(hashes), "linked abstracts")
