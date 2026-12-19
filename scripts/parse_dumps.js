#!/usr/bin/env node
'use strict';
/* 解析 ganwiki 官方 dump：pages-articles.xml（最新版）+ stub-meta-history.xml.gz（所有修訂 metadata） */
const fs = require('fs');
const zlib = require('zlib');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const DUMP = path.join(ROOT, 'dumps');
const DATA = path.join(ROOT, 'data');
fs.mkdirSync(DATA, { recursive: true });

function decodeXml(s) {
  if (!s) return '';
  return s
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
}
const tag = (block, name) => {
  const m = new RegExp('<' + name + '(?: [^>]*)?>([\\s\\S]*?)<\\/' + name + '>').exec(block);
  return m ? m[1] : '';
};
const attr = (block, name, a) => {
  const m = new RegExp('<' + name + '[^>]*?\\b' + a + '="([^"]*)"').exec(block);
  return m ? decodeXml(m[1]) : '';
};

function removeFileLinks(s) {
  const re = /\[\[\s*(?:File|Image|檔案|文件|图像|圖像|文檔)\s*:/gi;
  let out = '', last = 0, m;
  while ((m = re.exec(s))) {
    const start = m.index;
    let depth = 0, j = start;
    while (j < s.length - 1) {
      if (s[j] === '[' && s[j + 1] === '[') { depth++; j += 2; continue; }
      if (s[j] === ']' && s[j + 1] === ']') { depth--; j += 2; if (depth === 0) break; continue; }
      j++;
    }
    out += s.slice(last, start);
    last = j;
    re.lastIndex = j;
  }
  return out + s.slice(last);
}

function plainOf(content) {
  return removeFileLinks(String(content))
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<ref[^>]*\/>/gi, '')
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, '')
    .replace(/\{\|[\s\S]*?\|\}/g, '')
    .replace(/\{\{[^{}]*\}\}/g, '')
    .replace(/\[\[(?:Category|分類|分类)\s*:[^\]]*\]\]/gi, '')
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1')
    .replace(/\[https?:\/\/[^\s\]]+\s*([^\]]*)\]/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/'''?/g, '')
    .replace(/^=+\s*(.*?)\s*=+$/gm, '$1')
        .replace(/__[A-Z]+__/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{2,}/g, '\n')
    .trim();
}

function parseArticles() {
  console.log('parsing pages-articles.xml ...');
  const xml = fs.readFileSync(path.join(DUMP, 'pages-articles.xml'), 'utf8');
  const pages = [];
  const nsCount = {};
  const re = /<page>([\s\S]*?)<\/page>/g;
  let m;
  while ((m = re.exec(xml))) {
    const b = m[1];
    const ns = Number(tag(b, 'ns'));
    nsCount[ns] = (nsCount[ns] || 0) + 1;
    if (ns !== 0) continue;
    const title = decodeXml(tag(b, 'title'));
    const pageid = Number(tag(b, 'id'));
    const redir = /<redirect\s+title="([^"]*)"/.exec(b);
    const rev = /<revision>([\s\S]*?)<\/revision>/.exec(b);
    const rb = rev ? rev[1] : '';
    const textM = /<text[^>]*>([\s\S]*?)<\/text>/.exec(rb);
    const content = textM ? decodeXml(textM[1]) : '';
    const bytesAttr = attr(rb, 'text', 'bytes');
    const contrib = /<contributor>([\s\S]*?)<\/contributor>/.exec(rb);
    const cb = contrib ? contrib[1] : '';
    const user = decodeXml(tag(cb, 'username')) || decodeXml(tag(cb, 'ip')) || '';
    pages.push({
      title, pageid, ns, bytes: bytesAttr ? Number(bytesAttr) : Buffer.byteLength(content, 'utf8'),
      chars: content.length, redirect: !!redir, redirectTarget: redir ? decodeXml(redir[1]) : '',
      revid: Number(tag(rb, 'id')), timestamp: tag(rb, 'timestamp'), user,
      comment: decodeXml(tag(rb, 'comment')), content
    });
  }
  fs.writeFileSync(path.join(DATA, 'pages.json'), JSON.stringify(pages));
  const lines = pages.map(p => JSON.stringify({ title: p.title, pageid: p.pageid, redirect: p.redirect, chars: p.chars, bytes: p.bytes, wikitext: p.content, plain: plainOf(p.content) }));
  fs.writeFileSync(path.join(DATA, 'corpus.jsonl'), lines.join('\n') + '\n');
  console.log('wrote data/corpus.jsonl', fs.statSync(path.join(DATA, 'corpus.jsonl')).size, 'bytes');
  console.log('ns distribution (all pages):', JSON.stringify(nsCount));
  console.log('ns0 pages:', pages.length, '| redirects:', pages.filter(p => p.redirect).length, '| chars:', pages.reduce((a, p) => a + p.chars, 0), '| JSON bytes:', fs.statSync(path.join(DATA, 'pages.json')).size);
  return pages;
}

function parseHistory() {
  console.log('parsing stub-meta-history.xml.gz ...');
  const stats = {
    totalPages: 0, totalRevs: 0, nsRevs: {},
    ns0Pages: 0, ns0Revs: 0,
    users: {}, editors: {}, editsByYear: {}, createdByYear: {},
    botEdits: 0, ipEdits: 0, minorEdits: 0, sizeSum: 0,
    pageMeta: {}
  };
  let buf = '';
  let chain = Promise.resolve();
  function processPage(block) {
    stats.totalPages++;
    const ns = Number(tag(block, 'ns'));
    const title = decodeXml(tag(block, 'title'));
    const pageid = Number(tag(block, 'id'));
    const revRe = /<revision>([\s\S]*?)<\/revision>/g;
    let rm;
    let revCount = 0, firstTs = '', lastTs = '', firstUser = '', lastUser = '', prevSize = 0, bytesAdded = 0, creator = '';
    while ((rm = revRe.exec(block))) {
      const rb = rm[1];
      stats.totalRevs++;
      stats.nsRevs[ns] = (stats.nsRevs[ns] || 0) + 1;
      revCount++;
      if (ns !== 0) continue;
      stats.ns0Revs++;
      const ts = tag(rb, 'timestamp');
      const revId = Number(tag(rb, 'id'));
      const contrib = /<contributor>([\s\S]*?)<\/contributor>/.exec(rb);
      const cb = contrib ? contrib[1] : '';
      let user = decodeXml(tag(cb, 'username')) || '';
      if (!user) { const ip = decodeXml(tag(cb, 'ip')); user = ip || '(hidden)'; }
      const isIp = /^\d+\.\d+\.\d+\.\d+$/.test(user) || /^[0-9a-fA-F:]+$/.test(user) && user.includes(':');
      const minor = /<minor\s*\/>/.test(rb);
      const comment = decodeXml(tag(rb, 'comment'));
      const size = Number(attr(rb, 'text', 'bytes')) || 0;
      if (!firstTs || ts < firstTs) { firstTs = ts; firstUser = user; creator = user; }
      if (!lastTs || ts >= lastTs) { lastTs = ts; lastUser = user; }
      const y = ts.slice(0, 4);
      stats.editsByYear[y] = (stats.editsByYear[y] || 0) + 1;
      if (!stats.createdByYear[y]) { /* handled below via first revision */ }
      if (revCount === 1) { stats.createdByYear[y] = (stats.createdByYear[y] || 0) + 1; }
      let ed = stats.editors[user] || { edits: 0, pages: new Set(), added: 0, first: ts, last: ts };
      ed.edits++; ed.pages.add(pageid); if (size > prevSize) ed.added += size - prevSize;
      if (ts < ed.first) ed.first = ts; if (ts > ed.last) ed.last = ts;
      stats.editors[user] = ed;
      if (/bot/i.test(user)) stats.botEdits++;
      if (isIp) stats.ipEdits++;
      if (minor) stats.minorEdits++;
      prevSize = size;
      if (revCount === 1) stats.sizeSum += 0;
    }
    if (ns === 0) {
      stats.ns0Pages++;
      stats.pageMeta[pageid] = { title, pageid, revs: revCount, firstTs, lastTs, firstUser, lastUser, bytes: prevSize };
    }
  }
  return new Promise((resolve, reject) => {
    const gz = zlib.createGunzip();
    const rs = fs.createReadStream(path.join(DUMP, 'ganwiki-20261201-stub-meta-history.xml.gz'));
    rs.on('error', reject); gz.on('error', reject);
    gz.on('data', chunk => {
      buf += chunk.toString('utf8');
      let idx;
      while ((idx = buf.indexOf('</page>')) !== -1) {
        const block = buf.slice(0, idx);
        buf = buf.slice(idx + 7);
        const start = block.indexOf('<page>');
        if (start !== -1) processPage(block.slice(start));
      }
    });
    gz.on('end', () => {
      console.log('history parsed. total pages', stats.totalPages, 'total revs', stats.totalRevs, 'ns0 pages', stats.ns0Pages, 'ns0 revs', stats.ns0Revs);
      console.log('ns revs', JSON.stringify(stats.nsRevs));
      console.log('editors', Object.keys(stats.editors).length, 'bots edits', stats.botEdits, 'ip edits', stats.ipEdits, 'minor', stats.minorEdits);
      // top editors (ns0 only)
      const topEditors = Object.entries(stats.editors).map(([name, v]) => ({ name, edits: v.edits, pages: v.pages.size, added: v.added, first: v.first, last: v.last })).sort((a, b) => b.edits - a.edits).slice(0, 200);
      const pageMeta = stats.pageMeta;
      const pageMetaArr = Object.values(pageMeta);
      const meta = {
        totalPages: stats.totalPages, totalRevs: stats.totalRevs, nsRevs: stats.nsRevs,
        ns0Pages: stats.ns0Pages, ns0Revs: stats.ns0Revs,
        editors: Object.keys(stats.editors).length, botEdits: stats.botEdits, ipEdits: stats.ipEdits, minorEdits: stats.minorEdits,
        editsByYear: stats.editsByYear, createdByYear: stats.createdByYear,
        topEditors, pageMeta: pageMetaArr
      };
      fs.writeFileSync(path.join(DATA, 'history_stats.json'), JSON.stringify(meta));
      console.log('top editors:', topEditors.slice(0, 12).map(e => e.name + ':' + e.edits).join(' '));
      console.log('edits/year:', JSON.stringify(stats.editsByYear));
      console.log('pages created/year:', JSON.stringify(stats.createdByYear));
      resolve();
    });
    rs.pipe(gz);
  });
}

(async () => {
  const pages = parseArticles();
  await parseHistory();
  console.log('DONE');
})().catch(e => { console.error('FATAL', e); process.exit(1); });
