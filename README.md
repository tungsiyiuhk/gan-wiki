# 贛語語料庫 · 贛語維基百科體檢報告與入門指南
**Gan Language Corpus — Gan Wikipedia dump, report & beginner's guide**

[![Gan](https://img.shields.io/badge/language-贛語-1d4e89)](#)
[![License: CC BY-NC-SA 4.0](https://img.shields.io/badge/License-CC%20BY--NC--SA%204.0-lightgrey)](https://creativecommons.org/licenses/by-nc-sa/4.0/)
[![Original work: DeepSeek](https://img.shields.io/badge/original%20work-DeepSeek-4d6bfe)](#授權與資料來源)

以**贛語維基百科（gan.wikipedia.org）** 2026-12-01 官方 dump 為本，整理 ns0 語料、修訂統計、一份青花瓷風格體檢報告同一個互動入門指南。同湘語項目（Incubator 測試版）唔同，今次係一個**正式運作近 20 年嘅維基百科語言版本**：9,838 個主命名空間頁面、6,928 個非重定向頁（2026-12-19 API：6,822 條正式條目）、近 300 萬字元 wikitext、166,894 次 ns0 修訂。

> An open corpus snapshot of the official Gan Wikipedia edition (official Wikimedia dumps dated 2026-12-01), with an encyclopedic corpus report, a Cantonese-oriented interactive beginner's guide, original scripts and reproducible data.

## 文件
- **[閱讀體檢報告（docs/report.html）](docs/report.html)** — 《贛語維基百科體檢報告》
- **[閱讀入門指南（docs/guide.html）](docs/guide.html)** — 《贛語入門指南》（寫畀講粵語嘅你）
- GitHub Pages：Settings → Pages → Branch `main` / `/docs`，入口係 `docs/index.html`。

## 核心數字（dump 2026-12-01；API 查詢 2026-12-19）
| 項目 | 數量 |
|---|---:|
| 主命名空間（ns0）頁面 | 9,838 |
| 重定向／非重定向 | 2,910／6,928 |
| 官方 articles（API） | 6,822 |
| Wikitext 總字元 | 2,997,257（4,734,941 bytes） |
| 最長頁面 | 我是歌手（141,109 字元，佔 4.8%） |
| 中位數頁面長度 | 134 字元；88.0% 少於 500 字元 |
| `{{stub}}` 小作品頁 | 2,269（32.7% 非重定向頁） |
| 「YYYY年」年份條目 | 1,971（28.4% 非重定向頁） |
| 有 `<ref>` 參考來源嘅頁 | 240（3.5% 非重定向頁） |
| ns0 修訂／全站修訂 | 166,894／396,764 |
| ns0 編輯者 | 2,884（含機械人同 IP） |
| 機械人修訂比例 | 82.9% |
| 首次／最後修訂 | 2006-10-13／2026-11-29 |
| 活躍用戶／管理員（API） | 52／1 |

### 語言與正字法重點
- **98.7%** 非重定向頁出現至少一個贛語特徵字（嗰、係、佢、拕、箇、嘚、伓、嘞、冇…）；「完全冇特徵字」只有 91 頁。
- 高頻詞：嗰 29,538、係 10,665、到 8,367、箇 5,032、佢 4,554、拕 1,588、嘚 687、同到 470、冇 470、嘞 174。
- **正字法未統一**：同一個「的」出現 嗰／箇／的／個／該／嘅（150 次，疑受粵語影響）；「是」有 係／是；「不」有 不／伓（186）／唔（15）；完成體有 哩／了／嘞。
- **繁體為主**：可判別簡繁字中，繁體 69,385 次（95.7%）、簡體 3,148 次（4.3%）；夾雜少量粵語（「嘅」「我哋」）同書面中文。
- 有〈贛語白話字（Pha̍k-oa-chhi）〉〈贛語拼音〉等羅馬字方案條目，但未成為統一標準。

### 入門指南亮點
- **粵語對照**：15 組「粵語 → 贛語」對照（同粵語一樣嘅 係／佢／冇／幾多／後生，同粵語人易誤會嘅「嗰＝的」陷阱）。
- **南昌話七聲調**：陰平 42、陽平 24、上聲 213、陰去 45、陽去 21、陰入 5、陽入 2；七張可撳嘅合成音高卡（Web Audio），附入聲塞音尾同各片差異說明。
- **29 張互動詞卡**：功能詞／代詞／疑問詞／時間方位／動詞會話，全部有語料出現次數、原文例句、逐句翻譯同出處連結。
- **文法速成**：六個語料句型逐詞拆解、人稱／指示／疑問代詞表、詞綴、量詞「隻」同體貌（完成體「動詞＋哩／嘞」、進行體「動詞＋嘚」等）。
- **8 張會話卡＋10 題即時回饋小測驗＋30 日自學路線**。

## 目錄結構
```
gan-wiki/
├── README.md · LICENSE · NOTICE.md · .gitignore
├── docs/
│   ├── index.html     # GitHub Pages 入口
│   ├── report.html    # 《贛語維基百科體檢報告》（單一 HTML，可離線開）
│   └── guide.html     # 《贛語入門指南》（互動）
├── scripts/
│   ├── parse_dumps.js # 解析官方 dump → data/pages.json、corpus.jsonl、history_stats.json
│   ├── lib.js         # 共用：stripWiki、例句搜尋、URL 等
│   ├── build_report.js# 產生 docs/report.html 同 docs/index.html
│   └── build_guide.js # 由語料數據產生 docs/guide.html
├── data/
│   ├── pages.json           # 9,838 個 ns0 頁面最新 wikitext（約 7.7 MB）
│   ├── corpus.jsonl         # 每行一頁：wikitext＋去標記純文字（約 8.3 MB）
│   └── history_stats.json   # 修訂彙總、年度趨勢、Top 200 編輯者、頁面 metadata（1.67 MB）
└── dumps/                   # 原始官方 dump（壓縮檔已入 git；解壓 XML 見 .gitignore）
    ├── ganwiki-20261201-pages-articles.xml.bz2   # 4,947,227 B（已入 git）
    ├── ganwiki-20261201-pages-articles.xml       # 解壓後 46,646,231 B（未入 git，可由 .bz2 還原）
    ├── ganwiki-20261201-stub-meta-history.xml.gz # 32,425,517 B（已入 git；所有修訂 metadata）
    └── md5sums.txt                               # 官方完整 checksum 清單（已入 git）
```

### 原始語料保留情況
- **已入 repo**：ns0 全部 9,838 頁完整 wikitext（`data/pages.json`）、wikitext＋純文字（`data/corpus.jsonl`）、每頁修訂統計同 Top 200 編輯者（`data/history_stats.json`）；官方 dump 壓縮檔 `dumps/ganwiki-20261201-pages-articles.xml.bz2`（4.9 MB）、`dumps/ganwiki-20261201-stub-meta-history.xml.gz`（32 MB）同 `dumps/md5sums.txt`。
- **唔入 repo（本機）**：解壓後嘅 `dumps/pages-articles.xml`（46 MB，可由 `.bz2` 用 `bunzip2` 還原）。完整逐條修訂 metadata（396,764 條全站修訂）可以從 `stub-meta-history.xml.gz` 重新解析。
- **冇下載**：官方 full history dump（`pages-meta-history.xml.bz2` 在抓取時 404）、舊版本全文、其他年份版本。今次報告嘅修訂分析只用到 metadata（時間／用戶／摘要／大小），冇舊版正文。

## 重新執行
要求：**Node.js 24+**（內建 `fetch`／`zlib`，零 npm 依賴）；需要 `bunzip2`（Android 內置，Linux／macOS 一般都有；Windows 可用 7-Zip 解壓）。腳本預期由 repo 根目錄執行，或直接 `node scripts/xxx.js`。

```bash
# 1) 解壓最新版頁面 dump（dumps/ 已含壓縮檔；stub-meta-history 由 Node 直接 gunzip 串流解析）
bunzip2 -c dumps/ganwiki-20261201-pages-articles.xml.bz2 > dumps/pages-articles.xml

# 2) 解析 → data/pages.json、data/corpus.jsonl、data/history_stats.json
node scripts/parse_dumps.js

# 3) 產生報告同指南
node scripts/build_report.js   # → docs/report.html、docs/index.html
node scripts/build_guide.js    # → docs/guide.html
```

如要重新下載官方 dump（`dumps/` 已有今次快照壓縮檔，一般唔使再下載）：
```bash
curl -L -o dumps/ganwiki-20261201-pages-articles.xml.bz2 \
  https://dumps.wikimedia.org/ganwiki/20261201/ganwiki-20261201-pages-articles.xml.bz2
curl -L -o dumps/ganwiki-20261201-stub-meta-history.xml.gz \
  https://dumps.wikimedia.org/ganwiki/20261201/ganwiki-20261201-stub-meta-history.xml.gz
```

> 小整理：`parse_dumps.js` 頭部路徑寫死讀 `dumps/pages-articles.xml` 同 `dumps/ganwiki-20261201-stub-meta-history.xml.gz`，係今次快照專用；如果你重新下載嘅 dump 日期唔同，記得改返檔名。報告同指南嘅衍生統計（例如主題分類、詞頻）係由 `build_report.js`／`build_guide.js` 即時由 `data/` 計算。

## 報告主要發現
1. **係正式維基百科，唔係孵化場**：有自己網域、2006 年開始有修訂、官方 6,822 條目、403,718 次全站編輯（API 2026-12-19）；但 dump 嘅非重定向頁（6,928）同 API articles（6,822）有 106 頁差異，可能同日期／刪除／重定向判定有關，兩邊都列明。
2. **小作品同機械人主導**：88% 非重定向頁 <500 字元、中位數 134 字元；32.7% 掛 `{{stub}}`；28.4% 係「YYYY年」年份條目；82.9% ns0 修訂來自機械人；前 15 名編輯者大部分係 bot。
3. **真人核心係 Symane**：14,229 次修訂、6,501 個頁面、新增約 6.29M bytes（2007–2018）；主要活躍期 2008–2013 年，2010 年 40,052 次修訂係高峰；2025 年只有 383 次。
4. **來源嚴重不足**：只有 240 頁（3.5%）有 `<ref>`；`reflist` 209 次、`cite web` 125 次。
5. **語言特徵鮮明但唔純**：98.7% 非重定向頁有贛語特徵字；同時正字法多變體，仲混入書面中文（「不」1,337 次）同少量粵語（「嘅」150 次、「唔」15 次、「我哋」1 次）。
6. **主題偏科**：年份／時間（2,208 頁）、其他（2,045）、江西／地理（1,107）、人物（794）、科學／數學（301）、外國／世界（240）、語言／文字（184）、文娛／體育（49）。

## 方法與限制
- **範圍**：只分析 ns0（主命名空間）頁面；模板、分類、說明等只用嚟提供背景數字（dump 全站內容命名空間 33,010 頁，其中 help 12,279、分類 7,922、模板 995、Wikipedia 1,800、模組 84…）。Dump 唔包括用戶頁等命名空間，所以全站頁數會少於 API 嘅 34,504。
- **語言判定**：用贛語特徵字（嗰、係、佢、拕、嘚、伓、嘞、咁、箇、冇、話、舞）以及正字法變體統計，係啟發式，唔係專業方言辨識；所有頁面本來就係贛語維基，只係量度「用咗幾多贛語特徵」。
- **主題分類**：按標題關鍵詞＋分類標籤粗略分類（一頁只歸一類），有跨類同誤判可能；「其他」有 2,045 頁，係單一最大類之一。
- **修訂統計**：來自 `stub-meta-history.xml.gz` 嘅 metadata；`botEdits` 以用戶名含 `bot` 判定，所以會漏咗唔含 bot 字樣但操作機械嘅帳戶，或者包埋名有 bot 嘅真人用戶（應該極少）。「全站修訂」396,764 同 API 403,718 有差距，可能係 dump 日期（12-01）同 API 日期（12-19）以及 dump 只計內容頁面修訂所致。
- **例句與翻譯**：詞卡例句、會話卡、報告引文全部由 dump 原文抽取並去掉 wikitext 標記；部分為咗閱讀流暢有截短或整理標點，翻譯係編者按上下文所作，可能有偏差。
- **指南限制**：以南昌話為代表；贛語九片差異大，聲調由 3 個到 10 個不等；合成音高只係示意，唔係真人發音；羅馬字方案未統一。

## 授權與來源
- **原創代碼、報告文字、入門指南、衍生統計**：CC BY-NC-SA 4.0（見 `LICENSE`；由 DeepSeek 生成）。
- **語料文本**：贛語維基百科 `https://gan.wikipedia.org/`（2026-12-01 dump；Wikipedia 編輯者貢獻，**CC BY-SA 4.0**）；轉載 `pages.json`／`corpus.jsonl` 時必須保留署名同相同方式共享。
- **背景資料**：中文維基百科〈赣语〉〈南昌话〉（CC BY-SA 4.0）；贛語維基百科〈贛語〉〈南昌話〉〈贛語嗰語法〉〈贛語特徵詞〉〈贛語白話字〉〈贛語拼音〉。
- 詳細來源見 `NOTICE.md`。
- **第三方資料聲明**：本 repo 只包含公開維基語料同原創分析；唔包含其他版權作品。如要用於商業目的，請自行確認 Wikipedia 語料嘅 CC BY-SA 4.0 條款同本 repo 原創部分 CC BY-NC-SA 4.0 條款嘅相容性。
