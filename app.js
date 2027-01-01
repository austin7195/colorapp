const COLORS = [['紅','#E5231B','#fff'],['橘','#F57C00','#141414'],['黃','#FFD600','#141414'],['綠','#2E7D32','#fff'],['藍','#1565C0','#fff'],['天藍','#6EC6F5','#141414'],['紫','#7B1FA2','#fff'],['粉紅','#F48FB1','#141414'],['咖啡','#795548','#fff'],['灰','#9E9E9E','#141414'],['黑','#141414','#fff'],['白','#FFFFFF','#141414']];
const $ = id => document.getElementById(id);
const cfg = { src: 'rec', sec: 5, rep: 3, rate: 0.8, tail: 1.5, showName: true, random: false, on: ['紅','黃','藍','綠'], cur: '紅' };
try { Object.assign(cfg, JSON.parse(localStorage.getItem('colorCfg')) || {}); } catch (e) {}
const save = () => { try { localStorage.setItem('colorCfg', JSON.stringify(cfg)); } catch (e) {} };
const say = t => { $('msg').textContent = t; };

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
  const rec = cfg.src === 'rec' && recs[name];
  if (rec) {
    const key = [name, cfg.rate, cfg.tail, rec.stamp].join('|');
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
      const u = new SpeechSynthesisUtterance(name + '色');
      u.lang = 'zh-TW'; u.rate = cfg.rate;
      const v = speechSynthesis.getVoices().find(v => /zh[-_]TW/i.test(v.lang) && v.localService);
      if (v) u.voice = v;
      u.onend = u.onerror = ok; setTimeout(ok, 6000);
      speechSynthesis.speak(u);
    });
  }
}

function render() {
  $('srcRec').setAttribute('aria-pressed', cfg.src === 'rec');
  $('srcSys').setAttribute('aria-pressed', cfg.src === 'sys');
  $('sec').value = cfg.sec; $('secV').textContent = cfg.sec + ' 秒';
  $('repV').textContent = cfg.rep + ' 次';
  $('rate').value = cfg.rate; $('rateV').textContent = (+cfg.rate).toFixed(1) + ' 倍';
  $('tail').value = cfg.tail; $('tailV').textContent = (+cfg.tail).toFixed(1) + ' 秒';
  $('showName').checked = cfg.showName; $('random').checked = cfg.random;
  if (!recorder) $('rec').textContent = (recs[cfg.cur] ? '重新錄音：' : '錄音：') + cfg.cur + '色';
  $('test').textContent = '試聽「' + cfg.cur + '色」';
  [...$('colors').children].forEach((b, i) => {
    const n = COLORS[i][0];
    b.setAttribute('aria-pressed', cfg.on.includes(n));
    b.classList.toggle('cur', cfg.cur === n);
    b.querySelector('.dot').textContent = recs[n] ? '●' : '';
  });
}

let recorder = null;
$('rec').onclick = async () => {
  unlock(); stopSound();
  if (recorder) { if (recorder.state === 'recording') recorder.stop(); return; }
  const name = cfg.cur;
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
      else { await store(name, { data, sr: a.sampleRate, stamp: Date.now() }); say(name + '色 已錄好'); }
    } catch (e) { say('錄音處理失敗，請再試一次'); }
    render();
  };
  recorder.start(); say('錄音中，唸完再按一次停止');
  $('rec').classList.add('on'); $('rec').textContent = '停止錄音：' + name + '色';
};

