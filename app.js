const COLORS = [['紅','#E5231B','#fff'],['橘','#F57C00','#141414'],['黃','#FFD600','#141414'],['綠','#2E7D32','#fff'],['藍','#1565C0','#fff'],['天藍','#6EC6F5','#141414'],['紫','#7B1FA2','#fff'],['粉紅','#F48FB1','#141414'],['咖啡','#795548','#fff'],['灰','#9E9E9E','#141414'],['黑','#141414','#fff'],['白','#FFFFFF','#141414']];
const ITEMS = { '紅':['蘋果','🍎'], '橘':['橘子','🍊'], '黃':['香蕉',''], '綠':['小黃瓜','🥒'], '藍':['鯨魚','🐳'], '天藍':['水滴','💧'], '紫':['葡萄','🍇'], '粉紅':['小豬','🐷'], '咖啡':['小熊','🐻'], '灰':['大象','🐘'], '黑':['貓咪','🐈‍⬛'], '白':['兔子','🐇'] };
const $ = id => document.getElementById(id);
const cfg = { mode: 'color', src: 'rec', sec: 5, rep: 3, rate: 0.8, tail: 1.5, gap: 2, showName: true, random: false, on: ['紅','黃','藍','綠'], cur: '紅' };
try { Object.assign(cfg, JSON.parse(localStorage.getItem('colorCfg')) || {}); } catch (e) {}
const save = () => { try { localStorage.setItem('colorCfg', JSON.stringify(cfg)); } catch (e) {} };
const say = t => { $('msg').textContent = t; };
const isItem = () => cfg.mode === 'item';
const phrase = n => n + '色' + (isItem() ? '的' + ITEMS[n][0] : '');
const recKey = n => isItem() ? 'item:' + n : n; // 兩個模式的錄音分開存
const pic = n => ITEMS[n][1] || '<img src="banana.svg" alt="">';

// 錄音存在 IndexedDB
const recs = {};
const db = new Promise((ok, no) => { const r = indexedDB.open('colorApp', 1); r.onupgradeneeded = () => r.result.createObjectStore('rec'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
db.then(d => { d.transaction('rec').objectStore('rec').openCursor().onsuccess = e => { const c = e.target.result; if (c) { recs[c.key] = c.value; c.continue(); } else render(); }; }).catch(() => say('這個瀏覽器無法保存錄音'));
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
    await new Promise(ok => {
      const u = new SpeechSynthesisUtterance(phrase(name));
      u.lang = 'zh-TW'; u.rate = cfg.rate;
      const v = speechSynthesis.getVoices().find(v => /zh[-_]TW/i.test(v.lang) && v.localService);
      if (v) u.voice = v;
      u.onend = u.onerror = ok; setTimeout(ok, 12000);
      speechSynthesis.speak(u);
    });
  }
}

function render() {
  $('modeColor').setAttribute('aria-pressed', !isItem());
  $('modeItem').setAttribute('aria-pressed', isItem());
  $('srcRec').setAttribute('aria-pressed', cfg.src === 'rec');
  $('srcSys').setAttribute('aria-pressed', cfg.src === 'sys');
  $('sec').value = cfg.sec; $('secV').textContent = cfg.sec + ' 秒';
  $('repV').textContent = cfg.rep + ' 次';
  $('rate').value = cfg.rate; $('rateV').textContent = (+cfg.rate).toFixed(1) + ' 倍';
  $('tail').value = cfg.tail; $('tailV').textContent = (+cfg.tail).toFixed(1) + ' 秒';
  $('gap').value = cfg.gap; $('gapV').textContent = (+cfg.gap).toFixed(1) + ' 秒';
  $('showName').checked = cfg.showName; $('random').checked = cfg.random;
  if (!recorder) $('rec').textContent = (recs[recKey(cfg.cur)] ? '重新錄音：' : '錄音：') + phrase(cfg.cur);
  $('test').textContent = '試聽「' + phrase(cfg.cur) + '」';
  [...$('colors').children].forEach((b, i) => {
    const n = COLORS[i][0];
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
  $('rec').classList.add('on'); $('rec').textContent = '停止錄音：' + text;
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
for (const [id, m] of [['modeColor', 'color'], ['modeItem', 'item']]) $(id).onclick = () => {
  if (recorder) return;
  stopSound(); cfg.mode = m; say(''); save(); render();
};
$('srcRec').onclick = () => { cfg.src = 'rec'; save(); render(); };
$('srcSys').onclick = () => { cfg.src = 'sys'; save(); render(); };
for (const k of ['sec', 'rate', 'tail', 'gap']) $(k).oninput = e => { cfg[k] = +e.target.value; save(); render(); };
for (const k of ['showName', 'random']) $(k).onchange = e => { cfg[k] = e.target.checked; save(); };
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
async function loop() {
  const my = ++run;
  while (my === run) {
    const [n, bg, fg] = list[cur];
    $('play').style.background = bg; $('name').style.color = fg;
    $('name').textContent = cfg.showName ? phrase(n) : '';
    $('pic').innerHTML = isItem() ? pic(n) : '';
    const t0 = performance.now();
    await wait(300);
    for (let k = 0; k < cfg.rep && my === run; k++) { await speak(n); if (my === run) await wait(cfg.gap * 1000); }
    const left = cfg.sec * 1000 - (performance.now() - t0);
    if (left > 0 && my === run) await wait(left);
    if (my === run && list.length > 1) cur = (cur + 1 + (cfg.random ? Math.floor(Math.random() * (list.length - 1)) : 0)) % list.length;
  }
}
$('start').onclick = () => {
  list = COLORS.filter(c => cfg.on.includes(c[0]));
  if (!list.length) { say('請至少選一個顏色'); alert('請至少選一個顏色'); return; }
  if (recorder) return;
  unlock(); stopSound(); cache.clear();
  $('play').classList.toggle('item', isItem());
  $('play').style.display = 'block'; $('set').style.display = 'none';
  keepAwake();
  cur = cfg.random ? Math.floor(Math.random() * list.length) : 0;
  setPaused(false); loop();
};
function exit() {
  run++; stopSound();
  $('play').style.display = 'none'; $('set').style.display = '';
  if (wake) { wake.release().catch(() => {}); wake = null; }
}
// 點一下：暫停／繼續（繼續時從目前顏色重新唸）；按住 3 秒：回設定
let hold = 0;
const ring = p => $('pause').style.setProperty('--p', p + '%');
function endHold() { cancelAnimationFrame(hold); hold = 0; ring(0); }
function toggle() { unlock(); setPaused(!paused); if (paused) { run++; stopSound(); } else loop(); }
$('pause').onpointerdown = () => {
  endHold();
  const t0 = performance.now();
  const step = () => {
    const p = (performance.now() - t0) / 3000;
    if (p >= 1) { endHold(); return exit(); }
    ring(p * 100);
    hold = requestAnimationFrame(step);
  };
  step();
};
$('pause').onpointerup = () => { if (!hold) return; endHold(); toggle(); };
$('pause').onpointercancel = $('pause').onpointerleave = endHold;
$('pause').onclick = e => { if (e.detail === 0) toggle(); }; // 鍵盤操作
$('play').oncontextmenu = e => e.preventDefault();
document.addEventListener('visibilitychange', () => { if (!document.hidden && $('play').style.display === 'block') { unlock(); keepAwake(); } });
render();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
