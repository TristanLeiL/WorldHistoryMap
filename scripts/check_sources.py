"""核对地图中的遗产编号、经纬度与 UNESCO 名录链接。可传入本地快照路径。"""

import argparse
import hashlib
import json
import re
from pathlib import Path
from urllib.request import urlopen

SOURCE = (
    "https://raw.githubusercontent.com/eprendergast/unesco-api/"
    "4eeb48e81cedb57584ef0d0d5260bb31ac8923a3/app/data/unesco.xml"
)
SHA256 = "c14a2b3fb8c0dfe644656717469a943b1e6f36410e5daff3a6f94c2df189358e"
SITES = Path(__file__).resolve().parents[1] / "src/data/sites.json"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("snapshot", nargs="?", type=Path, help="本地 unesco.xml")
    path = parser.parse_args().snapshot
    if path:
        data = path.read_bytes()
    else:
        with urlopen(SOURCE, timeout=30) as response:
            data = response.read()
    if hashlib.sha256(data).hexdigest() != SHA256:
        raise SystemExit("快照 SHA-256 不匹配，请核对文件来源。")

    # 该快照的简介含未闭合的 HTML 标签，仅读取每行内四个纯文本字段。
    records = {}
    for row in re.findall(r"<row>(.*?)</row>", data.decode("utf-8"), re.S):
        fields = dict(re.findall(r"<(id_number|latitude|longitude|http_url)>([^<]+)</\1>", row))
        records[int(fields["id_number"])] = (
            float(fields["latitude"]), float(fields["longitude"]), fields["http_url"]
        )

    sites = json.loads(SITES.read_text(encoding="utf-8"))
    if not sites or len({site["id"] for site in sites}) != len(sites):
        raise SystemExit("地图数据为空或包含重复遗产编号。")
    for site in sites:
        code = site["id"]
        expected = (site["lat"], site["lng"], f"https://whc.unesco.org/en/list/{code}")
        if records.get(code) != expected:
            raise SystemExit(f"{site['name']}（{code}）的编号、坐标或名录链接不匹配。")
    print(f"快照校验通过，{len(sites)} 处遗产的编号、坐标和名录链接均与快照一致。")


if __name__ == "__main__":
    main()
