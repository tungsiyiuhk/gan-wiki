#!/usr/bin/env node
'use strict';
/* 《贛語入門指南》產生器 — 寫畀講粵語嘅你（2026-12-19） */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const { esc, num, isRedirect, pageUrl, stripWiki, findExample } = require('./lib.js');
const rawPages = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'pages.json'), 'utf8'));
const pages = rawPages;
const all = pages.map(p => p.content).join('\n');
const cnt = w => all.split(w).length - 1;

const vocab = [
  { term: '嗰', cat: 'fun', n: cnt('嗰'), mean: '的／之（結構助詞）', ex: '虎，也叫老虎，係體形最大嗰貓科動物，也係亞洲特有嗰物種', gl: '＝ 虎，也叫老虎，是體形最大的貓科動物，也是亞洲特有的物種', src: '老虎' },
  { term: '係', cat: 'fun', n: cnt('係'), mean: '是（判斷詞）', ex: '美國相當時期實行金本位制，紙幣可以兌到金子，故係叫美金', gl: '＝ 美國相當長時期實行金本位制，紙幣可以兌到金子，所以叫美金', src: '美金' },
  { term: '拕', cat: 'fun', n: cnt('拕'), mean: '被（被動標記）', ex: '贛語拕分做十一片方言，南昌話係贛語内头比較有代表嘅音', gl: '＝ 贛語被分為十一片方言，南昌話是贛語內部比較有代表性的音', src: '贛語' },
  { term: '箇', cat: 'fun', n: cnt('箇'), mean: '這（近指代詞）', ex: '但而今箇隻物種快要滅絕嘍', gl: '＝ 但現在這個物種快要滅絕了', src: '老虎' },
  { term: '嘚', cat: 'fun', n: cnt('嘚'), mean: '在／得／著（多功能虛詞）', ex: '1999年統計話全世界用英語做第一語言嗰人，有三點八億，全世界排嘚第三或者第四', gl: '＝ 1999年統計說全世界以英語為第一語言的人有3.8億，全世界排在第三或第四', src: '英語' },
  { term: '伓', cat: 'fun', n: cnt('伓'), mean: '不（否定副詞）', ex: '例如，實數伓係每隻多頂式方程都有得解，而虛數就全部都有解', gl: '＝ 例如，實數不是每個多項式方程都有解，而虛數則全部都有解', src: '複數' },
  { term: '嘞', cat: 'fun', n: cnt('嘞'), mean: '了（完成或變化）', ex: '孫中山領導嗰同盟會到1906年12月發動嘞萍（鄉）瀏（陽）醴（陵）起義，箇就係辛亥革命嗰起頭', gl: '＝ 孫中山領導的同盟會於1906年12月發動了萍瀏醴起義，這就是辛亥革命的開端', src: '萍鄉' },
  { term: '哩', cat: 'fun', n: cnt('哩'), mean: '了（完成體；動詞＋哩）', ex: '汝喫哩啵？', gl: '＝ 你吃了嗎？', src: '贛語嗰語法' },
  { term: '咁', cat: 'fun', n: cnt('咁'), mean: '這樣／那麼（程度、方式）', ex: '北頭緊靠南昌，哈係撫河中下游平原，咁就讓臨川嗰農業一逕都係蠻發達嗰', gl: '＝ 北面緊靠南昌，還是撫河中下游平原，這樣就讓臨川的農業一直都很發達', src: '臨川區' },
  { term: '同到', cat: 'fun', n: cnt('同到'), mean: '和、同（並列連詞）', ex: '1987年中國國務院批准臨川縣同到撫州市合併到臨川市，1995年正式合併', gl: '＝ 1987年中國國務院批准臨川縣和撫州市合併為臨川市，1995年正式合併', src: '臨川區' },
  { term: '冇', cat: 'fun', n: cnt('冇'), mean: '沒有（同粵語）', ex: '有滴子學者覺得耶穌冇真正曾經存在過，理由係《新約》聖經不係耶穌過後仰上就寫得嗰，確證得正嗰資料少傷嘍也係隻原因', gl: '＝ 有些學者認為耶穌沒有真正存在過，理由是《新約》聖經不是耶穌之後馬上寫成的，能確證的資料太少也是原因之一', src: '耶穌' },
  { term: '哈', cat: 'fun', n: cnt('哈'), mean: '還（副詞）', ex: '到今日，佢哈變成嘍一項體育競賽，像有名嗰環法大賽就係騎腳踏車嗰', gl: '＝ 到今天，它還變成了一項體育競賽，像有名的環法大賽就是騎腳踏車的', src: '腳踏車' },
  { term: '箇隻', cat: 'fun', n: cnt('箇隻'), mean: '這個', ex: '箇隻病係病毒HIV做成', gl: '＝ 這個病是病毒HIV造成的', src: '艾滋病' },
  { term: '佢', cat: 'pro', n: cnt('佢'), mean: '他／她／它', ex: '佢係伊斯蘭教嗰六大聖之一，拕認為有「真主嗰靈氣」', gl: '＝ 他是伊斯蘭教的六大聖之一，被認為有「真主的靈氣」', src: '耶穌' },
  { term: '我俚', cat: 'pro', n: cnt('我俚'), mean: '我們（亦講「我人」「我倲」）', ex: '要係我俚貿然對儒、釋、道三教同時進攻，許我俚就冇迴旋嗰餘地嘍', gl: '＝ 如果我們貿然對儒、釋、道三教同時進攻，那我們就沒有迴旋的餘地了。', src: '利瑪竇住嘚南昌嗰經歷' },
  { term: '佢俚', cat: 'pro', n: cnt('佢俚'), mean: '他們（亦講「佢人」「佢倲」）', ex: '英國有14隻海外領地，佢俚係大英帝國嗰歷史遺留', gl: '＝ 英國有14個海外領地，它們是大英帝國的歷史遺留', src: '英國' },
  { term: '汝', cat: 'pro', n: cnt('汝'), mean: '你（語料多見於地名「臨汝」；口語用法見《贛語嗰語法》）', ex: '汝喫哩啵？', gl: '＝ 你吃了嗎？', src: '贛語嗰語法' },
  { term: '什哩', cat: 'q', n: cnt('什哩'), mean: '什麼', ex: '魚嗰樣子千奇百怪，什哩樣子嗰都有', gl: '＝ 魚的樣子千奇百怪，什麼樣子的都有', src: '魚' },
  { term: '幾多', cat: 'q', n: cnt('幾多'), mean: '多少（同粵語）', ex: '新淦下頭就係贛江嗰下游嘍，箇裏冇幾多山，故係水不許急', gl: '＝ 新淦以下就是贛江的下游了，這裡沒有多少山，所以水不太急', src: '贛江' },
  { term: '曷嗰', cat: 'q', n: cnt('曷嗰'), mean: '誰／哪一個（語料罕見，見語法頁）', ex: '曷嗰話嗰？', gl: '＝ 誰說的？', src: '贛語嗰語法' },
  { term: '話', cat: 'talk', n: cnt('話'), mean: '說、講（動詞）', ex: '到江西除吥贛語，还有人話客家話、吳語同江淮官話、西南官話等', gl: '＝ 在江西除了贛語，還有人說客家話、吳語和江淮官話、西南官話等', src: '贛語' },
  { term: '舞', cat: 'talk', n: cnt('舞'), mean: '弄／做／使（動詞）', ex: '故係箇舞得英語變成准國際用語', gl: '＝ 所以這使得英語變成準國際用語', src: '英語' },
  { term: '屋裡', cat: 'place', n: cnt('屋裡'), mean: '家、家裡', ex: '還有「衣裳」係話「衣服」、「睏覺」係話「睡覺」、「屋裡」係話「家里」等等', gl: '＝ 還有「衣裳」是說「衣服」、「睏覺」是說「睡覺」、「屋裡」是說「家裡」等等', src: '贛語' },
  { term: '細伢子', cat: 'talk', n: cnt('細伢子'), mean: '小孩子', ex: '近代社會之前，世界各地嗰細伢子時常都冇自簡嗰名字', gl: '＝ 近代社會之前，世界各地的小孩子時常都沒有自己的名字', src: '人名' },
  { term: '後生', cat: 'talk', n: cnt('後生'), mean: '年輕人（同粵語「後生」）', ex: '先頭佢推薦後生吳奉為孝廉，等佢解官歸故里之後，吳奉想搦金子送到佢，張載關到門不收', gl: '＝ 先前他推薦年輕人吳奉為孝廉，等他辭官回鄉之後，吳奉想把金子送給他，張載關門不收', src: '張載' },
  { term: '喫', cat: 'talk', n: cnt('喫'), mean: '吃', ex: '今時今日，茶係世界上，水之後最多人喫嗰飲品', gl: '＝ 時至今日，茶是世界上僅次於水最多人喝的飲品', src: '茶' },
  { term: '睏', cat: 'talk', n: cnt('睏'), mean: '睡（睏覺＝睡覺）', ex: '睏覺，學名叫睡眠，係一種到哺乳動物、雀子同到某滴魚、爬蟲同兩棲類普遍存在嗰自然休息狀態', gl: '＝ 睡覺，學名叫睡眠，是一種在哺乳動物、鳥類和某些魚類、爬蟲和兩棲類普遍存在的自然休息狀態', src: '睏覺' },
  { term: '崽', cat: 'talk', n: cnt('崽'), mean: '兒子／孩子', ex: '386年，大崽陶儼出世', gl: '＝ 386年，長子陶儼出生', src: '陶淵明' },
  { term: '老俵', cat: 'talk', n: cnt('老俵'), mean: '老表（江西人互稱／表親）', ex: '好似「老兄」、「老妹」、「老俵」、「老公」', gl: '＝ 好像「老兄」、「老妹」、「老表」、「老公」', src: '贛語嗰語法' }
];
const CATS = { fun: '功能詞', pro: '代詞', q: '疑問詞', place: '時間方位', talk: '動詞／會話' };
function vocabCard(v){
  return `<div class="vcard" data-cat="${v.cat}" role="button" tabindex="0" aria-label="${esc(v.term)}，撳一下睇解釋">
  <span class="vcnt">${num(v.n)} 次</span>
  <span class="vcat">${CATS[v.cat]}</span>
  <span class="vw">${esc(v.term)}</span>
  <span class="vhint">撳一下睇意思同例句</span>
  <span class="vbody">
    <b class="vmean">${esc(v.mean)}</b>
    <span class="vex">「${esc(v.ex)}」</span>
    <span class="vgl">${esc(v.gl)}</span>
    <a class="vsrc" href="${pageUrl(v.src)}" target="_blank" rel="noopener">語料出處：${esc(v.src)} ↗</a>
  </span>
</div>`;
}
const vocabHtml = vocab.map(vocabCard).join('\n');

