'use strict';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = n => Number(n).toLocaleString('en-US');
const isRedirect = p => p.redirect || /^\s*#(REDIRECT|重定向|轉向)/i.test(p.content);
const pageUrl = t => 'https://gan.wikipedia.org/wiki/' + encodeURIComponent(String(t).replace(/ /g, '_'));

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

function stripWiki(s) {
  return removeFileLinks(String(s))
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

function findExample(pages, term, opts) {
  opts = opts || {};
  const skipTitle = opts.skipTitle || /^(Portal:|Wikipedia:|User:|Template:|Category:|分類:|模組:|MediaWiki:)/;
  const passes = [
    p => !skipTitle.test(p.title) && p.title !== '贛語嗰語法' && !opts.skipGrammar,
    p => true
  ];
  for (const ok of passes) {
    for (const p of pages) {
      if (isRedirect(p) || p.chars < 120 || !ok(p)) continue;
      const txt = stripWiki(p.content).replace(/\s+/g, ' ');
      for (const raw of txt.split(/[。！？\n]+/)) {
        const s = raw.replace(/\s+/g, ' ').trim().replace(/^[\*#:;|>\s]+/, '');
        if (/\{\{|\}\}|thumb\||px\||^\|/.test(s)) continue;
        if (s.length < 10 || s.length > 68 || !s.includes(term)) continue;
        return { text: s, title: p.title, url: pageUrl(p.title) };
      }
    }
  }
  return null;
}
module.exports = { esc, num, isRedirect, pageUrl, stripWiki, findExample };
