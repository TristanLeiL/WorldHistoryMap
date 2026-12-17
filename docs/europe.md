# 欧洲发现的来源与复现指南 · European discoveries, sources and reproduction

## 如何读图 · Reading the map

“欧洲发现”收录 **5,852 条记录**，覆盖 40 个现代国家和地区。五个资料库的收录范围不同，同一地点可能对应多件铭文、样本或文献。6,091 次文献关联中有重复引用。地图点位代表资料记载的地点或附近区域，精度因来源而异。点位密集程度也受出版和数字化覆盖影响。

**European discoveries** contains **5,852 records** across 40 present-day countries and territories. Coverage varies by archive. One location can have several inscriptions, samples or references. The 6,091 citation links include repeated works. Points represent reported localities or their vicinity, with varying precision. Publication and digitisation coverage also affect the density of points.

| 资料库 · Archive | 记录数 · Records | 记录单位 · Unit | 生成文件 · Generated files in `src/data/europe/` |
| --- | ---: | --- | --- |
| EDH | 3,078 | 铭文 · Inscription | `inscriptions.json` |
| AADR | 1,335 | 地点的代表性材料 · Representative material per locality | `locations.json`, `papers.json` |
| Pleiades | 909 | 古地名条目 · Gazetteer entry | `entries.json` |
| NeoNet | 278 | 测年样本 · Dated sample | `neonet.json` |
| AIDA | 252 | 测年样本 · Dated sample | `aida.json` |

### 检索与核对 · Checking a record