/* ---------- 南昌話七聲調 ---------- */
const tones = [
  { name: '陰平', val: '42', ex: '詩', contour: [4, 2], desc: '由中高降到中', dur: 0.6 },
  { name: '陽平', val: '24', ex: '時', contour: [2, 4], desc: '由低升到中', dur: 0.6 },
  { name: '上聲', val: '213', ex: '史', contour: [2, 1, 3], desc: '先降後升；上聲不分陰陽', dur: 0.7 },
  { name: '陰去', val: '45', ex: '試', contour: [4, 5], desc: '高而再向上', dur: 0.55 },
  { name: '陽去', val: '21', ex: '是', contour: [2, 1], desc: '低而下降', dur: 0.6 },
  { name: '陰入', val: '5', ex: '百', contour: [5, 5], desc: '高而短促；有塞音韻尾', dur: 0.3 },
  { name: '陽入', val: '2', ex: '白', contour: [2, 2], desc: '低而短促；有塞音韻尾', dur: 0.3 }
];
function contourSvg(c){
  const allp = c.length === 2 ? [c[0], (c[0] + c[1]) / 2, c[1]] : c;
  const pts = allp.map((lv, i) => {
    const x = 4 + i * (92 / (allp.length - 1));
    const y = 30 - (lv - 1) * 6.3;
    return x.toFixed(1) + ',' + y.toFixed(1);
  });
  const last = pts[pts.length - 1].split(',');
  return `<svg viewBox="0 0 100 34" preserveAspectRatio="none" aria-hidden="true"><line x1="4" y1="30" x2="96" y2="30" stroke="#dfe8f0" stroke-width="1"/><polyline points="${pts.join(' ')}" fill="none" stroke="#1d4e89" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${last[0]}" cy="${last[1]}" r="2.4" fill="#1d4e89"/></svg>`;
}
const toneHtml = tones.map((t, i) => `<button type="button" class="tone" data-i="${i}" aria-label="${t.name}，調值 ${t.val}，${t.desc}，撳聽音高示意">
  <div class="tone-top"><span class="tname">${t.name}</span><span class="sym">${t.val}</span></div>
  ${contourSvg(t.contour)}
  <div class="tex">例：${t.ex}</div>
  <div class="tval">${t.desc}</div>
</button>`).join('\n');

/* ---------- 句型拆解 ---------- */
const sents = [
  { orig: '贛語係漢藏語系下嘅漢語語族嘅一隻聲調語言。',
    parts: [['贛語', '贛語（主語）'], ['係', '＝是'], ['漢藏語系', '漢藏語系'], ['下', '之下'], ['嘅', '的（此語料用「嘅」）'], ['漢語語族', '漢語語族'], ['嘅', '的'], ['一隻', '一個（量詞）'], ['聲調語言', '聲調語言']],
    gloss: '贛語是漢藏語系下漢語語族的一種聲調語言。', focus: '判斷句 A 係 B；量詞用「隻」。', src: '贛語' },
  { orig: '虎，也叫老虎，係體形最大嗰貓科動物，也係亞洲特有嗰物種。',
    parts: [['虎', '虎'], ['也叫老虎', '也叫老虎'], ['係', '＝是'], ['體形', '體形'], ['最大', '最大'], ['嗰', '＝的'], ['貓科動物', '貓科動物'], ['也係', '也是'], ['亞洲', '亞洲'], ['特有', '特有'], ['嗰', '＝的'], ['物種', '物種']],
    gloss: '虎，也叫老虎，是體形最大的貓科動物，也是亞洲特有的物種。', focus: '定語 + 嗰 + 名詞：最大嗰貓科動物＝最大的貓科動物。', src: '老虎' },
  { orig: '贛語拕分做十一片方言，南昌話係贛語内头比較有代表嘅音。',
    parts: [['贛語', '贛語'], ['拕', '＝被'], ['分做', '分為'], ['十一片', '十一片'], ['方言', '方言'], ['南昌話', '南昌話'], ['係', '＝是'], ['贛語', '贛語'], ['内头', '內部、裡面'], ['比較有代表', '比較有代表性'], ['嘅', '的'], ['音', '音']],
    gloss: '贛語被分為十一片方言，南昌話是贛語內部比較有代表性的音。', focus: '被動句：主語 + 拕 + 動詞（拕＝被）。', src: '贛語' },
  { orig: '孫中山領導嗰同盟會到1906年12月發動嘞萍（鄉）瀏（陽）醴（陵）起義，箇就係辛亥革命嗰起頭。',
    parts: [['孫中山', '孫中山'], ['領導', '領導'], ['嗰', '＝的'], ['同盟會', '同盟會'], ['到', '在／於'], ['1906年12月', '1906年12月'], ['發動嘞', '＝發動了'], ['萍（鄉）瀏（陽）醴（陵）起義', '萍瀏醴起義'], ['箇', '＝這'], ['就係', '就是'], ['辛亥革命', '辛亥革命'], ['嗰', '＝的'], ['起頭', '開端']],
    gloss: '孫中山領導的同盟會於1906年12月發動了萍瀏醴起義，這就是辛亥革命的開端。', focus: '完成體：動詞 + 嘞（＝了）；箇＝這。', src: '萍鄉' },
  { orig: '箇下全世界有一半嗰人口都係喫穀嗰，佢俚主要住嘚亞洲、歐洲南部同到熱帶美洲跟到非洲部分地區。',
    parts: [['箇下', '現在／這下'], ['全世界', '全世界'], ['有', '有'], ['一半', '一半'], ['嗰', '＝的'], ['人口', '人口'], ['都係', '都是'], ['喫穀', '吃穀物'], ['嗰', '＝的'], ['佢俚', '＝他們'], ['主要', '主要'], ['住嘚', '住在'], ['亞洲', '亞洲'], ['歐洲南部', '歐洲南部'], ['同到', '＝和'], ['熱帶美洲', '熱帶美洲'], ['跟到', '＝和、以及'], ['非洲部分地區', '非洲部分地區']],
    gloss: '這下全世界有一半的人口都是吃穀物的，他們主要住在亞洲、歐洲南部和熱帶美洲以及非洲部分地區。', focus: '佢俚＝他們；住嘚＋地方＝住在……；同到／跟到＝和。', src: '禾' },
  { orig: '汝喫哩啵？',
    parts: [['汝', '＝你'], ['喫', '吃'], ['哩', '＝了（完成）'], ['啵', '語氣詞（＝嗎／吧）']],
    gloss: '你吃了嗎？', focus: '完成體「動詞 + 哩」；「啵」放句尾表示疑問／確認。', src: '贛語嗰語法' }
];
const sentHtml = sents.map(s => `<div class="sent">
  <div class="orig">${esc(s.orig)}</div>
  <div class="parts">${s.parts.map(([a, b]) => `<span class="part"><b>${esc(a)}</b><span>${esc(b)}</span></span>`).join('')}</div>
  <div class="gloss">＝ ${esc(s.gloss)}</div>
  <div class="sfocus">${esc(s.focus)}</div>
  <div class="src">語料出處：<a href="${pageUrl(s.src)}" target="_blank" rel="noopener">${esc(s.src)}</a>（贛語維基百科）</div>
</div>`).join('\n');

