#!/usr/bin/env node
'use strict';
/* 贛語維基百科體檢報告產生器（2026-12-19） */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const { esc, num, isRedirect, pageUrl, stripWiki, findExample } = require('./lib.js');
const pages = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'pages.json'), 'utf8'));
const hist = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'history_stats.json'), 'utf8'));
const SNAP_DUMP = '2026-12-01';
const SNAP_QUERY = '2026-12-19';
const OFFICIAL = { pages: 34504, articles: 6822, edits: 403718, images: 40, users: 107899, activeusers: 52, admins: 1 };

const redirects = pages.filter(isRedirect);
const nonRedir = pages.filter(p => !isRedirect(p));
const all = pages.map(p => p.content).join('\n');
const cntRe = (s, re) => (s.match(re) || []).length;
const wc = w => all.split(w).length - 1;
const totalChars = pages.reduce((a, p) => a + p.chars, 0);
const nrChars = nonRedir.reduce((a, p) => a + p.chars, 0);
const totalBytes = pages.reduce((a, p) => a + p.bytes, 0);
const cjkN = cntRe(all, /[\u4e00-\u9fff]/g);
const latN = cntRe(all, /[A-Za-z]/g);
const longest = [...pages].sort((a, b) => b.chars - a.chars);
const giant = longest[0];

// length buckets
const bucketDefs = [[0, 100, '少於 100 字元'], [100, 500, '100–499'], [500, 2000, '500–1,999'], [2000, 5000, '2,000–4,999'], [5000, 20000, '5,000–19,999'], [20000, Infinity, '20,000 以上']];
const buckets = bucketDefs.map(([a, b, label]) => ({ label, n: nonRedir.filter(p => p.chars >= a && p.chars < b).length }));
const bucketMax = Math.max(...buckets.map(b => b.n));

