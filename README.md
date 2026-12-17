# 世界历史地图 · World History Atlas

在六大洲探索 27 处世界遗产，在「欧洲发现」浏览来自 40 个国家和地区的 5,852 条考古与历史记录。页面和条目说明提供中文、英文两个版本。地图与字体均打包在本地，无需地图服务密钥。

Choose **EN** to explore 27 World Heritage sites across six continents and 5,852 European research records in 40 countries and territories. The atlas includes local maps, illustrations and fonts. No map service key is required.

![世界历史地图与年代滑块 · World map and timeline](docs/atlas.jpg)

## 欧洲发现 · European discoveries

选择「欧洲发现」，可以按国家、资料库、期刊关联机构检索，也可以输入地名、作者、文献题名、铭文编号或 DOI。试试 `HD000004`、`西班牙皇家历史学院` 或 `10.1038/s41467-019-13549-9`。打开条目可查看经纬度、年代、原文题名和来源。选择「在地图查看」后，点击数字标记即可放大密集区域。到达最大缩放级别时，可从相邻记录中继续检索。导出 CSV 会包含所有匹配项及中英文说明。

Open **Europe** to filter by country, archive or journal institution. Search for a place, author, title, inscription ID or DOI. Select **View on map** to map a filtered set. Click numbered clusters to zoom, then search within nearby records at maximum zoom. **Export CSV** includes all matching records with bilingual notes and references.

![欧洲考古记录 · European research collections](docs/europe.jpg)

| 资料库 / Archive | 记录 / Records | 内容 / Material |
| --- | ---: | --- |
| EDH | 3,078 | 铭文、载体、转写与书目 / Inscriptions, objects, transcriptions and bibliography |
| AADR | 1,335 | 有断代的考古材料与论文 / Dated finds and associated studies |
| Pleiades | 909 | 古遗址及相关期刊文献 / Ancient places and related journal articles |
| NeoNet | 278 | 经校正的测年样本 / Dated samples with calibrated intervals |
| AIDA | 252 | 意大利遗址植物材料 / Plant remains from Italian sites |

「发现故事」收录 148 篇短文，其中 124 篇依据论文摘要或摘录编写。其他条目按名录描述、铭文与测年等资料整理。地名、转写和书目保留原文，以便查证。一个地点可能对应多项发现，同一篇研究也可能涉及多个地点。资料未逐篇核读全文。

**Stories** includes 148 short accounts, 124 of which draw on bibliographic abstracts or extracts. The index also uses gazetteer descriptions and structured catalogue fields. Places and citations can recur. Full texts have not been systematically reviewed. See the [双语资料来源与复现指南 / bilingual source and reproduction guide](docs/europe.md).

## 开发与打包 · Development

使用 Node.js 22.12 以上版本及 npm。项目在 Node.js 24 和 Chromium 上测试。Use Node.js 22.12 or later and npm.

```sh
npm ci
npm run dev
```

| 命令 / Command | 用途 / Purpose |
| --- | --- |
| `npm run build` | TypeScript 检查并生成可部署到静态服务器的 `dist/` / Type-check and create the static site |
| `npm run preview` | 在本地预览构建结果 / Preview the production build |
| `npm run build:offline` | 生成可单独打开的 `offline/index.html` / Build one self-contained HTML file |
| `npm test` | 启动独立服务并运行 Playwright 测试 / Run browser tests with a separate local server |

测试优先使用系统的 `/usr/bin/chromium`。其他环境可先运行 `npx playwright install chromium`。外部档案链接需要联网。If system Chromium is unavailable, install it with the Playwright command above. External links require a network connection.

## 操作与读图 · Controls

- 拖动平移，滚轮、双击或双指缩放。按 `/` 搜索，上下键选择，回车定位。拖动时间轴两端筛选年代。
- Drag to pan. Scroll, double-click or pinch to zoom. Press `/` to search, then use the arrow keys and Enter. Drag either end of the timeline to filter by period.
- 时间轴分段显示，任一代表时期与选定区间相交的记录都会显示。测年样本的年代只适用于所列材料。收藏和语言偏好保存在当前浏览器中。
- Timeline intervals vary in length. Records appear when their date ranges overlap the selection. Sample dates apply to the reported material. Bookmarks and language preferences stay in your browser.

## 世界遗产与制图 · Sources and credits

世界遗产编号和经纬度来自 UNESCO 的[世界遗产名录](https://whc.unesco.org/en/list/)，取自 [eprendergast/unesco-api 的固定 XML 快照](https://github.com/eprendergast/unesco-api/blob/4eeb48e81cedb57584ef0d0d5260bb31ac8923a3/app/data/unesco.xml)。运行 `python3 scripts/check_sources.py` 可校验快照、编号、经纬度和来源链接。坐标指向遗产代表点，年代为代表性时期，矢量插图仅作示意。现代边界供地理参照。

World Heritage coordinates represent points in the UNESCO snapshot. A large site may span a wider area. The verification script checks the IDs, coordinates and links. The timeline gives representative periods. The vector illustrations are schematic. Boundaries provide modern geographic context.

底图使用 [Natural Earth](https://github.com/nvkelso/natural-earth-vector) 1:1000 万地理数据与 [WebGL Earth 高程栅格](https://github.com/turban/webgl-earth/blob/master/images/elev_bump_4k.jpg) 制作。标题采用 [Noto Serif SC](https://github.com/google/fonts/tree/main/ofl/notoserifsc) 700 字重子集，随附 [SIL Open Font License](src/assets/OFL.txt)。应用代码采用 [MIT 许可](LICENSE)，第三方数据及字体各自保留原有许可。

The relief map uses Natural Earth and WebGL Earth data. Headings use a subset of Noto Serif SC Bold. The MIT licence covers application code. Data and fonts retain their source terms.
