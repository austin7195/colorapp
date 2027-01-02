// 前 10 個固定在主頁（3 歲認得出來的），其餘從「新增顏色」加入
const COLORS = [['紅','#E5231B','#fff'],['橘','#F57C00','#141414'],['黃','#FFD600','#141414'],['綠','#2E7D32','#fff'],['藍','#1565C0','#fff'],['紫','#7B1FA2','#fff'],['粉紅','#F48FB1','#141414'],['咖啡','#795548','#fff'],['黑','#141414','#fff'],['白','#FFFFFF','#141414'],['灰','#9E9E9E','#141414'],['深紅','#8E1218','#fff'],['淺紅','#FF8A80','#141414'],['深橘','#C75100','#fff'],['淺橘','#FFCC80','#141414'],['深黃','#E0A800','#141414'],['淺黃','#FFF59D','#141414'],['深綠','#0B4D1C','#fff'],['淺綠','#A5D6A7','#141414'],['深藍','#0D1B6F','#fff'],['淺藍','#90CAF9','#141414'],['深紫','#4A0E63','#fff'],['淺紫','#C9A6E4','#141414'],['深咖啡','#4E342E','#fff'],['淺咖啡','#BC8F6F','#141414'],['深灰','#52565A','#fff'],['淺灰','#D0D3D6','#141414']];
const BASE = 11, MAX_EXTRA = 10;
// 每個顏色內建三樣，全部不重複
const ITEMS = {};
for (const [n, list] of Object.entries({
  '紅': '蘋果,草莓,消防車', '橘': '橘子,貓咪,南瓜', '黃': '香蕉,小雞,向日葵', '綠': '小黃瓜,青蛙,葉子',
  '藍': '鯨魚,汽車,書包', '紫': '葡萄,茄子,章魚', '粉紅': '小豬,櫻花,紅鶴', '咖啡': '小熊,巧克力,松果',
  '黑': '輪胎,企鵝,帽子', '白': '兔子,雲朵,牛奶', '灰': '大象,老鼠,無尾熊', ...SHADE_ITEMS
})) ITEMS[n] = list.split(',');
const art = (n, i) => {
  const name = ITEMS[n][i] || ITEMS[n][0];
  if (SHADES[name]) return '<img src="data:image/svg+xml,' + encodeURIComponent(SHADES[name]) + '" alt="">';
  return name === '香蕉' ? '<img src="banana.svg" alt="">' : '<img src="data:image/svg+xml,' + encodeURIComponent(ART[name]) + '" alt="">';
};
const $ = id => document.getElementById(id);
const cfg = { mode: 'color', src: 'rec', sec: 5, rep: 3, rate: 0.8, tail: 1.5, gap: 2, showName: true, random: false, names: {}, items: {}, on: ['紅','黃','藍','綠'], cur: '紅' };
try { Object.assign(cfg, JSON.parse(localStorage.getItem('colorCfg')) || {}); } catch (e) {}
// 舊版設定沒有 extra：原本有勾或改過圖片的天藍、灰繼續留在主頁
if (!cfg.extra) cfg.extra = ['天藍'].filter(n => cfg.on.includes(n) || cfg.items[n] || cfg.names[n]);
const shown = n => COLORS.findIndex(c => c[0] === n) < BASE || cfg.extra.includes(n);
if (!shown(cfg.cur)) cfg.cur = '紅';
const save = () => { try { localStorage.setItem('colorCfg', JSON.stringify(cfg)); } catch (e) {} };
const say = t => { $('msg').textContent = t; };
const isItem = () => cfg.mode === 'item';
// 每個顏色有一串「圖片＋名稱」；id 'd' 是內建的那一個
// 內建項目的 id：d、d1、d2
const builtin = (n, i = 0) => ({ id: i ? 'd' + i : 'd', name: ITEMS[n][i] });
const isBuiltin = it => it.id[0] === 'd';
// 已經拿掉的顏色（天藍、藍綠…）從舊設定清掉
{ const known = n => COLORS.some(c => c[0] === n); cfg.extra = cfg.extra.filter(known); cfg.on = cfg.on.filter(known); if (!known(cfg.cur)) cfg.cur = '紅'; }
// 沒有內建東西的顏色，舊清單裡的內建項目拿掉
for (const n in cfg.items) if (!ITEMS[n]) cfg.items[n] = cfg.items[n].filter(x => x.id[0] !== 'd');
// 內建項目的名稱跟著現在的圖走
for (const n in cfg.items) if (ITEMS[n]) for (const x of cfg.items[n]) if (isBuiltin(x)) x.name = ITEMS[n][+x.id.slice(1)];
// 改過清單的顏色，補上新增的兩樣內建（只補一次）
if (cfg.ver !== 2) {
  for (const n in cfg.items) if (ITEMS[n]) for (const i of [1, 2]) if (cfg.items[n].length < 6 && !cfg.items[n].some(x => x.id === 'd' + i)) cfg.items[n].push(builtin(n, i));
  cfg.ver = 2; save();
}
const NONE = { id: '', name: '' }; // 新增的顏色還沒放圖片
function itemsOf(n) {
  if (cfg.items[n]) return cfg.items[n];
  // 舊版只有一張：有換過圖片或名稱就沿用
  const name = (cfg.names[n] || '').trim(), own = recs['pic:' + n];
  if (!ITEMS[n]) return name || own ? [{ id: '0', name, pic: own ? 'pic:' + n : null }] : [];
  return [name || own ? { id: '0', name: name || ITEMS[n][0], pic: own ? 'pic:' + n : null } : builtin(n), builtin(n, 1), builtin(n, 2)];
}
const edit = n => cfg.items[n] || (cfg.items[n] = itemsOf(n));
const chosen = {}; // 每個顏色目前選的（播放時抽到的，或設定頁點的）
const current = n => itemsOf(n).find(x => x.id === chosen[n]) || itemsOf(n)[0] || NONE;
const itemName = (n, it = current(n)) => it.name.trim();
const phrase = (n, it) => n + '色' + (isItem() && itemName(n, it) ? '的' + itemName(n, it) : '');
// 兩個模式的錄音分開存；每個名稱各有自己的錄音
// 舊版黑色第一樣是貓咪，它的錄音不能套到輪胎上
const FIRST = { '黑': '貓咪' };
const recKey = (n, it) => !isItem() || !itemName(n, it) ? n : ITEMS[n] && itemName(n, it) === (FIRST[n] || ITEMS[n][0]) ? 'item:' + n : 'item:' + n + ':' + itemName(n, it);
// 自己選的圖片和錄音放在同一個資料庫，只存在這台裝置
const pic = (n, it = current(n)) => {
  const own = it.pic && recs[it.pic];
  if (own) return '<img class="' + (own.cut ? 'cut' : 'photo') + '" src="' + own.url + '" alt="">';
  return it.id ? art(n, +it.id.slice(1)) : '';
};
// 錄音存在 IndexedDB
const recs = {};
const db = new Promise((ok, no) => { const r = indexedDB.open('colorApp', 1); r.onupgradeneeded = () => r.result.createObjectStore('rec'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
db.then(d => { d.transaction('rec').objectStore('rec').openCursor().onsuccess = e => { const c = e.target.result; if (c) { recs[c.key] = c.value; c.continue(); } else render(); }; }).catch(() => say('這個瀏覽器無法保存錄音'));
async function drop(key) {
  delete recs[key];
  const d = await db;
  await new Promise((ok, no) => { const t = d.transaction('rec', 'readwrite'); t.objectStore('rec').delete(key); t.oncomplete = ok; t.onerror = () => no(t.error); });
}
// 縮小圖片；四個角是黑的就把外圍黑底去掉
async function readPicture(file) {
  const src = URL.createObjectURL(file);
  try {
    const img = new Image(); img.src = src; await img.decode();
    const s = Math.min(1, 900 / Math.max(img.width, img.height));
    const c = document.createElement('canvas'), w = c.width = Math.round(img.width * s), h = c.height = Math.round(img.height * s);
    const g = c.getContext('2d'); g.drawImage(img, 0, 0, w, h);
    const im = g.getImageData(0, 0, w, h), d = im.data;
    const dark = i => d[i * 4 + 3] > 0 && Math.max(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]) < 45;
    // 本來就有透明背景的 PNG：保留透明（放在白色圓底上就是白的）
    let clear = 0;
    for (let i = 0; i < w * h; i++) if (d[i * 4 + 3] < 250) clear++;
    if (clear <= w * h * 0.005) {
      if (![0, w - 1, w * (h - 1), w * h - 1].every(dark)) return { url: c.toDataURL('image/jpeg', 0.9), cut: false };
      const todo = [], seen = new Uint8Array(w * h);
      const visit = i => { if (!seen[i] && dark(i)) { seen[i] = 1; todo.push(i); } };
      for (let x = 0; x < w; x++) { visit(x); visit(w * (h - 1) + x); }
      for (let y = 0; y < h; y++) { visit(w * y); visit(w * y + w - 1); }
      while (todo.length) {
        const i = todo.pop(), x = i % w; d[i * 4 + 3] = 0;
        if (x > 0) visit(i - 1); if (x < w - 1) visit(i + 1); if (i >= w) visit(i - w); if (i < w * (h - 1)) visit(i + w);
      }
    }
    let x0 = w, y0 = h, x1 = 0, y1 = 0, n = 0;
    for (let i = 0; i < w * h; i++) if (d[i * 4 + 3]) { const x = i % w, y = (i - x) / w; n++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    if (n < w * h * 0.03) { g.clearRect(0, 0, w, h); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(img, 0, 0, w, h); return { url: c.toDataURL('image/jpeg', 0.9), cut: false }; }
    g.putImageData(im, 0, 0);
    const o = document.createElement('canvas'); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1;
    o.getContext('2d').drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height);
    return { url: o.toDataURL('image/png'), cut: true };
  } finally { URL.revokeObjectURL(src); }
}
async function store(name, buf) {
  recs[name] = buf;
  const d = await db;
  await new Promise((ok, no) => { const t = d.transaction('rec', 'readwrite'); t.objectStore('rec').put(buf, name); t.oncomplete = ok; t.onerror = () => no(t.error); });
}

let ac, node, run = 0, wake;
function unlock() {
  ac = ac || new (window.AudioContext || window.webkitAudioContext)();
  if (ac.state !== 'running') ac.resume();
}
function stopSound() {
  if (node) { try { node.stop(); } catch (e) {} node = null; }
  if (window.speechSynthesis) speechSynthesis.cancel();
}
const wait = ms => new Promise(r => setTimeout(r, ms));
const cache = new Map();
const ZH = /[\u3400-\u9fff]/;
// 按鈕文字：配東西時，打的名稱放第二行
const label = (head, n) => head + '：' + n + '色' + (isItem() && itemName(n) ? '的\n[' + itemName(n) + ']' : '');
async function speak(name) {
  const rec = cfg.src === 'rec' && recs[recKey(name)];
  if (rec) {
    const key = [recKey(name), cfg.rate, cfg.tail, rec.stamp].join('|');
    if (!cache.has(key)) {
      const out = shapeVoice(rec.data, rec.sr, cfg.rate, cfg.tail);
      const b = ac.createBuffer(1, Math.max(1, out.length), rec.sr);
      b.getChannelData(0).set(out);
      cache.set(key, b);
    }
    const s = ac.createBufferSource(); s.buffer = cache.get(key); s.connect(ac.destination); node = s;
    await new Promise(ok => { s.onended = ok; s.start(); setTimeout(ok, s.buffer.duration * 1000 + 500); });
  } else if (window.speechSynthesis) {
    // 中文交給中文語音、英文單字交給英文語音；夾在中文裡的單一字母（哆啦A夢）跟著中文一起唸
    // NFKC：全形英文字母先轉成半形
    const parts = phrase(name).normalize('NFKC').split(ZH.test(phrase(name)) ? /([A-Za-z]{2,}[A-Za-z0-9 .'’-]*)/ : /^$/).filter(t => t.trim());
    const voices = speechSynthesis.getVoices();
    await new Promise(ok => {
      parts.forEach((text, i) => {
        const en = !ZH.test(text) && /[A-Za-z]/.test(text), u = new SpeechSynthesisUtterance(text);
        // 大寫的字有些語音會一個字母一個字母拼，兩個字母以上一律轉小寫；太慢的英文會糊掉
        if (en) u.text = text.replace(/[A-Za-z]{2,}/g, w => w.toLowerCase());
        u.lang = en ? 'en-US' : 'zh-TW'; u.rate = en ? Math.max(cfg.rate, 0.7) : cfg.rate;
        const local = voices.filter(v => v.localService && (en ? /en[-_]US/i : /zh[-_]TW/i).test(v.lang));
        // 英文只指定確定正常的語音（iPad 清單裡有很多怪聲效果音），找不到就用系統預設
        const v = en ? local.find(v => /Samantha|Ava|Allison|Google|English/i.test(v.name) && !/Eloquence|eloquence/.test(v.voiceURI)) : local[0];
        if (v) u.voice = v;
        if (i === parts.length - 1) u.onend = u.onerror = ok;
        speechSynthesis.speak(u);
      });
      setTimeout(ok, 12000);
    });
  }
}

// 左邊欄位跟著目前選的顏色；淺色的框線和字要加深才看得清楚
const PORTRAIT = matchMedia('(max-width:799px) and (orientation:portrait), (orientation:landscape) and (max-height:500px)');
PORTRAIT.addEventListener('change', () => render());
function theme() {
  const [, bg, fg] = COLORS.find(c => c[0] === cfg.cur);
  let rgb = [1, 3, 5].map(i => parseInt(bg.slice(i, i + 2), 16));
  const lum = c => c.map(v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  while (1.05 / (lum(rgb) + 0.05) < 4.5) rgb = rgb.map(v => Math.floor(v * 0.93));
  const s = document.querySelector('#set .col').style;
  s.setProperty('--c', cfg.cur === '白' ? '#E0E0E0' : bg); // 白色選取時用淺灰才分得出來
   s.setProperty('--cf', fg); s.setProperty('--ck', 'rgb(' + rgb + ')');
}
function render() {
  theme();
  $('modeColor').setAttribute('aria-pressed', !isItem());
  $('modeItem').setAttribute('aria-pressed', isItem());
  $('own').hidden = !isItem();
  $('ownTitle').textContent = cfg.cur + '色配的東西（' + itemsOf(cfg.cur).length + ' 個）';
  $('srcRec').setAttribute('aria-pressed', cfg.src === 'rec');
  $('srcSys').setAttribute('aria-pressed', cfg.src === 'sys');
  $('sec').value = cfg.sec; $('secV').textContent = cfg.sec + ' 秒';
  $('repV').textContent = cfg.rep + ' 次';
  $('rate').value = cfg.rate; $('rateV').textContent = (+cfg.rate).toFixed(1) + ' 倍';
  $('tail').value = cfg.tail; $('tailV').textContent = (+cfg.tail).toFixed(1) + ' 秒';
  $('gap').value = cfg.gap; $('gapV').textContent = (+cfg.gap).toFixed(1) + ' 秒';
  $('showName').checked = cfg.showName; $('random').checked = cfg.random;
  if (!recorder) $('rec').textContent = label(recs[recKey(cfg.cur)] ? '重新錄音' : '錄音', cfg.cur);
  $('test').textContent = label('試聽', cfg.cur);
  $('colors').classList.toggle('many', cfg.extra.length > (PORTRAIT.matches ? 0 : 5)); // 手機只要超過兩排就縮小 // 超過三排就縮小一點
  [...$('colors').querySelectorAll('button:not(#addColor)')].forEach((b, i) => {
    const n = COLORS[i][0];
    b.hidden = !shown(n);
    b.setAttribute('aria-pressed', cfg.on.includes(n));
    b.classList.toggle('cur', cfg.cur === n);
    b.querySelector('.pic').innerHTML = isItem() ? pic(n) : '';
    b.querySelector('.dot').textContent = recs[recKey(n)] ? '●' : '';
  });
}

let recorder = null;
$('rec').onclick = async () => {
  unlock(); stopSound();
  if (recorder) { if (recorder.state === 'recording') recorder.stop(); return; }
  const name = cfg.cur, key = recKey(name), text = phrase(name);
  let stream;
  recorder = { state: 'starting' };
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    recorder = new MediaRecorder(stream);
  } catch (e) { recorder = null; stream && stream.getTracks().forEach(t => t.stop()); say('無法使用麥克風，請允許麥克風權限'); return; }
  const chunks = [];
  recorder.ondataavailable = e => chunks.push(e.data);
  const r = recorder, limit = setTimeout(() => r.state === 'recording' && r.stop(), 6000);
  recorder.onstop = async () => {
    clearTimeout(limit); stream.getTracks().forEach(t => t.stop());
    recorder = null; $('rec').classList.remove('on');
    try {
      const raw = await new Blob(chunks).arrayBuffer();
      const a = await new Promise((ok, no) => ac.decodeAudioData(raw, ok, no));
      const data = new Float32Array(a.getChannelData(0));
      if (!shapeVoice(data, a.sampleRate, 1, 0).length) say('沒有聽到聲音，請再錄一次');
      else { await store(key, { data, sr: a.sampleRate, stamp: Date.now() }); say(text + ' 已錄好'); }
    } catch (e) { say('錄音處理失敗，請再試一次'); }
    render();
  };
  recorder.start(); say('錄音中，唸完再按一次停止');
  $('rec').classList.add('on'); $('rec').textContent = label('停止錄音', name);
};

COLORS.forEach(([n, bg, fg]) => {
  const b = document.createElement('button');
  b.style.background = bg; b.style.color = fg;
  if (n === '白') b.style.outline = '2px solid #141414';
  b.innerHTML = '<span class="pic"></span>' + n + '<span class="dot"></span>';
  b.onclick = () => {
    if (!cfg.on.includes(n)) cfg.on.push(n);
    else if (cfg.cur === n) cfg.on = cfg.on.filter(x => x !== n);
    cfg.cur = n; save(); render();
  };
  $('colors').appendChild(b);
});
{ const b = document.createElement('button'); b.id = 'addColor'; b.textContent = '進階版\n深淺色'; $('colors').insertBefore(b, $('colors').children[11] || null); }
for (const [id, m] of [['modeColor', 'color'], ['modeItem', 'item']]) $(id).onclick = () => {
  if (recorder) return;
  stopSound(); cfg.mode = m; say(''); save(); render();
};
$('srcRec').onclick = () => { cfg.src = 'rec'; save(); render(); };
$('srcSys').onclick = () => { cfg.src = 'sys'; save(); render(); };
for (const k of ['sec', 'rate', 'tail', 'gap']) $(k).oninput = e => { cfg[k] = +e.target.value; save(); render(); };
for (const k of ['showName', 'random']) $(k).onchange = e => { cfg[k] = e.target.checked; save(); };
const MAX = 6;
const missing = n => !ITEMS[n] ? -1 : [0, 1, 2].find(i => !itemsOf(n).some(x => x.id === builtin(n, i).id)) ?? -1;
function renderList() {
  const n = cfg.cur, list = itemsOf(n);
  $('editTitle').textContent = n + '色配的東西（' + list.length + ' 個）';
  $('list').textContent = '';
  for (const it of list) {
    const row = document.createElement('div');
    row.className = 'item-row' + (current(n).id === it.id ? ' sel' : '');
    row.innerHTML = '<span class="thumb">' + pic(n, it) + '</span><span class="mid"><input type="text" maxlength="20" autocomplete="off" aria-label="名稱" placeholder="打名稱"><small></small></span><button class="del">刪除</button>';
    const input = row.querySelector('input'), del = row.querySelector('.del');
    input.value = it.name; input.readOnly = isBuiltin(it);
    row.querySelector('small').textContent = isBuiltin(it) ? '內建' : '你的圖片';
    row.onclick = () => {
      chosen[n] = it.id;
      [...$('list').children].forEach(r => r.classList.toggle('sel', r === row));
      render();
    };
    input.oninput = () => { edit(n).find(x => x.id === it.id).name = input.value; save(); render(); };
    input.onkeydown = e => { if (e.key === 'Enter') input.blur(); };
    del.disabled = !!ITEMS[n] && list.length < 2;
    del.onclick = async e => {
      e.stopPropagation();
      if (!confirm('刪除「' + (it.name || '未命名') + '」？')) return;
      cfg.items[n] = edit(n).filter(x => x.id !== it.id); save();
      if (it.pic) await drop(it.pic);
      renderList(); render();
    };
    $('list').appendChild(row);
  }
  $('add').disabled = list.length >= MAX;
  $('add').textContent = list.length >= MAX ? '最多 ' + MAX + ' 個' : '＋ 新增圖片和名稱';
  const gone = missing(n);
  $('addBuiltin').hidden = gone < 0 || list.length >= MAX;
  $('addBuiltin').textContent = gone < 0 ? '' : '加回內建的' + ITEMS[n][gone];
}
$('edit').onclick = () => { if (recorder) return; $('picMsg').textContent = ''; $('editor').hidden = false; renderList(); };
$('done').onclick = () => { $('editor').hidden = true; render(); };
$('add').onclick = () => $('file').click();
$('file').onchange = async e => {
  const f = e.target.files[0], n = cfg.cur;
  e.target.value = '';
  if (!f) return;
  const id = Date.now().toString(36), key = 'pic:' + n + ':' + id;
  try { await store(key, await readPicture(f)); } catch (err) { delete recs[key]; $('picMsg').textContent = '這張圖片無法使用，請換一張'; return; }
  edit(n).push({ id, name: '', pic: key }); chosen[n] = id; save();
  $('picMsg').textContent = '已新增，請打名稱'; renderList(); render();
  $('list').lastElementChild.querySelector('input').focus();
};
$('addBuiltin').onclick = () => { const n = cfg.cur; const i = missing(n); if (i < 0) return; edit(n).splice(i, 0, builtin(n, i)); save(); renderList(); render(); };
$('minus').onclick = () => { cfg.rep = Math.max(1, cfg.rep - 1); save(); render(); };
$('plus').onclick = () => { cfg.rep = Math.min(10, cfg.rep + 1); save(); render(); };
$('test').onclick = () => { unlock(); stopSound(); if (cfg.src === 'rec' && !recs[recKey(cfg.cur)]) say('這個顏色還沒錄音，先用系統語音'); speak(cfg.cur); };

async function keepAwake() { try { wake = await navigator.wakeLock.request('screen'); } catch (e) {} }
let list = [], cur = 0, paused = false;
function setPaused(p) {
  paused = p;
  $('icon').setAttribute('d', p ? 'M7 4l14 8-14 8z' : 'M6 4h4v16H6zM14 4h4v16h-4z');
  $('pause').setAttribute('aria-label', (p ? '繼續' : '暫停') + '，按住 3 秒回設定');
}
// 照順序：同一個顏色第一輪第一張，下一輪才換下一張；隨機：抽一張跟上次不同的
const turns = {};
function pick(n) {
  const list = itemsOf(n);
  if (!list.length) return;
  if (cfg.random) {
    const others = list.filter(x => x.id !== chosen[n]), from = others.length ? others : list;
    chosen[n] = from[Math.floor(Math.random() * from.length)].id;
  } else {
    turns[n] = turns[n] === undefined ? 0 : turns[n] + 1;
    chosen[n] = list[turns[n] % list.length].id;
  }
}
async function loop(resume) {
  const my = ++run;
  while (my === run) {
    const [n, bg, fg] = list[cur];
    if (isItem() && !resume) pick(n);
    resume = false;
    $('play').style.background = bg; $('name').style.color = fg;
    $('name').textContent = cfg.showName ? phrase(n) : '';
    $('name').style.setProperty('--n', phrase(n).length);
    $('pic').innerHTML = isItem() ? pic(n) : '';
    $('play').classList.toggle('item', !!$('pic').innerHTML);
    const t0 = performance.now();
    await wait(300);
    for (let k = 0; k < cfg.rep && my === run; k++) { await speak(n); if (my === run) await wait(cfg.gap * 1000); }
    const left = cfg.sec * 1000 - (performance.now() - t0);
    if (left > 0 && my === run) await wait(left);
    if (my === run && list.length > 1) cur = (cur + 1 + (cfg.random ? Math.floor(Math.random() * (list.length - 1)) : 0)) % list.length;
  }
}
$('start').onclick = () => {
  list = COLORS.filter(c => cfg.on.includes(c[0]) && shown(c[0]));
  if (!list.length) { say('請至少選一個顏色'); alert('請至少選一個顏色'); return; }
  if (recorder) return;
  unlock(); stopSound(); cache.clear();
    $('play').style.display = 'block'; $('set').style.display = 'none';
  keepAwake();
  cur = cfg.random ? Math.floor(Math.random() * list.length) : 0;
  for (const k in chosen) delete chosen[k];
  for (const k in turns) delete turns[k];
  setPaused(false); loop();
};
function exit() {
  run++; stopSound(); save();
  if (wake) wake.release().catch(() => {});
  // 整頁重新載入回設定：iPad 上切回原頁面後會點不動
  try { sessionStorage.setItem('noSplash', '1'); } catch (e) {}
  location.reload();
}
// 點一下：暫停／繼續（繼續時從目前顏色重新唸）；按住 3 秒再放開：回設定
// 手指離開後才切換畫面，避免 iPad 在按住途中把按鈕藏掉而讓觸控卡住
let hold = 0, ready = false;
const ring = p => $('pause').style.setProperty('--p', p + '%');
function endHold() { cancelAnimationFrame(hold); hold = 0; ring(0); }
function toggle() { unlock(); setPaused(!paused); if (paused) { run++; stopSound(); } else loop(true); }
function release() {
  if (!ready) return false;
  ready = false; ring(0);
  setTimeout(exit, 80);
  return true;
}
$('pause').onpointerdown = () => {
  endHold(); ready = false;
  const t0 = performance.now();
  const step = () => {
    const p = (performance.now() - t0) / 3000;
    if (p >= 1) { hold = 0; ready = true; ring(100); $('icon').setAttribute('d', 'M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z'); return; }
    ring(p * 100);
    hold = requestAnimationFrame(step);
  };
  step();
};
$('pause').onpointerup = () => { if (release() || !hold) return; endHold(); toggle(); };
$('pause').onpointercancel = $('pause').onpointerleave = () => { if (!release()) endHold(); };
$('pause').onclick = e => { if (e.detail === 0) toggle(); }; // 鍵盤操作
// 關掉 iPad 的兩指縮放（點兩下放大由 CSS touch-action 關掉）
document.addEventListener('gesturestart', e => e.preventDefault());
function renderPicker() {
  $('swatches').textContent = '';
  for (const [n, bg, fg] of COLORS.slice(BASE)) {
    const b = document.createElement('button'), added = cfg.extra.includes(n);
    b.textContent = (added ? '✓ ' : '') + n;
    b.style.background = bg; b.style.color = fg; b.style.borderColor = added ? '#141414' : bg;
    b.setAttribute('aria-pressed', added);
    b.disabled = !added && cfg.extra.length >= MAX_EXTRA;
    b.onclick = () => {
      if (added) {
        cfg.extra = cfg.extra.filter(x => x !== n); cfg.on = cfg.on.filter(x => x !== n);
        if (cfg.cur === n) cfg.cur = '紅';
      } else {
        cfg.extra.push(n); if (!cfg.on.includes(n)) cfg.on.push(n);
        cfg.cur = n;
      }
      save(); renderPicker(); render();
    };
    $('swatches').appendChild(b);
  }
  $('pickCount').textContent = '已新增 ' + cfg.extra.length + ' 個（最多 ' + MAX_EXTRA + ' 個）';
}
$('addColor').onclick = () => { if (recorder) return; stopSound(); $('picker').hidden = false; renderPicker(); };
$('closePicker').onclick = () => { $('picker').hidden = true; render(); };
$('play').oncontextmenu = e => e.preventDefault();
document.addEventListener('visibilitychange', () => { if (!document.hidden && $('play').style.display === 'block') { unlock(); keepAwake(); } });
render();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

// 主頁標題旁的圖案（平板才顯示）和開發者名稱
{
  const p = (n, i, side) => '<span class="hp ' + side + '">' + art(n, i) + '</span>';
  document.querySelector('#set h1').insertAdjacentHTML('beforeend', p('紅', 0, 'hl') + p('黃', 0, 'hl') + p('綠', 1, 'hr') + p('藍', 0, 'hr') + '<small class="dev">開發者 王新宇</small>');
}
// 啟動畫面：只在打開 APP 時出現（播放完回設定不出現），點一下跳過
{
  let skip = false;
  try { skip = !!sessionStorage.getItem('noSplash'); sessionStorage.removeItem('noSplash'); } catch (e) {}
  if (!skip) {
    const d = document.createElement('div');
    d.id = 'splash';
    d.innerHTML = '<div class="t"><b>認</b><b>識</b><b>顏</b><b>色</b></div><div class="p">' + [['紅', 0], ['黃', 0], ['綠', 1], ['藍', 0]].map(([n, i]) => '<span>' + art(n, i) + '</span>').join('') + '</div>';
    document.body.appendChild(d);
    const fade = () => { d.classList.add('out'); setTimeout(() => d.remove(), 600); };
    const timer = setTimeout(fade, 2800);
    d.onclick = () => { clearTimeout(timer); d.remove(); };
  }
}