COLORS.forEach(([n, bg, fg]) => {
  const b = document.createElement('button');
  b.style.background = bg; b.style.color = fg;
  if (n === '白') b.style.outline = '2px solid #141414';
  b.innerHTML = n + '<span class="dot"></span>';
  b.onclick = () => {
    if (!cfg.on.includes(n)) cfg.on.push(n);
    else if (cfg.cur === n) cfg.on = cfg.on.filter(x => x !== n);
    cfg.cur = n; save(); render();
  };
  $('colors').appendChild(b);
});
$('srcRec').onclick = () => { cfg.src = 'rec'; save(); render(); };
$('srcSys').onclick = () => { cfg.src = 'sys'; save(); render(); };
for (const k of ['sec', 'rate', 'tail']) $(k).oninput = e => { cfg[k] = +e.target.value; save(); render(); };
for (const k of ['showName', 'random']) $(k).onchange = e => { cfg[k] = e.target.checked; save(); };
$('minus').onclick = () => { cfg.rep = Math.max(1, cfg.rep - 1); save(); render(); };
$('plus').onclick = () => { cfg.rep = Math.min(10, cfg.rep + 1); save(); render(); };
$('test').onclick = () => { unlock(); stopSound(); if (cfg.src === 'rec' && !recs[cfg.cur]) say('這個顏色還沒錄音，先用系統語音'); speak(cfg.cur); };

async function keepAwake() { try { wake = await navigator.wakeLock.request('screen'); } catch (e) {} }
$('start').onclick = async () => {
  const list = COLORS.filter(c => cfg.on.includes(c[0]));
  if (!list.length) { say('請至少選一個顏色'); alert('請至少選一個顏色'); return; }
  if (recorder) return;
  unlock(); stopSound(); cache.clear();
  const my = ++run;
  $('play').style.display = 'block'; $('set').style.display = 'none';
  keepAwake();
  let i = -1;
  while (my === run) {
    i = cfg.random && list.length > 1 ? (i + 1 + Math.floor(Math.random() * (list.length - (i < 0 ? 0 : 1)))) % list.length : (i + 1) % list.length;
    const [n, bg, fg] = list[i];
    $('play').style.background = bg; $('name').style.color = fg;
    $('name').textContent = cfg.showName ? n + '色' : '';
    const t0 = performance.now();
    await wait(300);
    for (let k = 0; k < cfg.rep && my === run; k++) { await speak(n); if (my === run) await wait(600); }
    const left = cfg.sec * 1000 - (performance.now() - t0);
    if (left > 0 && my === run) await wait(left);
  }
};
function exit() {
  run++; stopSound(); hideExit();
  $('play').style.display = 'none'; $('set').style.display = '';
  if (wake) { wake.release().catch(() => {}); wake = null; }
}
// 點畫面才出現左右兩顆退出鈕，兩顆同時按住 3 秒才退出；沒按 5 秒就收起來
let hold = 0, hider;
const exits = [$('exitL'), $('exitR')], down = new Set();
const progress = p => exits.forEach(b => b.style.setProperty('--p', p + '%'));
function stopHold() { cancelAnimationFrame(hold); hold = 0; progress(0); }
function hideExit() { stopHold(); clearTimeout(hider); down.clear(); exits.forEach(b => b.style.display = 'none'); }
function showExit() { exits.forEach(b => b.style.display = 'block'); clearTimeout(hider); if (!down.size) hider = setTimeout(hideExit, 5000); }
$('play').onpointerdown = showExit;
exits.forEach(b => {
  b.onpointerdown = e => {
    e.stopPropagation(); down.add(b); clearTimeout(hider);
    if (down.size < 2) return;
    const t0 = performance.now();
    const step = () => {
      const p = (performance.now() - t0) / 3000;
      if (p >= 1) return exit();
      progress(p * 100);
      hold = requestAnimationFrame(step);
    };
    step();
  };
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, () => {
    if (!down.delete(b)) return;
    stopHold(); showExit();
  });
});
$('play').oncontextmenu = e => e.preventDefault();
addEventListener('keydown', e => { if ($('play').style.display === 'block' && (e.key === 'Escape' || e.key === 'Backspace')) { e.preventDefault(); exit(); } });
document.addEventListener('visibilitychange', () => { if (!document.hidden && $('play').style.display === 'block') { unlock(); keepAwake(); } });
render();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