可用铭文号 [HD000004](https://github.com/epigraphic-database-heidelberg/data/blob/45f166654ab4551a1954617a0df8e56fa7724ccb/inscriptions/1/1/HD000004.xml) 或论文 DOI [10.1038/s41467-019-13549-9](https://doi.org/10.1038/s41467-019-13549-9) 搜索。打开条目，在“研究与出处”中核对文献，再用“查看来源档案”追溯原始记录或所属数据集。导出的 CSV 含中英文简介、资料库、标识符、引文和来源说明。请保留这些字段，以便复核和署名。

Search for the inscription ID or DOI above. Open the entry and check **Research & sources**, then follow **Source archive** to the source record or collection. Keep the bilingual summaries, archive, identifier, references and credits in the exported CSV for verification and attribution.

- **期刊关联机构 / Journal institution** 显示与刊物相关的学会、学院、博物馆等。作者单位、发掘团队和资助方需另查原文。未匹配的刊物没有机构标签。

  The filter identifies societies, academies, museums and other bodies associated with a journal. Check the paper for author affiliations, excavators and funding. Unmatched journals have no institution label.
- **学术公报 / Bulletins** 根据刊名或缺少刊名时的题名匹配 `Bulletin`、`Boletín`、`Mitteilungen` 等词，当前匹配 279 条记录。筛选可能遗漏缩写或其他语言的公报，也可能包含误匹配。
  This title-based filter matches 279 records using terms such as *Bulletin*, *Boletín* and *Mitteilungen* in the journal name, falling back to the work title. Abbreviations, other languages and incidental matches can affect the results.
- **论文摘要 / Abstracts** 展示 124 条依据论文摘要撰写的双语简介，详情中标明所用引文。“发现故事”还包括 24 条考古材料简介，共 148 条。

  The 124 bilingual summaries based on abstracts identify the corresponding citation in the detail view. **Stories** also includes 24 archaeological material profiles, bringing the total to 148.

## 年代与坐标 · Dates and coordinates

CSV 的 `Latitude`、`Longitude` 分别为十进制度的纬度、经度。`Start` 和 `End` 表示日历年代范围，负数表示公元前，正数表示公元，公元前 1 年后直接是公元 1 年。测年样本的范围仅适用于所选材料。木炭等材料的年龄可能早于实际使用或埋藏时间。发现时间、遗址存续期和论文发表年份需分别查证。

The CSV gives latitude and longitude in decimal degrees. Negative `Start` and `End` years indicate BCE, positive years CE, with no year zero. A sample interval applies to the selected material. Charcoal, for example, can predate its use or deposition. Discovery dates, occupation spans and publication years require separate evidence.

放射性碳年龄 `BP` 以 1950 年为参照，`±` 后为报告的测量误差。大气中的碳-14 浓度随时间变化，直接用 1950 减去 BP 值无法得到可靠的日历年代。校正后的概率分布可能有多个峰，地图只展示区间的两个端点。

A radiocarbon age in BP uses 1950 as its reference year. The value after ± is the reported measurement error. Changes in atmospheric carbon-14 require calibration before converting a radiocarbon age to a calendar date. A calibrated distribution may have multiple peaks. The map shows only the outer bounds.

## 来源、处理与许可 · Sources, transformations and reuse

下列许可分别适用于对应来源。引用或再发布时请保留作者、来源链接、版本、许可和修改说明。论文、插图及第三方网页各有其权利声明。

The terms below apply to the respective sources. Retain creator credits, links, versions, licences and change notices when citing or redistributing material. Articles, illustrations and linked websites have their own rights statements.

### EDH · 海德堡铭文数据库

[Heidelberg Academy of Sciences and Humanities, Epigraphic Database Heidelberg](https://github.com/epigraphic-database-heidelberg/data/tree/45f166654ab4551a1954617a0df8e56fa7724ccb) · [Data reuse options](https://doi.org/10.11588/heidok.00026599) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)

[导入脚本](../scripts/edh.py) 以 Trismegistos 地名编号和现代发现地名匹配 TEI XML 与地理记录，剔除歧义点位。脚本根据《铭文学年鉴》（AE）编号、作者和年份关联文献，共保留 1,388 条书目记录。年代指铭文断代。“至迟于”来自发现时间上限。转写节选保留缺损、补字等编辑标记。筛选、关联、截取和翻译后的 EDH 衍生资料继续采用 CC BY-SA 4.0。

The [importer](../scripts/edh.py) matches TEI XML to geographic records by Trismegistos place ID and modern findspot name, excluding ambiguous points. It links 1,388 bibliographic records using *L’Année épigraphique* (AE) identifiers, authors and years. The timeline dates the inscription. “Found by” gives an upper bound on discovery. Excerpts retain editorial marks for gaps and restorations. The filtered, linked, excerpted and translated EDH material remains under CC BY-SA 4.0.

### Pleiades · 古地名录

[Pleiades contributors, gazetteer datasets](https://github.com/isawnyu/pleiades.datasets/tree/ca350b1029e218e197e5826da3eae4b66143dc8b) · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) · [Natural Earth boundaries](https://github.com/nvkelso/natural-earth-vector/blob/ca96624a56bd078437bca8184e78163e5039ad19/geojson/ne_10m_admin_0_countries.geojson) · [Public domain](https://www.naturalearthdata.com/about/terms-of-use/)

[脚本](../scripts/pleiades.py) 连接地点条目和 Zotero 书目，筛出 925 条不同的期刊文献记录。地图采用条目的代表点和现代国界归类。年代取自已发布、定位精度标为精确且关联确定的位置记录，最早与最晚年份之间可能存在空档。引用文献可作延伸阅读，是否为首次发现报告需查原文。条目保留地名录贡献者姓名和原始链接，如 [Stoneyford](https://pleiades.stoa.org/places/20614)。

The [importer](../scripts/pleiades.py) joins published places with 925 distinct Zotero journal records. It uses each place’s representative point and modern boundaries for country assignment. Dates span the earliest and latest bounds of published locations marked precise and certainly associated. Gaps may occur within that span. References provide further reading and may postdate the original discovery. Each entry credits the gazetteer contributors and links to the original place.

### AADR · 古代材料档案

- [Mallick, S. & Reich, D. (2024). The Allen Ancient DNA Resource, v62.0, September 16, 2024. Harvard Dataverse](https://doi.org/10.7910/DVN/FFIDCW)
- [Mallick et al. (2024). The Allen Ancient DNA Resource (AADR) a curated compendium of ancient human genomes. Scientific Data 11](https://doi.org/10.1038/s41597-024-03031-7) · [Poseidon v62 snapshot](https://github.com/poseidon-framework/aadr-archive/tree/7406a4162bbde48dbae41dc8e68381a30ce0116e)

[脚本](../scripts/poseidon.py) 读取欧洲南、北两包的地点和书目元数据，按国家代码与地名分组，每组优先选取标有校正年代、区间较窄的材料。共 976 条采用已校正的碳-14 年代，359 条按考古语境断代，关联 94 篇有 DOI 的论文。输出不含基因型或个人标识。引用时请列明上述数据版本、资源论文和对应的原始研究，复用前查阅档案及原论文的使用条款。

The [importer](../scripts/poseidon.py) reads the northern and southern European metadata and bibliographies. It groups by country code and place name, preferring calibrated records and narrower intervals. The selection includes 976 calibrated radiocarbon dates and 359 contextual dates, linked to 94 papers with DOIs. The output excludes genotypes and personal identifiers. Cite the specified dataset version, resource paper and relevant original study, and consult their terms before reuse.

### AIDA · 意大利放射性碳测年档案

[Palmisano et al., Archive of Italian radiocarbon DAtes v6.0](https://doi.org/10.5281/zenodo.17794379) · [AIDA snapshot](https://github.com/apalmisano82/AIDA/tree/a915fe8d3b8d65ef5bf3f6fe64b1851291fa7fb1) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
[Reimer et al. (2020), IntCal20](https://doi.org/10.1017/RDC.2020.41) · [Curve via rintcal](https://github.com/cran/rintcal/blob/6f87e0f28ffaeb0a1ca0e62afd53618ea8a8569b/inst/extdata/intcal20.14c)

[测年脚本](../scripts/radiocarbon.py) 筛选有文献依据的植物材料，保留实验室编号及 AIDA 编号。A级点位代表遗址中心，B级点位的样本在约 2 公里范围内。项目将 IntCal20 曲线按年线性插值，合并测量方差与曲线方差，采用高斯似然和均匀日历年先验，取第 2.5 与 97.5 百分位作为约 95% 等尾区间。这一校正结果由本项目计算。

The [script](../scripts/radiocarbon.py) selects documented plant materials and retains laboratory and AIDA identifiers. Grade A coordinates represent a site centroid. Grade B places the sample within approximately 2 km of the point. The project computes approximate 95% equal-tailed intervals using annual linear interpolation of IntCal20, combined measurement and curve variances, a Gaussian likelihood and a uniform calendar-year prior. The endpoints are the 2.5th and 97.5th percentiles.

### NeoNet · 地中海与大西洋沿岸测年记录

[Huet et al., Journal of Open Archaeology Data](https://doi.org/10.5334/joad.87) · University of Pisa [10.13131/archelogicadata-yb11-yb66](https://doi.org/10.13131/archelogicadata-yb11-yb66) · [10.13131/unipi/z332-ye56](https://doi.org/10.13131/unipi/z332-ye56) · [NeoNet snapshot](https://github.com/zoometh/neonet/tree/cb7dc7cf1b4eda80f1e7ec84398ff30c946736b1) · [Repository licence, GPLv3](https://github.com/zoometh/neonet/blob/cb7dc7cf1b4eda80f1e7ec84398ff30c946736b1/LICENSE)

同一测年脚本从合并表选取种子、木炭或动物骨样本，排除标记的异常年代，并检查与 AIDA 的重复记录。地图沿用资料库提供的校正区间，共关联 117 个不同的 DOI。此处仅引用测年事实、样本背景和文献出处。代码仓库采用 GPLv3，未找到独立的数据许可。批量复用前请向来源方核实数据使用条件。

The same script selects seeds, wood charcoal and animal bone from the combined table, excludes flagged dates and checks for overlap with AIDA. It uses the supplied calibrated bounds and links to 117 distinct DOIs. The atlas cites factual measurements, sample context and references only. The repository carries GPLv3. No separate data licence was identified. Check with the source before bulk reuse.

## 复现固定版本 · Reproduce the pinned snapshots

在项目根目录执行下列 Bash 命令。需要网络、Python 3.9 或以上、带 GEOS 支持的 GDAL Python 绑定（`osgeo.ogr`）、`curl` 和 GNU 命令行工具。以下示例使用 Debian 或 Ubuntu 的 `/usr/bin/python3` 和 `python3-gdal`。脚本和必要的编辑文件会复制到临时目录，六个生成文件与项目中的版本逐一比较，现有地图数据保持原样。

Run the Bash commands below from the project root. They require internet access, Python 3.9 or later, GDAL Python bindings with GEOS support (`osgeo.ogr`), `curl` and GNU command-line tools. The example uses Debian or Ubuntu’s `/usr/bin/python3` with `python3-gdal`. It copies the importers and editorial inputs to a temporary directory, rebuilds six files there and compares each with the project copy without overwriting the map data.

```bash
(
  set -eu
  py=/usr/bin/python3
  "$py" -c 'from osgeo import ogr'
  work=$(mktemp -d)
  echo "$work"
  out="$work/src/data/europe"
  mkdir -p "$out" "$work/scripts"
  cp scripts/{edh,pleiades,poseidon,radiocarbon}.py scripts/abstract-sha256.json "$work/scripts/"
  cp src/data/{highlights,places.zh}.json "$work/src/data/"

  curl -fL --retry 3 -o "$work/edh.zip" \
    https://codeload.github.com/epigraphic-database-heidelberg/data/zip/45f166654ab4551a1954617a0df8e56fa7724ccb
  echo "e59e92391da8b86f3ed33673f7e31b1015962d0ffc11995c3035a6c60db96b10  $work/edh.zip" | sha256sum --check
  "$py" "$work/scripts/edh.py" "$work/edh.zip" "$out/inscriptions.json"

  curl -fL --retry 3 -o "$work/places.tar.gz" \
    https://codeload.github.com/isawnyu/pleiades.datasets/tar.gz/ca350b1029e218e197e5826da3eae4b66143dc8b
  curl -fL --retry 3 -o "$work/countries.geojson" \
    https://raw.githubusercontent.com/nvkelso/natural-earth-vector/ca96624a56bd078437bca8184e78163e5039ad19/geojson/ne_10m_admin_0_countries.geojson
  "$py" "$work/scripts/pleiades.py" "$work"
  cp "$work/entries.json" "$out/"

  "$py" "$work/scripts/poseidon.py"
  "$py" "$work/scripts/radiocarbon.py"
  for file in inscriptions entries locations papers aida neonet
  do
    cmp "src/data/europe/$file.json" "$out/$file.json"
    echo "$file.json OK"
  done
)
```

`poseidon.py`、`radiocarbon.py` 自动获取固定提交的原始文件并检查 SHA-256。`pleiades.py` 验证下载包、国界文件、摘要哈希和译文所对应的地点编号。若校验失败，请检查下载是否完整、来源版本与压缩包是否改变，核实差异后再更新校验值。临时目录路径会在运行开始时打印。

The Poseidon and radiocarbon scripts download files at pinned commits and check SHA-256 digests. The Pleiades script verifies the archive, boundaries, abstract hashes and translated place IDs. If a check fails, examine download completeness, revisions and archive packaging before changing expected digests. The first printed path identifies the temporary directory.

### 人工维护的内容 · Editorial inputs

以下内容需要单独审校。重新导入不会生成新译文或摘要。更新版本时，请核对各文件中的标识符、引文和对应文字，再运行 [欧洲发现界面测试](../tests/europe.spec.ts)。

Review these files separately when changing sources. Reimporting does not generate translations or summaries. Check identifiers, references and wording before running the [European discoveries tests](../tests/europe.spec.ts).

| 文件 · File in `src/data/` | 用途 · Purpose |
| --- | --- |
| `featured.json` | 24 条考古材料故事 · 24 bilingual material profiles |
| `highlights.json` | 124 条摘要简介与 Zotero 键 · 124 bilingual summaries and source keys |
| `places.zh.json` | 603 条地名录简介的中文译写 · 603 Chinese summaries of gazetteer descriptions |
| `europe/titles.zh.json` | 94 篇论文的参考译名 · Suggested Chinese titles for 94 papers |
| `edh-terms.json`, `institutions.zh.json` | 铭文术语与机构名称 · Inscription terms and institution names |

[术语表](../src/terms.ts) 和 [记录生成逻辑](../src/research.ts) 为其他条目提供基于字段的双语说明。[摘要校验清单](../scripts/abstract-sha256.json) 保存原始摘要的 SHA-256，便于检查上游文本是否更新。

The [glossary](../src/terms.ts) and [record builder](../src/research.ts) provide field-based descriptions for other records. The [abstract checksum list](../scripts/abstract-sha256.json) tracks changes to the underlying source texts.