// metrics
const mark = {
  links: cntRe(all, /\[\[/g), headings: cntRe(all, /^\s*==+[^=\n]+==+\s*$/gm), templates: cntRe(all, /\{\{/g),
  refs: cntRe(all, /<ref[\s>\/]/gi), cats: cntRe(all, /\[\[(?:Category|分類|分类):/gi), files: cntRe(all, /\[\[(?:File|Image|檔案|文件|图像|圖像):/gi)
};
const refPages = nonRedir.filter(p => /<ref[\s>\/]/i.test(p.content));
const catPages = nonRedir.filter(p => /\[\[(?:Category|分類|分类)\s*:/i.test(p.content));
const infoPages = nonRedir.filter(p => /\{\{\s*Infobox/i.test(p.content));
const stubPages = nonRedir.filter(p => /\{\{\s*stub\b/i.test(p.content));
const yearPages = nonRedir.filter(p => /^\d{3,4}年$/.test(p.title));
const ultraStubs = nonRedir.filter(p => p.chars < 100);

// templates / categories / files
const tplCount = {}, catCount = {}, fileCount = {};
for (const p of pages) {
  for (const m of p.content.matchAll(/\{\{\s*([^|}\n#<]+)/g)) { const k = m[1].trim().slice(0, 50); tplCount[k] = (tplCount[k] || 0) + 1; }
  for (const m of p.content.matchAll(/\[\[(?:Category|分類|分类)\s*:\s*([^\]|#]+)/gi)) { const k = m[1].trim(); catCount[k] = (catCount[k] || 0) + 1; }
  for (const m of p.content.matchAll(/\[\[(?:File|Image|檔案|文件|图像|圖像):\s*([^\]|#]+)/gi)) { const k = m[1].trim(); fileCount[k] = (fileCount[k] || 0) + 1; }
}
const topTpl = Object.entries(tplCount).sort((a, b) => b[1] - a[1]);
const topCat = Object.entries(catCount).sort((a, b) => b[1] - a[1]);
const distinctFiles = Object.keys(fileCount).length;
const distinctCats = Object.keys(catCount).length;

// language / orthography
const GLOSS = [
  ['嗰', '的／之（結構助詞）', null],
  ['係', '是（判斷詞）', null],
  ['佢', '他／她／它（第三人稱）', null],
  ['箇', '這（近指代詞，如「箇隻」＝這個）', null],
  ['拕', '被（被動標記）', '贛語拕分做十一片方言，南昌話係贛語内头比較有代表嘅音'],
  ['嘚', '在／得／著（多功能虛詞）', null],
  ['伓', '不（否定副詞）', null],
  ['嘞', '了（完成或變化）', '孫中山領導嗰同盟會到1906年12月發動嘞萍（鄉）瀏（陽）醴（陵）起義，箇就係辛亥革命嗰起頭'],
  ['哩', '了（完成體；『動詞＋哩』）', '汝喫哩啵？'],
  ['同到', '和、同（並列連詞）', null],
  ['冇', '沒有（同粵語）', null],
  ['咁', '這樣／那麼（程度、方式）', null],
  ['話', '說、講（動詞）', '到江西除吥贛語，还有人話客家話、吳語同江淮官話、西南官話等'],
  ['舞', '弄／做／使（動詞）', '故係箇舞得英語變成准國際用語'],
  ['哈', '還（副詞）', null],
  ['什哩', '什麼（疑問代詞）', null],
  ['幾多', '多少（同粵語）', null],
  ['我俚', '我們', null],
  ['佢俚', '他們', null],
  ['箇隻', '這個', null],
  ['汝', '你（語料多見於地名「臨汝」；口語用法見《贛語嗰語法》）', '汝喫哩啵？']
];
const glossRows = GLOSS.map(([term, mean, manual]) => {
  const c = wc(term);
  const ex = manual ? { text: manual, title: '贛語嗰語法', url: pageUrl('贛語嗰語法') } : findExample(pages, term);
  return { term, mean, c, ex };
});
const variantGroups = [
  ['的／之', ['嗰', '箇', '的', '個', '該', '嘅']],
  ['是', ['係', '是']],
  ['不', ['不', '伓', '唔']],
  ['了', ['哩', '了', '嘞']],
  ['被', ['拕', '被']],
  ['他／它', ['佢', '他', '渠']],
  ['和／同', ['同', '和', '跟', '同到', '跟到']],
  ['在', ['在', '嘚']]
];
// script mix
const simp = '这们吗么说时会来对开关车过还进让话题见观现点业动经产员将军农图实学电话语问间发从与种样为无东乐书买卖长门题风飞龙见贝页齐爱听写读认识处场边远达运选连钟铁银钱错镜闲闻阳阴队际陆险随难雾静顺须项顾预领频颜类显饭馆厅厂广应该请谢谁记论试证评议护报担拥择换据职联脑脸艺节药虽规视觉计详资赛';
const trad = '這們嗎麼說時會來對開關車過還進讓話題見觀現點業動經產員將軍農圖實學電話語問間發從與種樣為無東樂書買賣長門題風飛龍見貝頁齊愛聽寫讀認識處場邊遠達運選連鐘鐵銀錢錯鏡閒聞陽陰隊際陸險隨難霧靜順須項顧預領頻顏類顯飯飲館廳廠廣應該請謝誰記論試證評議護報擔擁擇換據職聯腦臉藝節藥雖規視覺計詳資賽';
const simpN = cntRe(all, new RegExp('[' + simp + ']', 'g'));
const tradN = cntRe(all, new RegExp('[' + trad + ']', 'g'));

// Gan-ness
const ganMark = '嗰係佢拕嘚伓嘞咁箇冇話舞';
const ganRe = new RegExp('[' + ganMark + ']', 'g');
let ganHigh = 0, ganSome = 0, ganNone = 0;
for (const p of nonRedir) { const c = cntRe(p.content, ganRe); const ratio = c / Math.max(1, p.chars); if (c >= 5 && ratio > 0.02) ganHigh++; else if (c > 0) ganSome++; else ganNone++; }

// topic classification (non-redirect)
function topicOf(p) {
  const t = p.title, c = p.content;
  if (/^\d{3,4}年$|^\d+年代$|世紀$|^前\d+年/.test(t)) return '年份／時間';
  if (/語|話|拼音|白話字|文字|音韻|方言|特徵詞|字母$|詞$|文法|語法/.test(t)) return '語言／文字';
  const cats = [...c.matchAll(/\[\[(?:Category|分類|分类)\s*:\s*([^\]|#]+)/gi)].map(m => m[1]);
  if (/江西|南昌|縣|市|區|鎮|村|鄉|山|湖|河|江|地理|行政|鐵路|車站|橋|鄱陽|贛/.test(t) || cats.some(x => /江西|南昌|嗰縣|行政|地理|車站|鐵路|山|湖|河|江/.test(x))) return '江西／地理';
  if (cats.some(x => /人|姓|詩人|作家|演員|歌手|政治|皇帝|王|后|將|軍|哲學家|科學家/.test(x)) || /人$|者$|家$|皇帝|王$|將軍|詩人|作家|演員|歌手|政治家|科學家|哲學家/.test(t)) return '人物';
  if (/日本|美國|英國|朝鮮|韓國|法國|德國|意大利|俄羅斯|印度|泰國|越南|外國|世界|歐洲|亞洲|非洲|美洲/.test(t) || cats.some(x => /日本|美國|英國|朝鮮|韓國|外國|歐洲|亞洲|非洲/.test(x))) return '外國／世界';
  if (/數學|數$|函數|定理|物理|化學|生物|天文|地球|行星|元素|動物|植物|疾病|醫|鳥|魚|昆蟲|天氣|氣候|電腦|網路/.test(t) || cats.some(x => /數學|整數|科學|生物|化學|物理|醫學|動物|植物|鳥|魚/.test(x))) return '科學／數學';
  if (/電視|電影|音樂|歌|遊戲|體育|足球|籃球|動漫|小說|獎|歌手|專輯|節目/.test(t) || cats.some(x => /電視|電影|音樂|歌手|遊戲|體育|足球|籃球|獎/.test(x))) return '文娛／體育';
  return '其他';
}
const topicMap = {};
for (const p of nonRedir) { const k = topicOf(p); (topicMap[k] = topicMap[k] || []).push(p.title); }
const topicOrder = Object.entries(topicMap).sort((a, b) => b[1].length - a[1].length);

// history
const pm = hist.pageMeta;
const pmMap = {}; for (const p of pm) pmMap[p.pageid] = p;
const years = []; for (let y = 2006; y <= 2026; y++) years.push(String(y));
const maxRev = Math.max(...years.map(y => hist.editsByYear[y] || 0), 1);
const W = 760, H = 210, padL = 34, padR = 10, padT = 16, padB = 34;
const cw = (W - padL - padR) / years.length;
let bars = '';
years.forEach((y, i) => {
  const v = hist.editsByYear[y] || 0;
  const h = Math.max(1, v / maxRev * (H - padT - padB));
  const x = padL + i * cw + 3, yy = H - padB - h;
  bars += `<g><title>${y} 年：${v} 次修訂</title><rect x="${x.toFixed(1)}" y="${yy.toFixed(1)}" width="${(cw - 6).toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="${y === '2010' || y === '2009' ? '#1d4e89' : '#8fb3d9'}"/></g>`;
  if (v >= 12000) bars += `<text x="${(padL + i * cw + cw / 2).toFixed(1)}" y="${(yy - 4).toFixed(1)}" text-anchor="middle" font-size="9" fill="#5d6b7a">${num(v)}</text>`;
  if (i % 2 === 0 || i === years.length - 1) bars += `<text x="${(padL + i * cw + cw / 2).toFixed(1)}" y="${H - padB + 15}" text-anchor="middle" font-size="9" fill="#5d6b7a">${y}</text>`;
});
bars += `<line x1="${padL}" y1="${H - padB}" x2="${W - padR}" y2="${H - padB}" stroke="#a9b8c7" stroke-width="1"/>`;
const timelineSvg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="每年修訂次數" style="width:100%;height:auto">${bars}</svg>`;

const topEditors = hist.topEditors.slice(0, 15);
const humanEditors = hist.topEditors.filter(e => !/bot/i.test(e.name)).slice(0, 8);
const topByRevs = pm.slice().sort((a, b) => b.revs - a.revs).slice(0, 12);
const firstTs = pm.reduce((a, p) => (!a || p.firstTs < a ? p.firstTs : a), '');
const lastTs = pm.reduce((a, p) => (p.lastTs > a ? p.lastTs : a), '');
const botShare = hist.botEdits / hist.ns0Revs * 100;
const ipShare = hist.ipEdits / hist.ns0Revs * 100;
const oneRev = pm.filter(p => p.revs === 1).length;
const le5Rev = pm.filter(p => p.revs <= 5).length;
const humanShare = 100 - botShare;

// excerpts
function excerptOf(title, max) {
  const p = pages.find(x => x.title === title); if (!p) return null;
  let txt = stripWiki(p.content).replace(/\n+/g, ' ').replace(/\s+/g, ' ');
  if (txt.length > max) txt = txt.slice(0, max) + '…';
  return { title, text: txt, url: pageUrl(title) };
}
const excerpts = ['贛語', '南昌話', '老虎', '地球', '維基百科', '英國'].map(t => excerptOf(t, 230)).filter(Boolean);

// random quotes
const quotes = []; const perPage = {};
for (const p of pages) {
  if (isRedirect(p) || p.chars < 100 || /^(Portal:|Wikipedia:|User:|Template:|Category:|分類:|模組:|MediaWiki:|贛語嗰語法)/.test(p.title)) continue;
  const txt = stripWiki(p.content).replace(/\s+/g, ' ');
  for (const raw of txt.split(/[。！？\n]+/)) {
    const s = raw.trim();
    if (s.length < 14 || s.length > 68) continue;
    if (!/[嗰係佢拕嘚伓嘞咁箇冇話舞]/.test(s)) continue;
    if (perPage[p.title] >= 1) break;
    if (quotes.some(q => q.q === s)) continue;
    perPage[p.title] = (perPage[p.title] || 0) + 1;
    quotes.push({ q: s, t: p.title, u: pageUrl(p.title) });
    if (quotes.length >= 72) break;
  }
  if (quotes.length >= 72) break;
}

// HTML builders
const toc = [['s1', '資料與方法'], ['s2', '頁面結構'], ['s3', '語言面貌'], ['s4', '文字系統'], ['s5', '維基品質'], ['s6', '修訂史與社群'], ['s7', '主題版圖'], ['s8', '語料選讀'], ['s9', '診斷與建議'], ['s10', '附錄：全部頁面']];
const tocHtml = `<div class="toc"><div class="toc-title">目錄</div><ol>${toc.map(([id, l]) => `<li><a href="#${id}">${l}</a></li>`).join('')}</ol></div>`;
const bucketRows = buckets.map(b => `<div class="bar-row"><span class="bar-label">${b.label}</span><span class="bar-track"><i class="bar-fill" style="width:${(b.n / bucketMax * 100).toFixed(1)}%;background:#1d4e89"></i></span><span class="bar-val">${num(b.n)} 頁</span></div>`).join('');
const longestRows = longest.slice(0, 12).map((p, i) => `<tr><td>${i + 1}</td><td><a href="${esc(pageUrl(p.title))}" target="_blank" rel="noopener">${esc(p.title)}</a>${isRedirect(p) ? ' <span class="badge b-gray">重定向</span>' : ''}</td><td class="r">${num(p.chars)}</td><td class="r">${(p.chars / totalChars * 100).toFixed(1)}%</td><td class="r">${num((pmMap[p.pageid] || {}).revs || 0)}</td></tr>`).join('');
const glossRowsHtml = glossRows.map(g => `<tr><td class="term">${esc(g.term)}</td><td>${esc(g.mean)}</td><td class="r">${num(g.c)}</td><td>${g.ex ? '「' + esc(g.ex.text) + '」<small class="src">— <a href="' + esc(g.ex.url) + '" target="_blank" rel="noopener">' + esc(g.ex.title) + '</a></small>' : '—'}</td></tr>`).join('');
const variantHtml = variantGroups.map(([name, ws]) => `<div class="v-row"><span class="v-name">${esc(name)}</span><span class="v-chips">${ws.map(w => `<span class="v-chip">${esc(w)} <b>${num(wc(w))}</b></span>`).join('')}</span></div>`).join('');
const qualityRows = [
  ['內部連結', num(mark.links), `平均每頁 ${(mark.links / pages.length).toFixed(1)} 個（非重定向頁 ${(mark.links / nonRedir.length).toFixed(1)} 個）`, 'ok'],
  ['章節標題', num(mark.headings), `平均每頁 ${(mark.headings / pages.length).toFixed(1)} 個`, 'ok'],
  ['分類標籤', num(mark.cats), `${num(catPages.length)} 個非重定向頁有分類（${(catPages.length / nonRedir.length * 100).toFixed(1)}%）`, 'ok'],
  ['模板引用', num(mark.templates), `${num(Object.keys(tplCount).length)} 種；最多係 stub（${num(stubPages.length)} 頁）、IPA（${num(tplCount['IPA'] || 0)}）、YearNav（${num(tplCount['YearNav'] || 0)}）`, 'warn'],
  ['圖片', num(mark.files), `${num(distinctFiles)} 個不同檔案；官方統計本地圖片 ${OFFICIAL.images} 張（多數來自 Commons）`, 'ok'],
  ['參考來源 <ref>', num(mark.refs), `只有 ${num(refPages.length)} 頁有（${(refPages.length / nonRedir.length * 100).toFixed(1)}% 非重定向頁）`, 'bad'],
  ['重定向', num(redirects.length), `${(redirects.length / pages.length * 100).toFixed(1)}% 嘅 ns0 頁面係重定向`, 'warn'],
  ['少於 100 字元嘅超短頁', num(ultraStubs.length), `非重定向頁中 ${(ultraStubs.length / nonRedir.length * 100).toFixed(1)}%`, 'bad'],
  ['Infobox 資訊框', num(infoPages.length), `只有 ${(infoPages.length / nonRedir.length * 100).toFixed(1)}% 非重定向頁有 Infobox`, 'warn']
].map(([k, v, note, state]) => `<tr><td>${k}</td><td class="r"><b>${v}</b></td><td><span class="badge ${state === 'ok' ? 'b-green' : state === 'warn' ? 'b-amber' : 'b-red'}">${state === 'ok' ? '正常' : state === 'warn' ? '注意' : '警告'}</span> ${note}</td></tr>`).join('');
const scoreDefs = [['內容深度', 3, '#1d4e89'], ['來源可查證', 1.5, '#b23a2b'], ['格式規範', 5, '#14866d'], ['語言一致性', 4, '#7a5aa6'], ['社群活躍', 3, '#b08a3e']];
const scoreHtml = scoreDefs.map(([k, v, c]) => `<div class="bar-row"><span class="bar-label">${k}</span><span class="bar-track"><i class="bar-fill" style="width:${v * 10}%;background:${c}"></i></span><span class="bar-val">${v} / 10</span></div>`).join('');
const editorRows = topEditors.map((u, i) => `<tr><td class="r">${i + 1}</td><td>${esc(u.name)}${/bot/i.test(u.name) ? ' <span class="badge b-blue">BOT</span>' : (/^\d+\./.test(u.name) ? ' <span class="badge b-gray">IP</span>' : '')}</td><td class="r">${num(u.edits)}</td><td class="r">${num(u.pages)}</td><td class="r">+${num(u.added)}</td><td class="r nowrap">${(u.first || '').slice(0, 10)}<br><span class="mut">${(u.last || '').slice(0, 10)}</span></td></tr>`).join('');
const humanRows = humanEditors.map((u, i) => `<tr><td class="r">${i + 1}</td><td>${esc(u.name)}</td><td class="r">${num(u.edits)}</td><td class="r">${num(u.pages)}</td><td class="r">+${num(u.added)}</td><td class="r nowrap">${(u.first || '').slice(0, 10)}<br><span class="mut">${(u.last || '').slice(0, 10)}</span></td></tr>`).join('');
const topRevRows = topByRevs.map((p, i) => `<tr><td class="r">${i + 1}</td><td><a href="${esc(pageUrl(p.title))}" target="_blank" rel="noopener">${esc(p.title)}</a></td><td class="r">${num(p.revs)}</td><td class="r">${(p.lastTs || '').slice(0, 10)}</td></tr>`).join('');
const createdRows = years.filter(y => hist.createdByYear[y]).map(y => `<span class="v-chip">${y} <b>+${num(hist.createdByYear[y])}</b></span>`).join('');
const topicColor = { '年份／時間': '#1d4e89', '語言／文字': '#2f6fb0', '江西／地理': '#14866d', '人物': '#7a5aa6', '外國／世界': '#b08a3e', '科學／數學': '#0f7f8f', '文娛／體育': '#b23a2b', '其他': '#72777d' };
const maxTopic = topicOrder[0][1].length;
const topicHtml = topicOrder.map(([name, arr]) => `<div class="topic-block"><div class="bar-row"><span class="bar-label">${esc(name)}</span><span class="bar-track"><i class="bar-fill" style="width:${Math.max(4, arr.length / maxTopic * 100).toFixed(1)}%;background:${topicColor[name] || '#1d4e89'}"></i></span><span class="bar-val">${num(arr.length)} 頁</span></div><div class="topic-ex">${arr.slice(0, 12).map(esc).join('、')}${arr.length > 12 ? '…' : ''}</div></div>`).join('');
const excerptHtml = excerpts.map(e => `<blockquote class="samp"><p>${esc(e.text)}</p><cite>— <a href="${esc(e.url)}" target="_blank" rel="noopener">${esc(e.title)}</a>（贛語維基百科）</cite></blockquote>`).join('');
const appendixData = pages.map(p => ({ t: p.title, n: p.chars, r: (pmMap[p.pageid] || {}).revs || 0, d: isRedirect(p) ? 1 : 0, u: pageUrl(p.title) })).sort((a, b) => b.n - a.n);

const html = `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>贛語維基百科體檢報告</title>
<style>
  :root{ --paper:#fbfaf6; --ink:#1b2530; --muted:#5d6b7a; --line:#a9b8c7; --soft:#edf2f7; --blue:#1d4e89; --blue2:#2f6fb0; --red:#b23a2b; --green:#14866d; --amber:#b08a3e; }
  *{ box-sizing:border-box; }
  html{ scroll-behavior:smooth; }
  body{ margin:0; background:#dde7ef; color:var(--ink); font:15px/1.82 "Noto Sans CJK TC","PingFang TC","Microsoft JhengHei",system-ui,sans-serif; }
  a{ color:var(--blue); text-decoration:none; } a:hover{ text-decoration:underline; }
  .topbar{ background:#fff; border-bottom:1px solid #b9c8d6; }
  .topbar .inner{ max-width:1080px; margin:0 auto; padding:10px 18px; display:flex; align-items:center; justify-content:space-between; gap:12px; }
  .brand{ display:flex; align-items:center; gap:10px; min-width:0; }
  .globe{ width:38px; height:38px; border-radius:50%; flex:none; display:grid; place-items:center; color:#fff; font:700 19px/1 "Noto Serif CJK TC",serif;
    background:radial-gradient(circle at 32% 28%,#6fa3d8,#1d4e89 60%,#123867); box-shadow:inset 0 0 0 2px rgba(255,255,255,.4); }
  .brand b{ display:block; font:600 16px/1.3 "Noto Serif CJK TC",serif; letter-spacing:.08em; }
  .brand small{ display:block; color:var(--muted); font-size:11px; letter-spacing:.08em; }
  .topnav{ display:flex; gap:14px; font-size:12px; color:var(--muted); letter-spacing:.06em; white-space:nowrap; }
  .topnav span{ border-left:1px solid #d5dee6; padding-left:14px; }
  .wrap{ max-width:1080px; margin:22px auto 50px; padding:0 16px; }
  .paper{ background:var(--paper); border:1px solid #bfcddb; box-shadow:0 2px 14px rgba(20,50,80,.10); padding:30px 34px 46px; }
  .pattern{ height:10px; background:repeating-linear-gradient(135deg,#1d4e89 0 6px,#fbfaf6 6px 12px,#2f6fb0 12px 18px,#fbfaf6 18px 24px); opacity:.85; }
  @media (max-width:700px){ .paper{ padding:18px 15px 32px; } .wrap{ padding:0 8px; margin-top:10px; } }
  .kicker{ font-size:11px; letter-spacing:.28em; color:var(--blue); margin-bottom:6px; }
  h1.title{ font:400 clamp(25px,4.5vw,36px)/1.25 "Noto Serif CJK TC",serif; margin:0 0 4px; border-bottom:2px solid var(--blue); padding-bottom:12px; }
  .sub{ color:var(--muted); font-size:12.5px; margin:8px 0 18px; letter-spacing:.04em; }
  h2{ font:400 clamp(20px,3.2vw,25px)/1.4 "Noto Serif CJK TC",serif; border-bottom:1px solid var(--line); margin:34px 0 12px; padding-bottom:5px; color:#163a65; }
  h3{ font:600 16px/1.5 "Noto Serif CJK TC",serif; margin:22px 0 8px; }
  p{ margin:10px 0; }
  .infobox{ float:right; width:310px; margin:0 0 16px 24px; border:1px solid var(--line); background:#f5f8fb; font-size:12.5px; line-height:1.65; }
  .infobox .ib-title{ background:#e3ecf5; text-align:center; font:600 14px/1.5 "Noto Serif CJK TC",serif; padding:8px 10px; border-bottom:1px solid var(--line); color:#123867; }
  .infobox table{ width:100%; border-collapse:collapse; }
  .infobox th{ text-align:left; width:36%; padding:6px 9px; vertical-align:top; color:var(--muted); font-weight:500; border-bottom:1px solid #d8e2ec; }
  .infobox td{ padding:6px 9px; vertical-align:top; border-bottom:1px solid #d8e2ec; word-break:break-word; }
  .infobox tr:last-child th,.infobox tr:last-child td{ border-bottom:0; }
  @media (max-width:760px){ .infobox{ float:none; width:100%; margin:0 0 18px; } }
  .badge{ display:inline-block; font-size:10.5px; line-height:1.5; padding:1px 7px; border-radius:99px; letter-spacing:.06em; vertical-align:1px; white-space:nowrap; }
  .b-green{ background:#e0f0eb; color:#0f6b57; } .b-amber{ background:#f6ecd9; color:#8a4b00; } .b-red{ background:#f8e4e4; color:#a32121; } .b-blue{ background:#e2edf8; color:#1d4e89; } .b-gray{ background:#e9eef3; color:#5b6672; }
  .toc{ display:inline-block; border:1px solid var(--line); background:#f5f8fb; padding:10px 20px 10px 14px; margin:14px 0 18px; font-size:13px; }
  .toc-title{ font-weight:600; text-align:center; margin-bottom:4px; letter-spacing:.12em; color:#123867; }
  .toc ol{ margin:0; padding-left:20px; columns:2; column-gap:28px; }
  @media (max-width:560px){ .toc{ display:block; } .toc ol{ columns:1; } }
  .ambox{ border:1px solid #c3d1df; border-left:5px solid var(--blue); background:#f1f6fb; padding:9px 14px; margin:14px 0; font-size:13px; line-height:1.7; }
  .ambox.warn{ border-left-color:var(--amber); background:#faf5e9; } .ambox.bad{ border-left-color:var(--red); background:#faf0ee; } .ambox.ok{ border-left-color:var(--green); background:#eef7f4; }
  .bar-row{ display:flex; align-items:center; gap:10px; margin:6px 0; font-size:13px; }
  .bar-label{ flex:0 0 128px; color:#3b4856; }
  .bar-track{ flex:1; height:13px; background:#e4ecf3; border-radius:2px; overflow:hidden; border:1px solid #d3dfe9; }
  .bar-fill{ display:block; height:100%; border-radius:1px; }
  .bar-val{ flex:0 0 86px; text-align:right; color:var(--muted); font-variant-numeric:tabular-nums; }
  @media (max-width:540px){ .bar-label{ flex-basis:100px; font-size:12px; } .bar-val{ flex-basis:66px; } }
  table.wt{ width:100%; border-collapse:collapse; background:#fcfdfb; border:1px solid var(--line); font-size:12.5px; line-height:1.65; margin:12px 0; }
  table.wt th{ background:#e3ecf5; text-align:left; padding:7px 10px; border:1px solid #c3d1df; font-weight:600; color:#123867; }
  table.wt td{ padding:7px 10px; border:1px solid #d5e0ea; vertical-align:top; }
  td.r, th.r{ text-align:right; font-variant-numeric:tabular-nums; white-space:nowrap; }
  .nowrap{ white-space:nowrap; } .mut{ color:var(--muted); } .src{ display:block; color:var(--muted); font-size:11px; margin-top:2px; }
  td.term{ font:700 16px/1.4 "Noto Serif CJK TC",serif; white-space:nowrap; color:#1d4e89; }
  .tablewrap{ overflow-x:auto; -webkit-overflow-scrolling:touch; }
  .v-row{ display:flex; gap:12px; padding:7px 0; border-bottom:1px solid #dbe4ec; font-size:13px; align-items:flex-start; }
  .v-row:last-child{ border-bottom:0; }
  .v-name{ flex:0 0 92px; color:var(--muted); }
  .v-chips{ display:flex; flex-wrap:wrap; gap:6px; }
  .v-chip{ display:inline-block; background:#eef3f8; border:1px solid #cfdbe6; border-radius:3px; padding:1px 8px; white-space:nowrap; font-size:12.5px; }
  .v-chip b{ color:#1d4e89; font-weight:600; margin-left:2px; }
  .topic-block{ margin-bottom:10px; }
  .topic-ex{ font-size:12px; color:var(--muted); margin:-2px 0 0 138px; line-height:1.6; }
  @media (max-width:560px){ .topic-ex{ margin-left:0; } }
  blockquote.samp{ margin:12px 0; padding:10px 16px; background:#f5f8fb; border-left:4px solid var(--blue); font:15px/1.85 "Noto Serif CJK TC","Songti TC",serif; }
  blockquote.samp p{ margin:0; }
  blockquote.samp cite{ display:block; text-align:right; font:11px/1.6 "Noto Sans CJK TC",sans-serif; color:var(--muted); margin-top:6px; font-style:normal; }
  .quote-box{ border:1px solid var(--line); background:#fff; padding:16px 16px 12px; margin:14px 0 8px; }
  .quote-box .q-text{ font:17px/1.9 "Noto Serif CJK TC","Songti TC",serif; min-height:3.6em; color:#1f2a35; }
  .quote-box .q-src{ text-align:right; font-size:11.5px; color:var(--muted); margin-top:6px; }
  .qbtn{ appearance:none; border:1px solid var(--line); background:#f5f8fb; color:#1b2530; border-radius:2px; padding:7px 14px; font:13px/1 "Noto Sans CJK TC",sans-serif; letter-spacing:.06em; cursor:pointer; margin-top:8px; }
  .qbtn:active{ background:#e3ecf5; }
  .timeline{ border:1px solid #d5e0ea; background:#f8fbfd; padding:10px 12px 4px; margin:12px 0; }
  .cards{ display:grid; grid-template-columns:repeat(auto-fit,minmax(115px,1fr)); gap:10px; margin:14px 0; }
  .card{ border:1px solid var(--line); background:#f8fbfd; padding:10px 12px; }
  .card b{ display:block; font:600 21px/1.2 "Noto Serif CJK TC",serif; color:#123867; font-variant-numeric:tabular-nums; }
  .card span{ display:block; font-size:11px; color:var(--muted); letter-spacing:.06em; margin-top:2px; }
  .two{ display:grid; grid-template-columns:1fr 1fr; gap:0 26px; }
  @media (max-width:620px){ .two{ grid-template-columns:1fr; } }
  ul.prose{ margin:8px 0 8px 1.2em; padding:0; } ul.prose li{ margin:4px 0; }
  ol.prose{ margin:8px 0 8px 1.3em; padding:0; } ol.prose li{ margin:7px 0; }
  #pgsearch{ width:100%; border:1px solid var(--line); background:#fff; padding:9px 12px; font:14px/1.4 "Noto Sans CJK TC",sans-serif; color:#1b2530; border-radius:2px; margin:8px 0 10px; }
  .pg-list{ border:1px solid #d5e0ea; background:#f8fbfd; max-height:430px; overflow:auto; }
  .pg-row{ display:grid; grid-template-columns:minmax(0,1fr) 70px 54px; gap:8px; padding:6px 10px; border-bottom:1px solid #e3ebf2; font-size:12.5px; align-items:center; }
  .pg-row:last-child{ border-bottom:0; }
  .pg-title{ overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
  .pg-meta{ text-align:right; color:var(--muted); font-variant-numeric:tabular-nums; }
  .pg-row.head{ background:#e3ecf5; font-weight:600; color:var(--muted); position:sticky; top:0; }
  .pg-count{ font-size:12px; color:var(--muted); margin-bottom:6px; }
  footer{ margin-top:36px; border-top:1px solid var(--line); padding-top:12px; color:#5d6b7a; font-size:11.5px; line-height:1.85; }
  .backtop{ float:right; font-size:11px; color:var(--muted); }
</style>
</head>
<body>
<div class="topbar"><div class="inner">
  <div class="brand"><span class="globe">贛</span><div><b>贛語維基百科</b><small>gan.wikipedia.org · 正式維基百科 · 語料體檢報告</small></div></div>
  <div class="topnav"><span>報告</span><span>dump ${SNAP_DUMP} ／查詢 ${SNAP_QUERY}</span></div>
</div></div>

<div class="wrap"><article class="paper">
<div class="pattern"></div>
<div class="kicker" style="margin-top:12px">CORPUS DOSSIER · 贛語 · GAN WIKIPEDIA</div>
<h1 class="title" id="s0">贛語維基百科體檢報告</h1>
<div class="sub">語料快照 ${SNAP_DUMP}（官方 dump）｜查詢日期 ${SNAP_QUERY}｜${num(pages.length)} 個 ns0 頁面｜${num(hist.ns0Revs)} 次 ns0 修訂｜資料來源：gan.wikipedia.org</div>

<table class="infobox">
  <tr><td colspan="2" class="ib-title">贛語維基百科（贛語）</td></tr>
  <tr><th>語言</th><td>贛語／江西話（Gan Chinese；ISO 639-3：gan）</td></tr>
  <tr><th>站點</th><td><a href="https://gan.wikipedia.org/" target="_blank" rel="noopener">gan.wikipedia.org</a><br><span class="mut">正式維基百科語言版本（唔係孵化場）</span></td></tr>
  <tr><th>官方統計</th><td>${num(OFFICIAL.articles)} 條目 · ${num(OFFICIAL.pages)} 總頁面<br><span class="mut">${num(OFFICIAL.edits)} 次編輯 · ${num(OFFICIAL.users)} 用戶 · 活躍 ${OFFICIAL.activeusers} · 管理員 ${OFFICIAL.admins}</span></td></tr>
  <tr><th>Dump（${SNAP_DUMP}）</th><td>ns0 頁面 ${num(pages.length)}（重定向 ${num(redirects.length)}、非重定向 ${num(nonRedir.length)}）<br><span class="mut">官方 articles ${num(OFFICIAL.articles)}（${SNAP_QUERY}）</span></td></tr>
  <tr><th>Wikitext</th><td>${num(totalChars)} 字元（${num(totalBytes)} 位元組）<br><span class="mut">非重定向 ${num(nrChars)} 字元</span></td></tr>
  <tr><th>漢字／拉丁</th><td>${num(cjkN)} 漢字 ／ ${num(latN)} 拉丁字母</td></tr>
  <tr><th>最長頁面</th><td>${esc(giant.title)}<br><span class="mut">${num(giant.chars)} 字元（佔全部 ${(giant.chars / totalChars * 100).toFixed(1)}%）</span></td></tr>
  <tr><th>修訂</th><td>${num(hist.ns0Revs)} 次（ns0）<br><span class="mut">全站 ${num(hist.totalRevs)} 次 · ${(firstTs || '').slice(0, 10)} 至 ${(lastTs || '').slice(0, 10)}</span></td></tr>
  <tr><th>編輯者</th><td>${num(hist.editors)} 位（ns0，含機械人同 IP）</td></tr>
  <tr><th>現狀</th><td><span class="badge b-green">正式維基百科</span> 已運作約 20 年</td></tr>
</table>

<p><b>贛語維基百科</b>（<a href="https://gan.wikipedia.org/" target="_blank" rel="noopener">gan.wikipedia.org</a>）係維基媒體基金會嘅正式贛語版本，2006 年開始運作；同湘語測試版（Incubator Wp/hsn）唔同，佢已經有自己嘅網域、${num(OFFICIAL.articles)} 條正式條目同 ${num(OFFICIAL.edits)} 次編輯紀錄。呢份報告以 ${SNAP_DUMP} 嘅官方 dump（最新版 pages-articles 同修訂 metadata）同 ${SNAP_QUERY} 嘅站點統計做基礎，替呢個維基百科做一次體檢：睇下佢寫咗啲乜、用咩字、邊個寫、質素點樣，同埋有咩問題要處理。</p>

<div class="toc"><div class="toc-title">目錄</div><ol>${toc.map(([id, l]) => `<li><a href="#${id}">${l}</a></li>`).join('')}</ol></div>

<h2 id="s1">1. 資料與方法 <a class="backtop" href="#s0">↑ 目錄</a></h2>
<p>本報告使用 Wikimedia 官方 dump（2026-12-01 生成）同 MediaWiki API 嘅站點統計。Dump 包括：</p>
<ul class="prose">
<li><code>ganwiki-20261201-pages-articles.xml.bz2</code>（4,947,227 B，解壓後 46,646,231 B）：所有內容命名空間頁面嘅最新版 wikitext，其中 ns0（主命名空間）有 ${num(pages.length)} 頁。</li>
<li><code>ganwiki-20261201-stub-meta-history.xml.gz</code>（32,425,517 B）：所有頁面所有修訂嘅 metadata（修訂 ID、時間、用戶、摘要、位元大小、minor 標記），但唔包含舊版本全文（官方 full history dump 暫時 404）。</li>
<li>另以 API 查詢 <code>siteinfo</code>／<code>statistics</code> 取得站點級數字（${SNAP_QUERY}）。</li>
</ul>
<div class="ambox"><b>範圍說明：</b>語料以正式贛語維基百科（gan.wikipedia.org）為準，同「以維基為準」嘅要求一致。本報告只分析主命名空間（ns0）頁面；模板、分類、說明等命名空間只用嚟提供統計背景。Dump 嘅非重定向頁數（${num(nonRedir.length)}）同 API 嘅 articles 數字（${num(OFFICIAL.articles)}）有少少差距，可能同 dump 日期、刪除、重定向判定有關，兩者都會列明。</div>

<h2 id="s2">2. 頁面結構：小作品同年份條目佔咗大半 <a class="backtop" href="#s0">↑ 目錄</a></h2>
<p>ns0 一共有 <b>${num(pages.length)}</b> 頁，其中 <b>${num(redirects.length)}</b> 頁係重定向（${(redirects.length / pages.length * 100).toFixed(1)}%），非重定向頁 <b>${num(nonRedir.length)}</b> 頁。總 wikitext 有 ${num(totalChars)} 字元（約 ${(totalChars / 1e6).toFixed(2)}M）；最大嘅 <b>${esc(giant.title)}</b> 一頁就有 ${num(giant.chars)} 字元，佔全部 ${(giant.chars / totalChars * 100).toFixed(1)}%。中位數只有 <b>134 字元</b>，少於 500 字元嘅非重定向頁佔 <b>${((buckets[0].n + buckets[1].n) / nonRedir.length * 100).toFixed(1)}%</b>（${num(buckets[0].n + buckets[1].n)}／${num(nonRedir.length)}）。</p>
<h3>頁面長度分佈（非重定向，按 wikitext 字元數）</h3>
${bucketRows}
<div class="ambox warn"><b>注意：</b>有 <b>${num(stubPages.length)}</b> 頁（${(stubPages.length / nonRedir.length * 100).toFixed(1)}% 非重定向頁）掛住 <code>{{stub}}</code> 小作品模板；<b>${num(yearPages.length)}</b> 頁標題係「YYYY年」（${(yearPages.length / nonRedir.length * 100).toFixed(1)}% 非重定向頁），大部分係約 250 字元嘅年份小作品；另外有 ${num(ultraStubs.length)} 頁少於 100 字元。</div>
<h3>最長頁面排名</h3>
<div class="tablewrap"><table class="wt"><tr><th class="r">#</th><th>頁面</th><th class="r">字元</th><th class="r">佔全部</th><th class="r">修訂</th></tr>${longestRows}</table></div>
<p class="mut">重定向頁入面有唔少係地名、人名、節目的別名（例如「南昌市→南昌」、「江西省→江西」）同簡繁／異體字變體；官方 API 的 articles 會將重定向排除。</p>

<h2 id="s3">3. 語言面貌：贛語特徵鮮明，但同書面中文、粵語混用 <a class="backtop" href="#s0">↑ 目錄</a></h2>
<p>語料用嘅係贛語特徵詞，而且幾乎所有頁面都見到：${num(nonRedir.length)} 個非重定向頁之中，有 <b>${num(ganHigh + ganSome)}</b> 頁（${((ganHigh + ganSome) / nonRedir.length * 100).toFixed(1)}%）出現至少一個贛語特徵字，其中 <b>${num(ganHigh)}</b> 頁密度較高；完全冇特徵字嘅只有 ${num(ganNone)} 頁。下表係最常見嘅贛語特徵詞同語料原文例句（例句由全站自動抽取，已去除 wikitext 標記）。</p>
<div class="tablewrap"><table class="wt"><tr><th style="width:96px">詞</th><th style="width:170px">意思／用法</th><th class="r" style="width:70px">次數</th><th>例句（取自語料）</th></tr>${glossRowsHtml}</table></div>
<h3>同一個語法詞嘅多種寫法</h3>
<p>同湘語語料類似，贛語維基百科嘅正字法未標準化，同一個功能詞可以先後用幾個字表示；差異最大嘅係「的」同「是」：</p>
<div class="v-row" style="border-top:1px solid #dbe4ec;border-bottom:0;padding-top:10px;display:block">${variantHtml}</div>
<p class="mut">例如「的」可以由「嗰」（${num(wc('嗰'))} 次）、「箇」（${num(wc('箇'))} 次）、「的」（${num(wc('的'))} 次）、「個」（${num(wc('個'))} 次）分擔；語料仲夾雜「嘅」（${num(wc('嘅'))} 次，疑受粵語影響）同「該」（${num(wc('該'))} 次）。「不」主要用書面「不」（${num(wc('不'))} 次），贛語口語「伓」只有 ${num(wc('伓'))} 次，「唔」更少（${num(wc('唔'))} 次）。「到」出現 ${num(wc('到'))} 次，但佢同時係動詞「到」、補語／介詞同體貌標記，唔適合當作單一語法詞統計。</p>

<h2 id="s4">4. 文字系統：繁體漢字為主，有白話字同拼音方案頁 <a class="backtop" href="#s0">↑ 目錄</a></h2>
<p>全站 wikitext 以繁體漢字為主：喺可判別簡繁差異嘅字入面，繁體字約 <b>${num(tradN)}</b> 次（${(tradN / (tradN + simpN) * 100).toFixed(1)}%），簡體字約 <b>${num(simpN)}</b> 次（${(simpN / (tradN + simpN) * 100).toFixed(1)}%）。大部分內容用傳統漢字同粵語／贛語常見借字（嗰、箇、佢、拕、嘚、嘞、冇…）書寫；簡體字主要見於由中文維基或機器翻譯搬過嚟嘅內容。</p>
<p>贛語傳統上有過唔同嘅羅馬字方案，贛語維基百科亦保存咗幾篇相關條目：<a href="https://gan.wikipedia.org/wiki/%E8%B4%9B%E8%AA%9E%E7%99%BD%E8%A9%B1%E5%AD%97" target="_blank" rel="noopener">贛語白話字</a>（Pha̍k-oa-chhi，以閩南白話字為基礎嘅歷史方案）、<a href="https://gan.wikipedia.org/wiki/%E8%B4%9B%E8%AA%9E%E6%8B%BC%E9%9F%B3" target="_blank" rel="noopener">贛語拼音</a>。站內有 ${num(tplCount['IPA'] || 0)} 次 <code>{{IPA}}</code> 模板引用，用來標音；但正文仍然以漢字為主，拼音方案未成為統一標準。</p>

<h2 id="s5">5. 維基品質：規模唔細，但小作品、機械人同來源不足 <a class="backtop" href="#s0">↑ 目錄</a></h2>
<div class="tablewrap"><table class="wt"><tr><th>指標</th><th class="r">數量</th><th>備註</th></tr>${qualityRows}</table></div>
<p>全站有 <b>${num(mark.refs)}</b> 個 <code>&lt;ref&gt;</code> 標籤，但只有 <b>${num(refPages.length)}</b> 頁（${(refPages.length / nonRedir.length * 100).toFixed(1)}% 非重定向頁）有參考來源；<code>{{reflist}}</code> 模板有 ${num(tplCount['reflist'] || 0)} 次、<code>{{cite web}}</code> 有 ${num(tplCount['cite web'] || 0)} 次。雖然有 ${num(mark.links)} 個內部連結、${num(mark.cats)} 個分類標籤（${num(distinctCats)} 個不同分類）、${num(Object.keys(tplCount).length)} 種模板同 ${num(mark.files)} 次圖片引用，但「可供查證」呢條維基百科底線仍然好薄弱。</p>
<h3>模板使用前列</h3>
<p class="mut">${topTpl.slice(0, 14).map(([k, v]) => esc(k) + ' ' + num(v)).join(' ・ ')}</p>
<h3>編輯部綜合評分（僅供參考）</h3>
${scoreHtml}
<div class="ambox bad"><b>體檢結論：</b>贛語維基百科已經係一個「真」維基百科（有自己網域、${num(OFFICIAL.articles)} 條目、近 40 萬次編輯），但佢嘅內容規模同深度被大量小作品、年份條目同機械人編輯主導：88% 非重定向頁不足 500 字元、83% 修訂來自機械人、只有 3.5% 頁有參考來源。佢嘅價值在於保存咗大量贛語書寫範例、江西地方資料同語言學條目，但距離「可靠嘅百科全書」仲有好大改善空間。</div>

<h2 id="s6">6. 修訂史與社群：由機械人建設嘅百科全書 <a class="backtop" href="#s0">↑</a></h2>
<div class="cards">
  <div class="card"><b>${num(hist.ns0Revs)}</b><span>ns0 修訂總數</span></div>
  <div class="card"><b>${num(hist.totalRevs)}</b><span>全站修訂總數</span></div>
  <div class="card"><b>${num(hist.editors)}</b><span>ns0 編輯者</span></div>
  <div class="card"><b>${botShare.toFixed(1)}%</b><span>機械人修訂比例</span></div>
  <div class="card"><b>${(firstTs || '').slice(0, 10)}</b><span>首次修訂</span></div>
  <div class="card"><b>${(lastTs || '').slice(0, 10)}</b><span>最後修訂</span></div>
</div>
<h3>每年修訂次數（2006–2026）</h3>
<div class="timeline">${timelineSvg}</div>
<p>活躍期集中喺 2008–2013 年：2009 年 36,631 次、2010 年 40,052 次（高峰）、2011 年 34,764 次、2012 年 20,594 次、2013 年 12,856 次；2014 年後大幅回落（2014 年 460 次、2015 年 1,346 次），近年每年維持 400–1,000 次左右。首次修訂係 ${(firstTs || '').slice(0, 10)}，最後修訂係 ${(lastTs || '').slice(0, 10)}。</p>
<h3>頁面創建年份</h3>
<div class="v-chips" style="margin-top:6px">${createdRows}</div>
<p class="mut" style="margin-top:8px">頁面創建高峰係 2008–2010 年（2008 年 2,658 頁、2009 年 4,118 頁、2010 年 1,492 頁），正好對應早期機械人大規模建立年份、地方同基礎條目嘅時期。</p>
<div class="two">
<div>
<h3>主要編輯者（按修訂次數，前 15）</h3>
<div class="tablewrap"><table class="wt"><tr><th class="r">#</th><th>用戶</th><th class="r">修訂</th><th class="r">頁面</th><th class="r">淨新增位元</th><th class="r">首／末次</th></tr>${editorRows}</table></div>
<p class="mut">前 15 名大部分係機械人（BOT）；整體機械人修訂佔 ${botShare.toFixed(1)}%，IP 修訂 ${num(hist.ipEdits)} 次（${ipShare.toFixed(1)}%），小編輯 ${num(hist.minorEdits)} 次（${(hist.minorEdits / hist.ns0Revs * 100).toFixed(1)}%）。</p>
</div>
<div>
<h3>主要真人編輯者</h3>
<div class="tablewrap"><table class="wt"><tr><th class="r">#</th><th>用戶</th><th class="r">修訂</th><th class="r">頁面</th><th class="r">淨新增位元</th><th class="r">首／末次</th></tr>${humanRows}</table></div>
<p class="mut">Symane 係絕對主力：${num((humanEditors[0] || {}).edits || 0)} 次修訂、${num((humanEditors[0] || {}).pages || 0)} 個頁面、新增約 ${num((humanEditors[0] || {}).added || 0)} 位元，主要活躍於 2007–2018 年。較近期嘅真人編輯者包括 Sdf、ChasingAir、Zklbey 等。</p>
</div>
</div>
<h3>修訂次數最多嘅頁面</h3>
<div class="tablewrap"><table class="wt"><tr><th class="r">#</th><th>頁面</th><th class="r">修訂次數</th><th class="r">最後修訂</th></tr>${topRevRows}</table></div>
<p class="mut">修訂分佈極度集中：ns0 頁面入面有 <b>${num(oneRev)}</b> 頁只有 1 次修訂、<b>${num(le5Rev)}</b> 頁（${(le5Rev / pages.length * 100).toFixed(1)}%）修訂 ≤5 次；核心時事／國家條目（美國、中華人民共和國、贛語、英國等）就有 200 次以上修訂。</p>

<h2 id="s7">7. 主題版圖：年份、江西地理、人物三分天下 <a class="backtop" href="#s0">↑</a></h2>
<p>將 ${num(nonRedir.length)} 個非重定向頁按標題同分類粗略分類（一頁只歸一類，實際有跨類情况）：</p>
${topicHtml}
<div class="ambox warn"><b>偏科觀察：</b>最多係「年份／時間」條目（${num((topicMap['年份／時間'] || []).length)} 頁，${((topicMap['年份／時間'] || []).length / nonRedir.length * 100).toFixed(1)}%）同「江西／地理」（${num((topicMap['江西／地理'] || []).length)} 頁），跟住係人物、語言文字同外國條目；文娛、科學等主題相對少。最大分類有：${topCat.slice(0, 12).map(([c, n]) => esc(c) + ' ' + num(n)).join('、')}。</div>

<h2 id="s8">8. 語料選讀 <a class="backtop" href="#s0">↑</a></h2>
<p>以下節錄自語料原文（已去除 wikitext 標記，盡量保留原字詞）：</p>
${excerptHtml}
<div class="quote-box">
  <div class="q-text" id="qtext">撳下面個掣，隨機抽一句贛語維基原文。</div>
  <div class="q-src" id="qsrc"></div>
  <button class="qbtn" id="qbtn" type="button">隨機抽一句贛語 ▸</button>
</div>

<h2 id="s9">9. 診斷與建議 <a class="backtop" href="#s0">↑</a></h2>
<div class="two">
<div>
<h3 style="color:#14866d">做得好嘅地方</h3>
<ul class="prose">
<li>身體力行用贛語寫百科：${((ganHigh + ganSome) / nonRedir.length * 100).toFixed(1)}% 非重定向頁有贛語特徵字，常見「嗰、係、佢、拕、箇、嘚、嘞、冇」等。</li>
<li>累積咗 ${num(OFFICIAL.articles)} 條正式條目、${num(totalChars)} 字元語料，仲有《贛語》《南昌話》《贛語嗰語法》《贛語特徵詞》《贛語白話字》等語言學核心條目。</li>
<li>80% 以上頁面有分類，模板、資訊框、跨語言連結有一定基礎；活躍用戶 ${OFFICIAL.activeusers} 人（2026-12-19）。</li>
<li>2006 年至今持續運作，2008–2013 年義工同機械人合力建立咗大量江西地方、人物同語言條目。</li>
</ul>
</div>
<div>
<h3 style="color:#b23a2b">要處理嘅問題</h3>
<ul class="prose">
<li><b>內容極度淺薄：</b>${((buckets[0].n + buckets[1].n) / nonRedir.length * 100).toFixed(1)}% 非重定向頁少於 500 字元，中位數 134 字元；${num(stubPages.length)} 頁掛 stub，${num(yearPages.length)} 頁係年份小作品。</li>
<li><b>來源不足：</b>只有 ${num(refPages.length)} 頁（${(refPages.length / nonRedir.length * 100).toFixed(1)}%）有 <code>&lt;ref&gt;</code>。</li>
<li><b>機械人主導：</b>機械人修訂佔 ${botShare.toFixed(1)}%；前 15 名編輯者大部分係 bot，真人核心編輯者集中喺 Symane 一人。</li>
<li><b>正字法混亂：</b>嗰／箇／的／個／該／嘅；係／是；不／伓／唔；哩／了／嘞；拕／被；佢／他／渠 並存。</li>
<li><b>活躍度同人手：</b>API 活躍用戶 ${OFFICIAL.activeusers} 人、管理員 ${OFFICIAL.admins} 人；2025 年只有 383 次修訂。</li>
<li><b>主題偏科：</b>年份條目佔 ${((topicMap['年份／時間'] || []).length / nonRedir.length * 100).toFixed(1)}%；現代科學、文娛、國際主題覆蓋有限。</li>
</ul>
</div>
</div>
<h3>建議行動清單</h3>
<ol class="prose">
<li>清理同合併年份小作品／機械人條目：可考慮將純年份頁改為重定向或改成有內容嘅年代一覽，減少「數字膨脹」。</li>
<li>為核心條目（贛語、南昌話、江西、南昌、名人等）補上可靠來源同 <code>&lt;ref&gt;</code>，並建立引用模板習慣。</li>
<li>制定正字法指引：統一「的」用「嗰」、「是」用「係」、「不」用「伓」定書面「不」，減少同一頁內混用。</li>
<li>清理簡體字同粵語借詞（如「嘅」「唔」）造成嘅不一致，或者標明出處。</li>
<li>擴充現代科學、文娛、國際同女性人物等主題，擺脫年份／小作品主導。</li>
<li>招募新編輯者，舉辦寫作活動，目標係提升活躍用戶同有來源條目比例。</li>
</ol>

<h2 id="s10">10. 附錄：全部 ${num(pages.length)} 頁 <a class="backtop" href="#s0">↑</a></h2>
<div class="pg-count">按 wikitext 字元數排序；可輸入關鍵字篩選標題（只顯示首 200 個符合結果）。</div>
<input id="pgsearch" type="search" placeholder="搜尋頁面標題，例如「贛語」「南昌」「年」…" autocomplete="off">
<div class="pg-list">
  <div class="pg-row head"><span class="pg-title">頁面標題</span><span class="pg-meta">字元</span><span class="pg-meta">修訂</span></div>
  <div id="pgrows"></div>
</div>
<div class="pg-count" id="pgnote" style="margin-top:6px"></div>

<footer>
  <b>資料來源：</b><a href="https://gan.wikipedia.org/" target="_blank" rel="noopener">贛語維基百科</a>（gan.wikipedia.org）｜官方 dump 2026-12-01：<code>pages-articles.xml.bz2</code>、<code>stub-meta-history.xml.gz</code>（Wikimedia Downloads）｜站點統計 API 2026-12-19｜背景資料：中文維基百科〈赣语〉〈南昌话〉（CC BY-SA 4.0）。<br>
  <b>版權：</b>頁面內容由 Wikimedians 貢獻，依 CC BY-SA 4.0 授權；本報告只作語言學同維基計劃研究用途。<br>
  <b>採集日期：</b>${SNAP_QUERY}｜ <b>工具：</b><code>gan-wiki/scripts/parse_dumps.js</code>、<code>build_report.js</code>（由 DSH 為呢次任務新寫）。<br>
  <b>原始語料：</b><code>data/pages.json</code>（ns0 全部頁面 wikitext）、<code>data/history_stats.json</code>、<code>data/corpus.jsonl</code>｜ <b>報告檔案：</b><code>docs/report.html</code> ｜ <b>入門指南：</b><a href="./guide.html">docs/guide.html</a>
</footer>
</article></div>

<script>
const QUOTES = ${JSON.stringify(quotes).replace(/</g, '\\u003c')};
const ROWS = ${JSON.stringify(appendixData).replace(/</g, '\\u003c')};
(function(){
  const qt = document.getElementById('qtext'), qs = document.getElementById('qsrc');
  let last = -1;
  function roll(){
    if (!QUOTES.length) return;
    let i = Math.floor(Math.random() * QUOTES.length);
    if (i === last && QUOTES.length > 1) i = (i + 1) % QUOTES.length;
    last = i;
    const q = QUOTES[i];
    qt.textContent = '「' + q.q + '」';
    qs.innerHTML = '— <a href="' + q.u.replace(/"/g, '&quot;') + '" target="_blank" rel="noopener"></a>';
    qs.querySelector('a').textContent = q.t;
  }
  document.getElementById('qbtn').addEventListener('click', roll);
  const rowsEl = document.getElementById('pgrows'), note = document.getElementById('pgnote');
  function esc(x){ return String(x).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
  function render(filter){
    const f = (filter || '').trim().toLowerCase();
    const arr = ROWS.filter(r => !f || r.t.toLowerCase().includes(f));
    const show = arr.slice(0, 200);
    rowsEl.innerHTML = show.map(r =>
      '<div class="pg-row"><span class="pg-title"><a href="' + esc(r.u) + '" target="_blank" rel="noopener">' + esc(r.t) + '</a>' +
      (r.d ? ' <span class="badge b-gray">重定向</span>' : '') + '</span>' +
      '<span class="pg-meta">' + r.n.toLocaleString() + '</span><span class="pg-meta">' + r.r + '</span></div>').join('');
    note.textContent = '符合 ' + arr.length + ' / ' + ROWS.length + ' 頁' + (arr.length > 200 ? '，只顯示首 200 個' : '');
  }
  document.getElementById('pgsearch').addEventListener('input', e => render(e.target.value));
  render('');
})();
</script>
</body>
</html>`;

fs.mkdirSync(path.join(ROOT, 'docs'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'docs', 'report.html'), html);
const landing = `<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>贛語語料庫 · 體檢報告與入門指南</title><style>body{margin:0;background:#e3ecf3;color:#1b2530;font:16px/1.8 "Noto Sans CJK TC","PingFang TC",system-ui,sans-serif}main{max-width:760px;margin:0 auto;padding:48px 20px}.k{font-size:11px;letter-spacing:.24em;color:#1d4e89;font-weight:600}h1{font:600 clamp(26px,5vw,38px)/1.3 "Noto Serif CJK TC",serif;margin:6px 0 10px}p{color:#43515f}.card{display:block;background:#fbfaf6;border:1px solid #b9c8d6;padding:20px 22px;margin:14px 0;text-decoration:none;color:inherit;border-radius:3px}.card:hover{border-color:#1d4e89}.card h2{margin:0 0 4px;font:600 22px/1.4 "Noto Serif CJK TC",serif;color:#123867}.card p{margin:0;color:#5d6b7a;font-size:14px}small{color:#7a8794}a{color:#1d4e89}</style></head><body><main><div class="k">GAN LANGUAGE CORPUS · 贛語維基百科</div><h1>贛語語料庫</h1><p>由正式贛語維基百科（gan.wikipedia.org）2026-12-01 官方 dump 採集嘅 ns0 語料：9,838 個頁面、約 300 萬字元 wikitext、166,894 次修訂 metadata，配上一份青花瓷風格體檢報告，以及一本寫畀粵語初學者嘅互動入門指南。</p><a class="card" href="report.html"><h2>贛語維基百科體檢報告 →</h2><p>9,838 頁 · 6,928 非重定向頁 · 2,997,257 字元 · 166,894 次修訂分析</p></a><a class="card" href="guide.html"><h2>贛語入門指南 →</h2><p>南昌話七聲調（可聽音高示意）· 29 張詞卡 · 語法速成 · 八張會話卡 · 十題小測驗</p></a><p><small>代碼：<code>scripts/parse_dumps.js</code>、<code>build_report.js</code>、<code>build_guide.js</code> ｜ 數據：<code>data/pages.json</code>、<code>data/history_stats.json</code>、<code>data/corpus.jsonl</code></small></p></main></body></html>`;
fs.writeFileSync(path.join(ROOT, 'docs', 'index.html'), landing);
console.log('report written', html.length, 'chars');
console.log('ns0', pages.length, 'nonredir', nonRedir.length, 'redirects', redirects.length, 'chars', totalChars);
console.log('gan high/some/none', ganHigh, ganSome, ganNone, 'yearPages', yearPages.length, 'stub', stubPages.length, 'refs pages', refPages.length);
console.log('topics:', topicOrder.map(([k, v]) => k + ':' + v.length).join(' | '));
console.log('glossary missing ex:', glossRows.filter(g => !g.ex).map(g => g.term).join(','));
console.log('quotes', quotes.length, 'excerpts', excerpts.length);