/* ---------- 會話卡 ---------- */
const talk = [
  { o: '贛語拕分做十一片方言，南昌話係贛語内头比較有代表嘅音。', m: '贛語被分為十一片方言，南昌話是贛語內部比較有代表性的音。', note: '「拕」＝被；「係」＝是；「内头」＝內部、裡面。', src: '贛語' },
  { o: '虎，也叫老虎，係體形最大嗰貓科動物，也係亞洲特有嗰物種。', m: '虎，也叫老虎，是體形最大的貓科動物，也是亞洲特有的物種。', note: '「嗰」＝的；「係」＝是。', src: '老虎' },
  { o: '箇隻病係病毒HIV做成。', m: '這個病是病毒HIV造成的。', note: '「箇隻」＝這個；「係」＝是。', src: '艾滋病' },
  { o: '今時今日，茶係世界上，水之後最多人喫嗰飲品。', m: '時至今日，茶是世界上僅次於水最多人喝的飲品。', note: '「喫」＝吃、喝；「嗰」＝的。', src: '茶' },
  { o: '汝喫哩啵？', m: '你吃了嗎？', note: '「汝」＝你；「哩」＝了；「啵」＝句尾疑問／確認語氣。', src: '贛語嗰語法' },
  { o: '等我來相下看。', m: '讓我來看一下。', note: '「相」＝看；「下」＝一下；「看」＝試試看（嘗試體）。', src: '贛語嗰語法' },
  { o: '箇下全世界有一半嗰人口都係喫穀嗰，佢俚主要住嘚亞洲、歐洲南部同到熱帶美洲跟到非洲部分地區。', m: '這下全世界有一半的人口都是吃穀物的，他們主要住在亞洲、歐洲南部和熱帶美洲以及非洲部分地區。', note: '「佢俚」＝他們；「住嘚」＝住在；「同到／跟到」＝和。', src: '禾' },
  { o: '孫中山領導嗰同盟會到1906年12月發動嘞萍（鄉）瀏（陽）醴（陵）起義。', m: '孫中山領導的同盟會於1906年12月發動了萍瀏醴起義。', note: '「發動嘞」＝發動了；「到」＝在／於。', src: '萍鄉' }
];
const talkHtml = talk.map(t => `<div class="quote">
  <div class="qo">${esc(t.o)}</div>
  <div class="qm">＝ ${esc(t.m)}</div>
  <div class="qnote">${esc(t.note)}</div>
  <div class="qs">語料出處：<a href="${pageUrl(t.src)}" target="_blank" rel="noopener">${esc(t.src)}</a></div>
</div>`).join('\n');

/* ---------- 小測驗 ---------- */
const quiz = [
  { q: '「嗰」喺贛語入面係咩意思？', o: ['的／之', '了', '被', '是'], a: 0, e: '「嗰」係贛語最常見嘅結構助詞，相當於粵語「嘅」、普通話「的」；單係語料就出現 29,538 次。' },
  { q: '「係」係咩意思？', o: ['是', '不是', '在', '沒有'], a: 0, e: '「係」＝是（判斷詞），同粵語「係」一樣；語料出現 10,665 次。' },
  { q: '「拕」係咩語法標記？', o: ['把', '被', '給', '和'], a: 1, e: '「拕」＝被（被動標記），例如「贛語拕分做十一片方言」＝贛語被分為十一片方言。' },
  { q: '「佢」係咩意思？', o: ['我', '你', '他／它', '我們'], a: 2, e: '「佢」＝他／她／它；亦可以講「渠」，但語料中「佢」常見得多。' },
  { q: '南昌話連埋入聲，一共有幾多個聲調？', o: ['5 個', '6 個', '7 個', '8 個'], a: 2, e: '南昌話有 7 個聲調：陰平 42、陽平 24、上聲 213、陰去 45、陽去 21、陰入 5、陽入 2。' },
  { q: '南昌話嘅入聲有咩特點？', o: ['完全冇入聲', '只有一個入聲調', '分陰入、陽入兩個入聲調，通常有塞音韻尾', '全部變輕聲'], a: 2, e: '南昌話有陰入（5）同陽入（2）兩個入聲調，多數有塞音韻尾；唔同贛語片區嘅入聲差異可以好大。' },
  { q: '「伓」係咩意思？', o: ['不', '沒有', '是', '了'], a: 0, e: '「伓」＝不（否定副詞）；不過維基語料入面書面「不」更常見，粵語「唔」就只有好少。' },
  { q: '「嘞」／「哩」大致相當於粵語邊個字？', o: ['了', '的', '在', '和'], a: 0, e: '「動詞＋嘞／哩」表示完成，相當於「了」；例如「發動嘞起義」、「汝喫哩啵？」。' },
  { q: '「同到」係咩意思？', o: ['和／同', '但是', '因為', '被'], a: 0, e: '「同到」＝和、同（並列連詞），例如「臨川縣同到撫州市合併」。' },
  { q: '贛語同粵語嘅關係，以下邊句最準確？', o: ['可以直接互通', '同屬漢語族，但通常唔互通', '贛語係粵語嘅一支', '兩者完全相同'], a: 1, e: '贛語同粵語都係漢語族，但口語通常唔能夠直接互通；不過粵語人會發現「係、佢、冇、幾多」等詞好親切。' }
];

const freq = [
  ['嗰', '的／之'], ['係', '是'], ['到', '到／得／了（多功能）'], ['箇', '這'], ['佢', '他／它'], ['時', '時'], ['有', '有'], ['同', '同、和'], ['得', '得'], ['話', '說'], ['子', '名詞後綴'], ['拕', '被'], ['為', '為／是'], ['作', '作'], ['裡', '裡'], ['在', '在'], ['的', '的（書面）'], ['嘚', '在／得／著'], ['度', '裡／度'], ['個', '個']
];
const freqHtml = freq.map(([w, m]) => `<tr><td class="x">${esc(w)}</td><td>${esc(m)}</td><td class="r">${num(cnt(w))}</td></tr>`).join('\n');

