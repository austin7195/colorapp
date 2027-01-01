// 不變調的時間伸縮（WSOLA）。factor > 1 代表變長。
function wsola(x, factor, sr) {
  const N = Math.round(sr * 0.04) & ~1, H = N / 2, S = Math.round(sr * 0.012);
  const outLen = Math.round(x.length * factor);
  if (x.length < N + 2 * S || Math.abs(factor - 1) < 0.01) return x.slice();
  const y = new Float32Array(outLen + N), w = new Float32Array(outLen + N);
  const win = new Float32Array(N);
  for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N);
  let prev = 0;
  for (let o = 0; o < outLen; o += H) {
    const ideal = Math.min(x.length - N, Math.round(o / factor));
    let best = ideal;
    if (o > 0) {
      const ref = Math.min(x.length - N, prev + H);
      let score = -Infinity;
      for (let c = Math.max(0, ideal - S); c <= Math.min(x.length - N, ideal + S); c += 2) {
        let d = 0, e = 1e-9;
        for (let i = 0; i < H; i += 4) { d += x[c + i] * x[ref + i]; e += x[c + i] * x[c + i]; }
        const v = d / Math.sqrt(e);
        if (v > score) { score = v; best = c; }
      }
    }
    for (let i = 0; i < N; i++) { y[o + i] += x[best + i] * win[i]; w[o + i] += win[i]; }
    prev = best;
  }
  const out = y.slice(0, outLen);
  for (let i = 0; i < outLen; i++) if (w[i] > 1e-3) out[i] /= w[i];
  return out;
}
// 去掉前後靜音，依語速伸縮，再把最後一段母音拉長 tail 秒。
function shapeVoice(data, sr, rate, tail) {
  const B = Math.round(sr * 0.01), rms = [];
  for (let i = 0; i + B <= data.length; i += B) {
    let s = 0; for (let j = i; j < i + B; j++) s += data[j] * data[j];
    rms.push(Math.sqrt(s / B));
  }
  const peak = Math.max(0, ...rms);
  if (peak < 0.005) return new Float32Array(0);
  const a = rms.findIndex(v => v > peak * 0.08);
  let b = rms.length - 1; while (b > a && rms[b] <= peak * 0.08) b--;
  const x = data.slice(Math.max(0, a - 3) * B, Math.min(rms.length, b + 6) * B);
  let parts = [x];
  if (tail > 0) {
    // 最後一個夠大聲的位置往前取 0.14 秒當作可延長的母音
    let e = b; while (e > a && rms[e] < peak * 0.25) e--;
    const end = Math.min(x.length, (e - Math.max(0, a - 3)) * B);
    const start = Math.max(0, end - Math.round(sr * 0.14));
    const mid = x.slice(start, end);
    if (mid.length > sr * 0.07) {
      const target = mid.length / rate + tail * sr;
      parts = [wsola(x.slice(0, start), 1 / rate, sr), wsola(mid, target / mid.length, sr), wsola(x.slice(end), 1 / rate, sr)];
    } else parts = [wsola(x, 1 / rate, sr)];
  } else parts = [wsola(x, 1 / rate, sr)];
  const out = new Float32Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0; for (const p of parts) { out.set(p, o); o += p.length; }
  const f = Math.min(out.length >> 1, Math.round(sr * 0.03));
  for (let i = 0; i < f; i++) { out[i] *= i / f; out[out.length - 1 - i] *= i / f; }
  return out;
}
if (typeof module !== 'undefined') module.exports = { wsola, shapeVoice };