const html = `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#1d4e89">
<title>贛語入門指南 · 寫畀講粵語嘅你</title>
<style>
  :root{ --bg:#e4edf4; --paper:#fbfaf6; --ink:#1b2530; --muted:#5d6b7a; --line:#c7d5e2; --accent:#1d4e89; --accent2:#14866d; --gold:#b08a3e; }
  *{ box-sizing:border-box; -webkit-tap-highlight-color:transparent; }
  html{ scroll-behavior:smooth; }
  body{ margin:0; background:var(--bg); color:var(--ink); font:15px/1.88 "Noto Sans CJK TC","PingFang TC","Microsoft JhengHei",system-ui,sans-serif; }
  a{ color:#1d4e89; text-decoration:none; } a:hover{ text-decoration:underline; }
  .hero{ position:relative; overflow:hidden; background:radial-gradient(120% 140% at 85% 0%,#2f6fb0 0%,#1d4e89 45%,#0f2e57 100%); color:#f4f7fb; }
  .hero::before{ content:"贛"; position:absolute; right:-30px; bottom:-70px; font:700 260px/1 "Noto Serif CJK TC",serif; color:rgba(255,255,255,.05); pointer-events:none; }
  .hero-inner{ position:relative; max-width:980px; margin:0 auto; padding:42px 20px 80px; display:flex; gap:24px; align-items:flex-start; }
  .seal{ flex:none; width:78px; height:78px; border-radius:16px; display:grid; place-items:center; background:linear-gradient(145deg,#3a7fc4,#143b6e); color:#fff; font:700 42px/1 "Noto Serif CJK TC",serif; border:2px solid rgba(255,255,255,.55); transform:rotate(-3deg); box-shadow:0 8px 22px rgba(0,0,0,.28); }
  .eyebrow{ font-size:11.5px; letter-spacing:.26em; color:#bcd6f2; margin-bottom:8px; }
  .hero h1{ font:600 clamp(28px,5.8vw,44px)/1.28 "Noto Serif CJK TC",serif; margin:0 0 10px; letter-spacing:.04em; }
  .hero .lede{ font-size:14.5px; line-height:1.95; color:#e5eef8; margin:0; max-width:680px; }
  .chips{ display:flex; flex-wrap:wrap; gap:7px; margin-top:16px; }
  .chips span{ font-size:11.5px; letter-spacing:.05em; border:1px solid rgba(255,255,255,.28); background:rgba(255,255,255,.09); border-radius:999px; padding:4px 11px; color:#eef5fc; }
  .wave{ position:absolute; left:0; right:0; bottom:-1px; height:34px; color:var(--bg); }
  @media (max-width:600px){ .hero-inner{ padding:30px 16px 64px; gap:14px; } .seal{ width:54px; height:54px; font-size:28px; border-radius:12px; } .hero .lede{ font-size:13.5px; } }
  .tocbar{ position:sticky; top:0; z-index:30; background:rgba(228,237,244,.95); -webkit-backdrop-filter:blur(10px); backdrop-filter:blur(10px); border-bottom:1px solid var(--line); overflow-x:auto; scrollbar-width:none; }
  .tocbar::-webkit-scrollbar{ display:none; }
  .tocbar .inner{ display:flex; gap:7px; padding:10px 16px; max-width:980px; margin:0 auto; white-space:nowrap; }
  .tocbar a{ font-size:12.5px; color:#2e3d4c; border:1px solid var(--line); background:#f8fbfd; border-radius:999px; padding:5px 12px; }
  .tocbar a b{ color:var(--accent); font-weight:700; margin-right:4px; }
  main{ max-width:980px; margin:0 auto; padding:6px 16px 10px; }
  .chapter{ position:relative; overflow:hidden; background:var(--paper); border:1px solid var(--line); border-radius:18px; padding:26px 28px 30px; margin:18px 0; box-shadow:0 2px 12px rgba(30,60,90,.07); scroll-margin-top:62px; }
  .chnum{ position:absolute; right:16px; top:0; font:700 78px/1 "Noto Serif CJK TC",serif; color:rgba(29,78,137,.09); pointer-events:none; }
  .kicker{ font-size:11px; letter-spacing:.22em; color:var(--accent); margin-bottom:4px; }
  .chapter h2{ font:600 clamp(20px,4.4vw,27px)/1.38 "Noto Serif CJK TC",serif; margin:0 0 6px; padding-right:60px; letter-spacing:.03em; }
  h3{ font:600 16.5px/1.5 "Noto Serif CJK TC",serif; margin:24px 0 8px; color:#1b3555; }
  p{ margin:9px 0; color:#273441; line-height:1.9; }
  ul,ol{ margin:8px 0; padding-left:1.3em; } li{ margin:5px 0; line-height:1.8; color:#2b3947; }
  .muted{ color:var(--muted); font-size:12.5px; }
  .grid2{ display:grid; grid-template-columns:1fr 1fr; gap:12px; margin:12px 0; }
  .grid3{ display:grid; grid-template-columns:repeat(3,1fr); gap:10px; margin:12px 0; }
  @media (max-width:640px){ .grid2,.grid3{ grid-template-columns:1fr; } }
  .fact{ background:#edf3f9; border:1px solid var(--line); border-radius:12px; padding:12px 14px; }
  .fact b{ display:block; font:600 13.5px/1.5 "Noto Sans CJK TC",sans-serif; color:var(--accent); margin-bottom:2px; }
  .fact span{ display:block; font-size:13px; line-height:1.75; color:#3a4b5c; }
  .note{ border-left:4px solid var(--accent); background:#eef4fa; border-radius:0 10px 10px 0; padding:10px 14px; font-size:13.5px; line-height:1.85; margin:14px 0; color:#2c3c4d; }
  .note.teal{ border-left-color:var(--accent2); background:#edf6f3; }
  .note.warn{ border-left-color:var(--gold); background:#faf4e5; }
  .tablewrap{ overflow-x:auto; -webkit-overflow-scrolling:touch; margin:12px 0; }
  table.tbl{ width:100%; border-collapse:collapse; font-size:13px; background:#fff; border:1px solid var(--line); border-radius:10px; overflow:hidden; min-width:520px; }
  table.tbl th{ background:#e6eef6; text-align:left; padding:8px 10px; font-weight:600; color:#1b3555; border-bottom:1px solid var(--line); white-space:nowrap; }
  table.tbl td{ padding:8px 10px; border-bottom:1px solid #e1eaf2; vertical-align:top; line-height:1.7; color:#293745; }
  table.tbl tr:last-child td{ border-bottom:0; }
  table.tbl td.r, table.tbl th.r{ text-align:right; font-variant-numeric:tabular-nums; white-space:nowrap; }
  .x{ font-family:"Noto Serif CJK TC","Songti TC",serif; font-weight:600; color:var(--accent); }
  .tones{ display:grid; grid-template-columns:repeat(4,1fr); gap:10px; margin:12px 0; }
  @media (max-width:680px){ .tones{ grid-template-columns:repeat(2,1fr); } }
  .tone{ appearance:none; text-align:left; border:1px solid var(--line); background:#f8fbfd; border-radius:12px; padding:10px 12px 11px; cursor:pointer; font-family:inherit; color:inherit; transition:transform .12s,border-color .15s,box-shadow .15s; }
  .tone:active{ transform:scale(.975); }
  .tone.playing{ border-color:var(--accent); background:#eaf2fa; box-shadow:0 0 0 3px rgba(29,78,137,.14); }
  .tone-top{ display:flex; justify-content:space-between; align-items:baseline; }
  .tname{ font:600 14.5px/1.4 "Noto Serif CJK TC",serif; }
  .sym{ font:700 15px/1 ui-monospace,monospace; color:var(--accent); }
  .tone svg{ display:block; width:100%; height:32px; margin:3px 0 2px; }
  .tex{ font:600 16px/1.4 "Noto Serif CJK TC",serif; color:#1b3555; }
  .tval{ font-size:11px; color:var(--muted); line-height:1.5; margin-top:2px; }
  .vfilters{ display:flex; flex-wrap:wrap; gap:6px; margin:12px 0 10px; }
  .vf{ appearance:none; border:1px solid var(--line); background:#f8fbfd; color:#31414f; border-radius:999px; padding:5px 12px; font:12.5px/1.4 "Noto Sans CJK TC",sans-serif; cursor:pointer; }
  .vf.on{ background:var(--accent); border-color:var(--accent); color:#fff; }
  .vgrid{ display:grid; grid-template-columns:repeat(auto-fill,minmax(155px,1fr)); gap:10px; }
  .vcard{ position:relative; display:flex; flex-direction:column; justify-content:space-between; gap:6px; min-height:92px; border:1px solid var(--line); background:linear-gradient(180deg,#fbfdfe,#f1f6fa); border-radius:12px; padding:12px 12px 10px; cursor:pointer; transition:border-color .15s,box-shadow .15s; outline:none; }
  .vcard:focus-visible,.vcard:hover{ border-color:#8fb3d9; box-shadow:0 2px 8px rgba(29,78,137,.10); }
  .vcard.open{ grid-column:span 2; background:#edf5fb; border-color:#7aa5d2; }
  .vcnt{ position:absolute; top:8px; right:9px; font-size:10.5px; color:#6d7f91; background:#e4edf5; border-radius:99px; padding:1px 6px; font-variant-numeric:tabular-nums; }
  .vcat{ font-size:10px; letter-spacing:.14em; color:var(--accent2); font-weight:600; }
  .vw{ font:600 19px/1.35 "Noto Serif CJK TC",serif; color:var(--accent); padding-right:42px; }
  .vhint{ font-size:11px; color:var(--muted); }
  .vbody{ display:none; flex-direction:column; gap:4px; border-top:1px dashed #c9d8e6; padding-top:7px; margin-top:2px; }
  .vcard.open .vbody{ display:flex; } .vcard.open .vhint{ display:none; }
  .vmean{ font:600 15px/1.6 "Noto Sans CJK TC",sans-serif; color:#1b2a3a; }
  .vex{ font-family:"Noto Serif CJK TC",serif; font-size:14.5px; line-height:1.8; color:#2c3c4c; }
  .vgl{ font-size:12.5px; color:#55677a; line-height:1.7; }
  .vsrc{ font-size:11px; color:#1d4e89; }
  .sent{ border:1px solid var(--line); border-radius:12px; padding:12px 14px; background:#f8fbfd; margin:10px 0; }
  .sent .orig{ font:600 16.5px/1.9 "Noto Serif CJK TC",serif; color:#1b2d40; }
  .parts{ display:flex; flex-wrap:wrap; gap:6px; margin:8px 0 6px; }
  .part{ background:#e9f1f8; border-radius:8px; padding:4px 8px; font-size:11.5px; line-height:1.5; }
  .part b{ display:block; font:600 14.5px/1.4 "Noto Serif CJK TC",serif; color:#1d4e89; }
  .part span{ color:#5a6c7d; }
  .sent .gloss{ font-size:13.5px; color:#2f4050; }
  .sfocus{ font-size:12.5px; color:var(--accent2); margin-top:4px; line-height:1.7; }
  .sent .src{ font-size:11px; color:var(--muted); margin-top:4px; }
  .quotes{ display:grid; grid-template-columns:1fr 1fr; gap:10px; margin:12px 0; }
  @media (max-width:640px){ .quotes{ grid-template-columns:1fr; } }
  .quote{ border:1px solid var(--line); border-radius:12px; padding:12px 14px; background:#f8fbfd; }
  .qo{ font:600 16px/1.85 "Noto Serif CJK TC",serif; color:#1b2d40; }
  .qm{ font-size:13px; color:#3f5061; margin-top:4px; }
  .qnote{ font-size:12px; color:var(--accent2); line-height:1.7; margin-top:3px; }
  .qs{ font-size:11px; color:var(--muted); margin-top:6px; }
  .quiz{ border:1px solid var(--line); border-radius:14px; background:#f8fbfd; padding:16px; margin:12px 0; }
  .qmeta{ font-size:11.5px; letter-spacing:.12em; color:var(--muted); }
  .qq{ font:600 16px/1.7 "Noto Serif CJK TC",serif; margin:6px 0 10px; }
  .opts{ display:grid; gap:8px; }
  .opt{ appearance:none; text-align:left; border:1px solid var(--line); background:#fff; border-radius:10px; padding:10px 12px; font:14px/1.55 "Noto Sans CJK TC",sans-serif; cursor:pointer; color:#1b2a39; }
  .opt:hover{ border-color:#8fb3d9; }
  .opt.good{ background:#e4f2ed; border-color:#14866d; color:#0f3d33; }
  .opt.bad{ background:#f8e7e4; border-color:#b23a2b; color:#5c1e12; }
  .opt:disabled{ cursor:default; }
  .qfb{ font-size:13px; line-height:1.8; margin-top:10px; color:#334453; min-height:1.5em; }
  .qnext,.qrestart{ appearance:none; border:1px solid var(--accent); background:var(--accent); color:#fff; border-radius:999px; padding:8px 18px; font:13.5px/1.4 "Noto Sans CJK TC",sans-serif; cursor:pointer; margin-top:10px; }
  .qnext[hidden]{ display:none; }
  .weeks{ display:grid; grid-template-columns:1fr 1fr; gap:10px; margin:12px 0; }
  @media (max-width:640px){ .weeks{ grid-template-columns:1fr; } }
  .week{ border:1px solid var(--line); border-radius:12px; padding:12px 14px; background:#f8fbfd; }
  .wk{ font-size:11px; letter-spacing:.14em; color:var(--accent); font-weight:600; }
  .week h4{ margin:3px 0 6px; font:600 15px/1.5 "Noto Serif CJK TC",serif; }
  .week ul{ margin:4px 0; padding-left:1.15em; }
  .week li{ font-size:12.5px; line-height:1.75; margin:3px 0; }
  footer{ max-width:980px; margin:0 auto; padding:6px 16px 44px; color:#5d6b7a; font-size:11.5px; line-height:1.95; }
  .backtop{ float:right; font-size:11px; color:var(--muted); font-weight:400; }
  @media (max-width:700px){ .chapter{ padding:18px 15px 24px; border-radius:14px; margin:12px 0; } .chnum{ font-size:56px; right:10px; } main{ padding:4px 9px 8px; } footer{ padding:4px 14px 34px; } }
</style>
</head>
<body>
<header class="hero">
  <div class="hero-inner">
    <div class="seal">贛</div>
    <div>
      <div class="eyebrow">GAN CHINESE · 贛語入門指南 · 寫畀講粵語嘅你</div>
      <h1>由零開始識贛語</h1>
      <p class="lede">你識講粵語，想知江西人講嘅贛語係點樣嘅語言？呢本指南用粵語做對照，配搭贛語維基百科嘅真實語料，帶你認識贛語嘅來歷、南昌話七個聲調、核心詞彙同基礎文法。讀完之後，你可以睇明贛語維基百科短條目嘅大意，講幾句似模似樣嘅江西話。</p>
      <div class="chips"><span>完全新手</span><span>粵語對照</span><span>約 20 分鐘讀完</span><span>${vocab.length} 張詞卡</span><span>7 個聲調</span><span>10 題小測驗</span></div>
    </div>
  </div>
  <svg class="wave" viewBox="0 0 1440 40" preserveAspectRatio="none" aria-hidden="true"><path fill="currentColor" d="M0,22 C180,4 300,36 480,20 C660,4 780,36 960,22 C1140,8 1260,34 1440,18 L1440,40 L0,40 Z"/></svg>
</header>

<nav class="tocbar"><div class="inner">
  <a href="#ch1"><b>01</b>贛語係乜</a>
  <a href="#ch2"><b>02</b>粵語對照</a>
  <a href="#ch3"><b>03</b>發音與聲調</a>
  <a href="#ch4"><b>04</b>核心詞彙</a>
  <a href="#ch5"><b>05</b>文法速成</a>
  <a href="#ch6"><b>06</b>會話卡</a>
  <a href="#ch7"><b>07</b>自學路線＋測驗</a>
  <a href="#ch8"><b>附錄</b>高頻表與來源</a>
</div></nav>

<main>

<section class="chapter" id="ch1">
  <div class="chnum">01</div>
  <div class="kicker">FIRST THINGS FIRST</div>
  <h2>贛語係乜嘢？三分鐘認清佢個樣 <a class="backtop" href="#ch1">↑</a></h2>
  <p><b>贛語</b>（Gan Chinese；又叫<b>贛話</b>、<b>江西話</b>）係漢藏語系漢語族嘅一支聲調語言，主要通行於江西中北部、湖南東部、湖北東南部、安徽西南部同福建西北部，係呢啲地區事實上嘅通用語。使用人口約 <b>4,800 萬</b>（2012 年《中國語言地圖集》：江西約 2,900 萬、安徽約 450 萬、湖北約 530 萬、湖南約 900 萬、福建約 27 萬），約佔中國人口 4%。國際標準化組織語言代碼：<b>gan</b>。</p>
  <div class="grid3">
    <div class="fact"><b>語系</b><span>漢藏語系 › 漢語族 › 贛語；同官話、粵語、湘語、吳語、閩語、客家語並列。</span></div>
    <div class="fact"><b>使用人口</b><span>約 4,800 萬（2012 年估算）；分佈面積近 20 萬平方公里，係南方六大漢語中分佈最廣嘅一支。</span></div>
    <div class="fact"><b>代表音</b><span>以<b>南昌話</b>為代表（昌都片）；同客家話嘅音韻關係最密切，以前合稱「客贛方言」。</span></div>
  </div>
  <h3>九片方言</h3>
  <p>根據《中國語言地圖集》（2012），贛語內部大致可以分為九片：</p>
  <div class="grid3">
    <div class="fact"><b>昌都片</b><span>南昌、新建、南昌縣、進賢、修水、德安、都昌等；南昌話代表音。</span></div>
    <div class="fact"><b>宜瀏片</b><span>宜春、瀏陽、醴陵等。</span></div>
    <div class="fact"><b>吉茶片</b><span>吉安、茶陵等。</span></div>
    <div class="fact"><b>撫廣片</b><span>撫州、廣昌等。</span></div>
    <div class="fact"><b>鷹弋片</b><span>鷹潭、弋陽等。</span></div>
    <div class="fact"><b>大通片</b><span>大冶、通山等鄂東南一帶。</span></div>
    <div class="fact"><b>耒資片</b><span>耒陽、資興等湘南一帶。</span></div>
    <div class="fact"><b>洞綏片</b><span>洞口、綏寧等湘西南一帶。</span></div>
    <div class="fact"><b>懷嶽片</b><span>懷寧、岳西等皖西南一帶。</span></div>
  </div>
  <div class="note warn"><b>重要提醒：</b>江西唔止講贛語！江西東部有客家話、吳語（贛東北）、江淮官話，西部有湘語；湖南東部亦有贛語區。而湖南本身亦唔止湘語，江西亦唔止贛語。另外「江西話」呢個叫法有時畀人當成「帶江西口音嘅普通話」，其實贛語係一個獨立嘅漢語分支，同普通話、粵語都唔能夠直接互通。</div>
  <h3>三個常見誤解</h3>
  <ul>
    <li><b>「贛語就係普通話帶江西口音？」</b>唔係。贛語同普通話口語互通度低（有研究比較共同辭彙只有約 46.9%），係一個獨立嘅漢語分支。</li>
    <li><b>「識聽南昌話就聽得明全部贛語？」</b>唔係。贛語分九片，聲調由 3 個到 10 個都有，南昌話只係代表音。</li>
    <li><b>「客家話同贛語係同一樣嘢？」</b>歷史上合稱「客贛方言」，音韻關係密切，但今日多數語言學者將佢哋分開處理；兩者互通度有限。</li>
  </ul>
  <p class="muted">資料來源：中文維基百科〈赣语〉〈南昌话〉；贛語維基百科〈贛語〉〈南昌話〉。中文維基百科〈南昌话〉條目提到南昌音系同部分詞彙同粵語相同（例如「後生」「冇」）。</p>
</section>

<section class="chapter" id="ch2">
  <div class="chnum">02</div>
  <div class="kicker">CANTONESE → GAN</div>
  <h2>粵語人速懂：三個「見面熟」同兩個陷阱 <a class="backtop" href="#ch2">↑</a></h2>
  <p>好消息：贛語同粵語有唔少相通嘅地方——<b>「係」「佢」「冇」「幾多」「後生」</b>等詞兩邊都咁講；「食飯」嘅「食／喫」、否定詞「冇」都令粵語人好易上手。壞消息係：<b>「嗰」喺贛語係「的」</b>（粵語「嗰」係「那」），而且贛語主流唔係用「唔」而係用「伓」或者書面「不」；千祈唔好照粵語讀音讀贛語漢字。</p>
  <div class="tablewrap"><table class="tbl">
    <tr><th>意思</th><th>粵語</th><th>贛語（維基寫法）</th><th>說明</th></tr>
    <tr><td>的／之</td><td>嘅</td><td class="x">嗰／箇</td><td>語料「嗰」29,538 次、「箇」5,032 次；粵語人最易誤會嘅一個字。</td></tr>
    <tr><td>是</td><td>係</td><td class="x">係</td><td>同粵語一樣！「贛語係一隻聲調語言」。</td></tr>
    <tr><td>他／它</td><td>佢</td><td class="x">佢（渠）</td><td>同粵語一樣；「渠」係較文／古嘅寫法。</td></tr>
    <tr><td>沒有</td><td>冇</td><td class="x">冇</td><td>同粵語一樣！語料 470 次。</td></tr>
    <tr><td>不</td><td>唔</td><td class="x">伓／不</td><td>口語用「伓」（186 次）；書面「不」更常見（1,337 次）；「唔」只有 15 次。</td></tr>
    <tr><td>了</td><td>咗</td><td class="x">嘞／哩</td><td>完成體：「發動嘞起義」、「汝喫哩啵？」。</td></tr>
    <tr><td>被</td><td>畀／被</td><td class="x">拕</td><td>「贛語拕分做十一片方言」＝贛語被分為十一片方言。</td></tr>
    <tr><td>和、同</td><td>同／同埋</td><td class="x">同到／同</td><td>仲有「跟到」；「臨川縣同到撫州市合併」。</td></tr>
    <tr><td>在</td><td>喺</td><td class="x">嘚／到</td><td>「住嘚江西」＝住在江西；「排嘚第三」＝排在第三。</td></tr>
    <tr><td>說、講</td><td>講</td><td class="x">話</td><td>「有人話客家話」＝有人說客家話。</td></tr>
    <tr><td>弄、做</td><td>搞</td><td class="x">舞</td><td>「舞得英語變成准國際用語」＝使得英語變成準國際用語。</td></tr>
    <tr><td>什麼</td><td>乜嘢</td><td class="x">什哩</td><td>「什哩樣子嗰都有」＝什麼樣子的都有。</td></tr>
    <tr><td>誰</td><td>邊個</td><td class="x">曷嗰／什哩人</td><td>「曷嗰話嗰？」＝誰說的？</td></tr>
    <tr><td>多少</td><td>幾多</td><td class="x">幾多</td><td>同粵語一樣！「冇幾多山」＝沒有多少山。</td></tr>
    <tr><td>這裡</td><td>呢度</td><td class="x">箇首／箇頭</td><td>「箇」係近指；遠指係「許」。</td></tr>
  </table></div>
  <div class="note"><b>粵語陷阱：</b>粵語講「唔該」、「嘅」、「唔」，但贛語維基百科入面「唔該」幾乎冇出現，「嘅」只有 150 次（多數係受粵語影響或引用），「唔」只有 15 次；贛語人日常用「伓」「不」「嗰」「係」多啲。另外贛語「嗰」＝的，唔好同粵語「嗰個」嘅「嗰」混淆。</div>
</section>

<section class="chapter" id="ch3">
  <div class="chnum">03</div>
  <div class="kicker">SOUNDS &amp; TONES</div>
  <h2>發音入門：南昌話七個聲調，同埋「有塞音尾嘅入聲」 <a class="backtop" href="#ch3">↑</a></h2>
  <p>以下以<b>南昌話</b>為準。南昌話有 <b>7 個聲調</b>：陰平、陽平、上聲、陰去、陽去、陰入、陽入。同湘語長沙話唔同，南昌話嘅<b>入聲分陰入、陽入兩個調類</b>，調值分別係高而短促嘅 5 同低而短促嘅 2，而且多數有塞音韻尾（各片區差異好大，有啲地方入聲韻尾弱化甚至消失，有啲地方聲調多達 10 個）。</p>
  <div class="note teal"><b>點樣用呢個表：</b>撳任何一張聲調卡，會用合成音高「唱」出嗰個調形（只係音高示意，唔係真人發音）。先感受高低升降，再對照粵語九聲嘅感覺會易明好多。</div>
  <div class="tones">${toneHtml}</div>
  <p class="muted">調值以五度標記法表示（1 最低、5 最高）；資料取自贛語維基百科〈南昌話〉聲調表：陰平 42、陽平 24、上聲 213、陰去 45、陽去 21、陰入 5、陽入 2。例字只作調類示意，南昌話實際讀音以字典為準。</p>
  <h3>音韻特點一分鐘</h3>
  <ul>
    <li><b>古全濁聲母清化：</b>贛語嘅塞音、塞擦音聲母喺古全濁聲母清化之後，多數讀<b>送氣清音</b>（同客家話相近），同普通話「平送仄不送」嘅格局唔同。</li>
    <li><b>聲母送氣影響調類：</b>南昌等地嘅去聲、陽平會因為聲母送唔送氣而分調，呢種現象喺漢語方言中比較少見。</li>
    <li><b>入聲豐富：</b>多數贛語方言保留入聲，有啲有 -p／-t／-k，有啲用 -l 或喉塞音，有啲只剩獨立調類；南昌話有陰入／陽入兩個入聲調。</li>
    <li><b>聲調數量差異大：</b>整個贛語由 3 個聲調（寧岡）到 10 個聲調（永修、德安、都昌等）都有，南昌話只係其中一個代表。</li>
  </ul>
  <h3>羅馬字方案：贛語白話字</h3>
  <p>贛語冇一套通行嘅拼音。贛語維基百科有〈<a href="https://gan.wikipedia.org/wiki/%E8%B4%9B%E8%AA%9E%E7%99%BD%E8%A9%B1%E5%AD%97" target="_blank" rel="noopener">贛語白話字</a>〉（Pha̍k-oa-chhi）同〈<a href="https://gan.wikipedia.org/wiki/%E8%B4%9B%E8%AA%9E%E6%8B%BC%E9%9F%B3" target="_blank" rel="noopener">贛語拼音</a>〉嘅介紹；白話字係以閩南白話字為基礎嘅歷史方案，用附加符號標聲調。本指南唔强制用羅馬字，因為維基語料主要用漢字書寫；想深入學習可以返去讀呢兩篇條目。</p>
  <div class="note warn"><b>誠實聲明：</b>本指南以南昌話為代表；贛語各片方言（昌都、宜瀏、吉茶、撫廣、鷹弋、大通、耒資、洞綏、懷嶽）差異好大，聲調、詞彙、語法都有唔同。想學到似樣嘅口音，始終要聽真人講（見第 7 章資源）。</div>
</section>

<section class="chapter" id="ch4">
  <div class="chnum">04</div>
  <div class="kicker">CORE VOCABULARY</div>
  <h2>核心詞彙：${vocab.length} 張詞卡，撳開睇意思同例句 <a class="backtop" href="#ch4">↑</a></h2>
  <p>以下詞語按實用度同贛語維基百科語料出現次數揀出；數字係喺 2026-12-01 dump 嘅 9,838 個 ns0 頁面（2,997,257 字元 wikitext）入面嘅出現次數；例句全部取自贛語維基百科原文（已去掉 wikitext 標記，原文出處有連結）。</p>
  <div class="vfilters" id="vfilters">
    <button type="button" class="vf on" data-f="all">全部</button>
    <button type="button" class="vf" data-f="fun">功能詞</button>
    <button type="button" class="vf" data-f="pro">代詞</button>
    <button type="button" class="vf" data-f="q">疑問詞</button>
    <button type="button" class="vf" data-f="place">時間方位</button>
    <button type="button" class="vf" data-f="talk">動詞／會話</button>
  </div>
  <div class="vgrid" id="vgrid">
${vocabHtml}
  </div>
  <div class="note"><b>正字法溫馨提示：</b>呢啲寫法只係「語料寫法」。同一個詞喺其他頁面可能寫成「嗰／箇／的／個」、「係／是」、「伓／不／唔」、「嘞／哩／了」。例如「的」喺全站語料出現過「嗰」29,538 次、「箇」5,032 次、「的」997 次、「個」604 次、「該」66 次，仲有「嘅」150 次。</div>
</section>

<section class="chapter" id="ch5">
  <div class="chnum">05</div>
  <div class="kicker">GRAMMAR IN 6 PATTERNS</div>
  <h2>文法速成：六個句型，睇明大半篇贛語維基短文 <a class="backtop" href="#ch5">↑</a></h2>
  <p>贛語基本語序同普通話、粵語一樣係主語—動詞—賓語（SVO），修飾語放喺名詞前面。學識以下幾個功能詞同句型，就捉到贛語句子嘅骨架。</p>
${sentHtml}

  <h3>人稱代詞（《贛語嗰語法》）</h3>
  <div class="tablewrap"><table class="tbl">
    <tr><th>人稱</th><th>單數</th><th>複數</th></tr>
    <tr><td>第一人稱</td><td class="x">我（阿）</td><td class="x">我俚、我人、我倲</td></tr>
    <tr><td>第二人稱</td><td class="x">汝（倷）</td><td class="x">汝俚、汝人、汝倲</td></tr>
    <tr><td>第三人稱</td><td class="x">佢</td><td class="x">佢俚、佢人、佢倲</td></tr>
    <tr><td>其他</td><td colspan="2">自家／自簡（自己）、大家、別嗰、別嗰人、人家、人人、個個、隻隻人</td></tr>
  </table></div>
  <p class="muted">注：贛語維基語料實際最常用「佢俚」；「我俚」都有出現，「我人」「我倲」等就較少見。複數標記「俚／人／倲」唔可以隨便搭配一般名詞。</p>

  <h3>指示代詞同疑問代詞</h3>
  <div class="tablewrap"><table class="tbl">
    <tr><th>類別</th><th>詞語</th></tr>
    <tr><td>近指／遠指</td><td><span class="x">箇</span>（近指，箇隻＝這個、箇首＝這裡、箇樣＝這樣）／<span class="x">許</span>（遠指，許隻＝那個、許樣＝那樣）；「該」可以表示極近。</td></tr>
    <tr><td>事物</td><td><span class="x">什哩、嘜嗰</span>（什麼）；「什哩電影？」</td></tr>
    <tr><td>人</td><td><span class="x">曷嗰、乃嗰、什哩人</span>（誰）；「曷嗰話嗰？」</td></tr>
    <tr><td>選擇</td><td><span class="x">曷隻、乃隻</span>（哪個）；「曷隻西瓜會甜滴子？」</td></tr>
    <tr><td>處所</td><td><span class="x">曷首、乃裡、什哩場化</span>（哪裡）；「佢去曷首？」</td></tr>
    <tr><td>數量／時間</td><td><span class="x">幾多（子）</span>（多少）／<span class="x">幾久、什哩時間、幾點</span>（多久、什麼時候、幾點）</td></tr>
    <tr><td>情狀</td><td><span class="x">啷</span>（怎麼）；「汝啷話哩？」＝你怎麼說？</td></tr>
  </table></div>

  <h3>語法小貼士：詞綴、量詞同體貌</h3>
  <div class="note teal">
    <b>名詞詞綴：</b>前綴「老」「阿」可以用喺人同部分動植物稱呼（老兄、老妹、老俵、老公、阿婆、阿叔、阿嬸）；後綴「仔」「俚」表示細小（細伢子、茶腳仔、狗崽仔），「頭」用喺方位／時間（下頭、日頭、灶頭），「佬」「婆」有時帶微微貶義（撐船佬、啞婆），「公」「牯」「婆」分動物雄雌（雞公、牛牯、狗婆）。<br>
    <b>量詞：</b>「<b>隻</b>」係萬能量詞：一隻人、一隻地方、一隻麵包、一隻話法；「把子」「子」表示數量少（斤把子肉、三張子紙、一滴滴子）。<br>
    <b>體貌：</b>完成體「動詞 + 哩／嘞／叻／嘍／咭」；進行體「動詞 + 嘚」或者「緊 + 動詞」；持續體「動詞 + 到」；經歷體「動詞 + 過」；嘗試體「動詞 + 下（子）+（看）」；反復體「動詞 + 來 + 動詞 + 去」。
  </div>
  <p class="muted">來源：贛語維基百科〈贛語嗰語法〉（2026-12-01 dump）。例句部分亦見於該條目。</p>
</section>

<section class="chapter" id="ch6">
  <div class="chnum">06</div>
  <div class="kicker">PHRASEBOOK FROM THE CORPUS</div>
  <h2>會話卡：八句由語料揀出嚟、即刻用得著嘅贛語 <a class="backtop" href="#ch6">↑</a></h2>
  <p>呢八句全部係贛語維基百科嘅原文（部分稍作截短），意思係我按上下文翻譯。記住佢哋嘅節奏同關鍵詞，試下大聲讀；遇到唔明嘅字，返去第 4 章嘅詞卡查。</p>
  <div class="quotes">${talkHtml}</div>
  <div class="note"><b>點解冇標晒全句拼音？</b>因為贛語冇一套通行到人人識嘅拼音，而且各片區口音差異好大；與其畀你一套唔可靠嘅拼法，不如先學識逐個字嘅聲調、核心詞同句型，再配合真人發音練耳。</div>
</section>

<section class="chapter" id="ch7">
  <div class="chnum">07</div>
  <div class="kicker">STUDY PLAN &amp; QUIZ</div>
  <h2>30 日自學路線圖同十題小測驗 <a class="backtop" href="#ch7">↑</a></h2>
  <div class="weeks">
    <div class="week"><div class="wk">WEEK 1</div><h4>聲調＋十個功能詞</h4><ul>
      <li>每日撳三次南昌話聲調卡，跟住哼一次 42／24／213／45／21／5／2。</li>
      <li>記熟：嗰、係、佢、拕、箇、嘚、伓、嘞、同到、冇。</li>
      <li>用粵語對照表自我測驗：見「嘅」要諗起「嗰」，「咗」諗起「嘞／哩」。</li>
    </ul></div>
    <div class="week"><div class="wk">WEEK 2</div><h4>讀三篇短條目</h4><ul>
      <li>去 gan.wikipedia.org 讀〈贛語〉〈老虎〉〈地球〉，每篇只求睇明大意。</li>
      <li>每篇抄低三個生詞，加入自己嘅生字簿。</li>
      <li>試下靠「嗰」「係」「拕」「嘞」定位句子骨幹。</li>
    </ul></div>
    <div class="week"><div class="wk">WEEK 3</div><h4>人稱＋方位＋語法</h4><ul>
      <li>練熟：我／我俚、汝／汝俚、佢／佢俚。</li>
      <li>記方位／指示：箇首（這裡）、許首（那裡）、嘚（在）、同到（和）。</li>
      <li>讀〈贛語嗰語法〉同〈贛語特徵詞〉，每篇抄低五個例句。</li>
    </ul></div>
    <div class="week"><div class="wk">WEEK 4</div><h4>聽真人口音＋輸出</h4><ul>
      <li>喺網上搵江西電視台／南昌本地嘅贛語節目或者短片聽南昌話（好多夾雜普通話）。</li>
      <li>每日用「箇隻病係病毒HIV做成」「汝喫哩啵？」等句自言自語。</li>
      <li>返去贛語維基百科，幫手改一個錯字或者補一個標點，邊做邊學。</li>
    </ul></div>
  </div>
  <h3>小測驗：十題，睇你識咗幾多</h3>
  <div class="quiz" id="quiz">
    <div class="qmeta" id="qmeta"></div>
    <div class="qq" id="qq"></div>
    <div class="opts" id="qopts"></div>
    <div class="qfb" id="qfb"></div>
    <button type="button" class="qnext" id="qnext" hidden>下一題 ▸</button>
    <button type="button" class="qrestart" id="qrestart" hidden>再測一次 ↻</button>
  </div>
</section>

<section class="chapter" id="ch8">
  <div class="chnum">08</div>
  <div class="kicker">APPENDIX</div>
  <h2>附錄：語料高頻詞表、延伸資源同注意事項 <a class="backtop" href="#ch8">↑</a></h2>
  <h3>語料高頻詞 Top 20</h3>
  <div class="tablewrap"><table class="tbl">
    <tr><th>贛語寫法</th><th>意思</th><th class="r">出現次數</th></tr>
${freqHtml}
  </table></div>
  <p class="muted">統計自贛語維基百科 2026-12-01 官方 dump 嘅 9,838 個 ns0 頁面（2,997,257 字元 wikitext）。語料質素參差、小作品同年份條目佔多數，數字只反映呢批文本，唔代表整個贛語口語。</p>
  <h3>延伸資源</h3>
  <ul>
    <li><b>贛語維基百科</b>：<a href="https://gan.wikipedia.org/" target="_blank" rel="noopener">gan.wikipedia.org</a>（本指南語料來源；入面有〈贛語〉〈南昌話〉〈贛語嗰語法〉〈贛語特徵詞〉〈贛語白話字〉等頁）</li>
    <li><b>中文維基百科</b>：<a href="https://zh.wikipedia.org/wiki/%E8%B5%A3%E8%AF%AD" target="_blank" rel="noopener">赣语</a>｜<a href="https://zh.wikipedia.org/wiki/%E5%8D%97%E6%98%8C%E8%AF%9D" target="_blank" rel="noopener">南昌话</a>（分佈、分片、聲調、音韻同詞彙資料）</li>
    <li><b>本地語料體檢報告</b>：<a href="./report.html">report.html</a>（同一位資料來源嘅詳細分析）</li>
    <li><b>原始語料</b>：<code>data/corpus.jsonl</code>、<code>data/pages.json</code>、<code>data/history_stats.json</code>（9,838 頁 wikitext、純文字、修訂統計）</li>
  </ul>
  <h3>使用限制與誠實聲明</h3>
  <ul>
    <li>本指南以<b>南昌話</b>同贛語維基百科 2026-12-01 語料為基礎；贛語各片區差異好大，實際講法要喺當地或母語者身上再核對。</li>
    <li>聲調調值取自贛語維基百科〈南昌話〉；合成音高只係音高示意，唔係真人發音，且新派／老派口音有差異。</li>
    <li>語料混雜書面中文同粵語借詞（例如「嘅」150 次），部分詞形未標準化；詞頻同例句只可以當學習參考。</li>
    <li>部分詞義同例句翻譯係編者按上下文所作，唔排除有偏差；遇到唔肯定嘅地方，請對照原文或請教母語者。</li>
  </ul>
</section>

</main>

<footer>
  <b>《贛語入門指南》</b>由 DSH 喺 2026-12-19 為你起草，寫畀講粵語、未學過贛語嘅讀者。<br>
  資料來源：<a href="https://gan.wikipedia.org/" target="_blank" rel="noopener">贛語維基百科</a>（CC BY-SA 4.0，2026-12-01 官方 dump：pages-articles 同 stub-meta-history）；中文維基百科<a href="https://zh.wikipedia.org/wiki/%E8%B5%A3%E8%AF%AD" target="_blank" rel="noopener">〈赣语〉</a>、<a href="https://zh.wikipedia.org/wiki/%E5%8D%97%E6%98%8C%E8%AF%9D" target="_blank" rel="noopener">〈南昌话〉</a>（CC BY-SA 4.0）。<br>
  本指南檔案：<code>docs/guide.html</code>；產生器 <code>scripts/build_guide.js</code>。
</footer>

<script>
window.__TONES = ${JSON.stringify(tones.map(t => ({ name: t.name, contour: t.contour, dur: t.dur })))};
window.__QUIZ = ${JSON.stringify(quiz)};
(function(){
  var actx = null;
  function playTone(i){
    var T = window.__TONES[i];
    if (!T) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      actx = actx || new AC();
      if (actx.state === 'suspended') actx.resume();
      var t0 = actx.currentTime + 0.03;
      var osc = actx.createOscillator(), g = actx.createGain();
      osc.type = 'triangle';
      var toF = function(l){ return 92 * Math.pow(2, (l - 1) * 0.22); };
      var pts = T.contour, N = 24, curve = new Float32Array(N);
      for (var k = 0; k < N; k++){
        var p = k / (N - 1), seg = p * (pts.length - 1);
        var idx = Math.min(pts.length - 2, Math.floor(seg)), f = seg - idx;
        var lv = pts[idx] + (pts[idx + 1] - pts[idx]) * f;
        curve[k] = toF(lv);
      }
      var dur = T.dur || 0.6;
      osc.frequency.setValueCurveAtTime(curve, t0, dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.16, t0 + 0.04);
      g.gain.setValueAtTime(0.16, t0 + dur * 0.72);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g); g.connect(actx.destination);
      osc.start(t0); osc.stop(t0 + dur + 0.03);
      var cards = document.querySelectorAll('.tone');
      for (var j = 0; j < cards.length; j++) cards[j].classList.remove('playing');
      var el = document.querySelector('.tone[data-i="' + i + '"]');
      if (el) el.classList.add('playing');
    } catch (e) {}
  }
  var toneEls = document.querySelectorAll('.tone');
  for (var ti = 0; ti < toneEls.length; ti++){
    (function(el){ el.addEventListener('click', function(){ playTone(Number(el.getAttribute('data-i'))); }); })(toneEls[ti]);
  }

  var cards = document.querySelectorAll('.vcard');
  function toggleCard(c){ c.classList.toggle('open'); }
  for (var ci = 0; ci < cards.length; ci++){
    (function(c){
      c.addEventListener('click', function(e){ if (e.target && e.target.closest && e.target.closest('a')) return; toggleCard(c); });
      c.addEventListener('keydown', function(e){ if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); toggleCard(c); } });
    })(cards[ci]);
  }
  var vfs = document.querySelectorAll('.vf');
  for (var vi = 0; vi < vfs.length; vi++){
    vfs[vi].addEventListener('click', function(){
      var f = this.getAttribute('data-f');
      for (var k = 0; k < vfs.length; k++) vfs[k].classList.remove('on');
      this.classList.add('on');
      for (var c2 = 0; c2 < cards.length; c2++){
        var cat = cards[c2].getAttribute('data-cat');
        cards[c2].style.display = (f === 'all' || f === cat) ? '' : 'none';
      }
    });
  }

  var Q = window.__QUIZ, qi = 0, score = 0, answered = false;
  var elMeta = document.getElementById('qmeta'), elQ = document.getElementById('qq'),
      elOpts = document.getElementById('qopts'), elFb = document.getElementById('qfb'),
      elNext = document.getElementById('qnext'), elRestart = document.getElementById('qrestart');
  function renderQ(){
    answered = false; elNext.hidden = true; elFb.textContent = '';
    var q = Q[qi];
    elMeta.textContent = '第 ' + (qi + 1) + ' / ' + Q.length + ' 題';
    elQ.textContent = q.q; elOpts.innerHTML = ''; elOpts.style.display = 'grid';
    for (var i = 0; i < q.o.length; i++){
      (function(i){
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'opt'; b.textContent = q.o[i];
        b.addEventListener('click', function(){
          if (answered) return; answered = true;
          var btns = elOpts.querySelectorAll('.opt');
          for (var j = 0; j < btns.length; j++){
            btns[j].disabled = true;
            if (j === q.a) btns[j].classList.add('good');
            if (j === i && i !== q.a) btns[j].classList.add('bad');
          }
          if (i === q.a) { score++; elFb.textContent = '✅ 啱！' + q.e; }
          else { elFb.textContent = '❌ 正確答案係「' + q.o[q.a] + '」。' + q.e; }
          if (qi < Q.length - 1) elNext.hidden = false; else showResult();
        });
        elOpts.appendChild(b);
      })(i);
    }
  }
  function showResult(){
    elMeta.textContent = '測驗完成';
    elQ.textContent = '你答啱咗 ' + score + ' / ' + Q.length + ' 題！';
    elOpts.innerHTML = ''; elOpts.style.display = 'none';
    elFb.textContent = score >= 9 ? '勁！你已經掌握贛語入門嘅核心概念，可以去 gan.wikipedia.org 讀短條目啦。' :
      score >= 6 ? '唔錯！返去第 3、4 章再溫一次聲調同核心詞，好快就上手。' :
      '唔緊要，贛語係新語言，慢慢嚟。由第 1 章重新睇一次，再試多次！';
    elNext.hidden = true; elRestart.hidden = false;
  }
  elNext.addEventListener('click', function(){ qi++; renderQ(); });
  elRestart.addEventListener('click', function(){ qi = 0; score = 0; elRestart.hidden = true; renderQ(); });
  renderQ();
})();
</script>
</body>
</html>`;
fs.mkdirSync(path.join(ROOT, 'docs'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'docs', 'guide.html'), html);
console.log('guide written', html.length, 'chars; vocab', vocab.length, 'tones', tones.length, 'quiz', quiz.length);
console.log('counts:', vocab.map(v => v.term + ':' + v.n).join(' '));
