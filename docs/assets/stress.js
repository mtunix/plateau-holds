/* Safety page: cut through a printed hold with the calculated stress, every line of the print. The numbers are in stress-<hold>.js (tools/stress), loaded when the picture comes into view. Without this file the page shows a still picture of the same cut. */
(() => {
  const box = document.querySelector('.stress'), src = document.currentScript.src.replace(/stress\.js.*/, 'stress-dune-04.js'); if (!box || !window.DecompressionStream || !window.IntersectionObserver) return;
  const seen = new IntersectionObserver(e => { if (!e.some(x => x.isIntersecting)) return; seen.disconnect(); const s = document.createElement('script'); s.src = src; s.onload = start; document.head.append(s); }, { rootMargin: '900px' }); seen.observe(box);

  async function start() {
    const D = window.STRESS, $ = q => box.querySelector(q), cv = $('canvas'), g = cv.getContext('2d'), say = $('.read'), tip = $('.tip'); let raw;
    try { raw = new Uint8Array(await new Response(new Blob([Uint8Array.from(atob(D.data), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); } catch (e) { return; }
    // one byte per cell and picture: 0 nothing, else 1 + step of stress (square root scale); kind: 0 nothing, 1 wall, 2 infill, +4 coloured, +8 not counted (only partly filled)
    const { ny, nz, cuts, hy, hz, y: Y0, z: Z0, gy, gz, step: G } = D, N = ny * nz, C = cuts.length, kind = c => raw.subarray(c * N, (c + 1) * N), val = (p, c) => raw.subarray((C * (1 + p) + c) * N, (C * (1 + p) + c + 1) * N), M0 = C * 5 * N, m = gy * gz;
    const bend = (way, a, c) => { const o = M0 + ((way * 2 + a) * C + c) * m * 2; return (j, k) => { const i = o + 2 * (j * gz + k); return ((raw[i] | raw[i + 1] << 8) << 16 >> 16) / 1000; }; };
    const mpa = b => ((b - 1) / 31) ** 2 * D.top, RAMP = ['#f6e3d3', '#f3c19c', '#ee9560', '#dc6227', '#a93a10', '#6b1f06'], TOP = 20, GREY = '#b9c4c5';
    const a = 50 * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), at = (y, z) => [y * s + z * c, -y * c + z * s], [, , y0, y1] = D.box, o0 = at(...D.at);
    const E = [at(y0 - 8, -11), at(y1 + 8, -11), at(y0 - 8, 0), at(y1 + 8, 0), at(D.at[0] + 2, nz * hz)], left = Math.min(...E.map(p => p[0])) - 2, right = Math.max(...E.map(p => p[0])) + 4, up = Math.min(...E.map(p => p[1])) - 2, low = Math.max(o0[1] + 28, ...E.map(p => p[1])) + 2;
    const st = { kind: 0, way: 0, load: D.load, cut: 0, bend: false }; let k = 1, last = null;

    function draw() {
      const w = cv.clientWidth; if (!w) return; const dpr = Math.min(devicePixelRatio || 1, 2); k = w / (right - left); cv.style.height = k * (low - up) + 'px'; cv.width = w * dpr; cv.height = k * (low - up) * dpr;
      g.setTransform(k * dpr, 0, 0, k * dpr, -left * k * dpr, -up * k * dpr); const poly = (P, f) => { g.beginPath(); P.forEach(p => g.lineTo(...p)); g.closePath(); g.fillStyle = f; g.fill(); };
      poly([at(y0 - 8, 0), at(y1 + 8, 0), at(y1 + 8, -11), at(y0 - 8, -11)], '#dccfb8');
      let q = 0; cuts.forEach((x, i) => { if (Math.abs(x - st.cut) < Math.abs(cuts[q] - st.cut)) q = i; });
      const x = cuts[q], K = kind(q), v = val(st.way * 2 + st.kind, q), f = st.load / D.load, e = st.bend ? 10 * f : 0, uy = bend(st.way, 0, q), uz = bend(st.way, 1, q);
      const mix = (F, y, z) => { const p = Math.max(0, Math.min(gy - 1.001, (y - Y0) / G)), r = Math.max(0, Math.min(gz - 1.001, (z - Z0) / G)), i = p | 0, l = r | 0, t = p - i, n = r - l; return (F(i, l) * (1 - t) + F(i + 1, l) * t) * (1 - n) + (F(i, l + 1) * (1 - t) + F(i + 1, l + 1) * t) * n; };
      const P = (y, z) => e ? at(y + e * mix(uy, y, z), z + e * mix(uz, y, z)) : at(y, z), col = b => RAMP[Math.min(5, Math.floor(mpa(b) * f / TOP * 6))]; let most = 0;
      const paths = new Map(), ov = .03;
      for (let l = 0; l < nz; l++) for (let j = 0; j < ny;) {              // neighbours of the same colour become one strip
        const i = j * nz + l; if (!K[i]) { j++; continue; } const t = K[i] & 4 ? col(v[i]) : GREY; let n = j; const max = e ? j + 6 : ny;
        while (n < ny && n < max) { const u = n * nz + l; if (!K[u] || (K[u] & 4 ? col(v[u]) : GREY) !== t) break; if ((K[u] & 12) === 4) most = Math.max(most, v[u]); n++; }
        const b0 = Y0 + j * hy - ov, b1 = Y0 + n * hy + ov, z = Z0 + l * hz - ov, z1 = Z0 + (l + 1) * hz + ov; let p = paths.get(t); if (!p) paths.set(t, p = new Path2D()); const A = P(b0, z), B = P(b1, z), C_ = P(b1, z1), D_ = P(b0, z1); p.moveTo(...A); p.lineTo(...B); p.lineTo(...C_); p.lineTo(...D_); p.closePath(); j = n;
      }
      paths.forEach((p, t) => { g.fillStyle = t; g.fill(p); });
      const sc = D.screws.find(b => Math.abs(b[0] - x) < 2.3); if (sc) { const [, y, z] = sc; poly([at(y - 4.4, z + 2.2), at(y - 2.2, z), at(y - 2.2, -11), at(y + 2.2, -11), at(y + 2.2, z), at(y + 4.4, z + 2.2)], '#6d7f86'); }
      if (st.load > 0 && Math.abs(x) < 14) {      // the pull, on the 24 mm in the middle of the edge
        const o = P(...D.at), r = st.way ? 25 * Math.PI / 180 : 0, L = 5 + st.load / 130, n = [o[0] + L * Math.sin(r), o[1] + L * Math.cos(r)], b = [n[0] - 4 * Math.sin(r), n[1] - 4 * Math.cos(r)], u = [Math.cos(r) * 2.2, -Math.sin(r) * 2.2];
        g.strokeStyle = '#14303a'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(...o); g.lineTo(...b); g.stroke(); poly([n, [b[0] + u[0], b[1] + u[1]], [b[0] - u[0], b[1] - u[1]]], '#14303a');
      }
      last = { K, v, f, e }; $('.line').setAttribute('transform', 'translate(' + x + ' 0)');
      const whole = D.peak[st.way ? 'out' : 'middle'][st.kind] * f, one = t => t.toFixed(t < 10 ? 1 : 0), B = document.createElement('b'); say.textContent = ''; B.textContent = one(whole) + ' MPa'; say.append(B, 'is the number for the whole hold. Single spots in this cut reach ' + one(most ? mpa(most) * f : 0) + ' MPa.');
      $('.newton').textContent = st.load + ' N'; $('.kilo').textContent = 'like ' + Math.round(st.load / 9.81) + ' kg hanging still'; $('.where').textContent = Math.abs(x) < .9 ? 'middle' : Math.round(Math.abs(x)) + ' mm ' + (x < 0 ? 'left' : 'right');
    }
    box.addEventListener('input', e => { const t = e.target; if (!(t.name in st)) return; st[t.name] = t.type === 'checkbox' ? t.checked : +t.value; tip.hidden = true; draw(); });
    cv.addEventListener('pointermove', e => {
      const r = cv.getBoundingClientRect(), X = (e.clientX - r.left) / k + left, Y = (e.clientY - r.top) / k + up, y = X * s - Y * c, z = X * c + Y * s, j = Math.floor((y - Y0) / hy), l = Math.floor((z - Z0) / hz), i = j * nz + l, t = !last.e && j >= 0 && j < ny && l >= 0 && l < nz ? last.K[i] : 0;
      tip.hidden = !t; if (!t) return; tip.textContent = t & 4 ? (mpa(last.v[i]) * last.f).toFixed(0) + ' MPa, ' + (t & 1 ? 'wall' : 'infill') : 'left out: too close to a screw or to the pull'; const q = e.clientX - r.left; tip.style.left = Math.min(q + 12, r.width - tip.offsetWidth - 4) + 'px'; tip.style.top = e.clientY - r.top + 14 + 'px';
    });
    cv.addEventListener('pointerleave', () => { tip.hidden = true; });
    box.querySelectorAll('input').forEach(i => { if (i.type === 'radio') { if (i.checked) st[i.name] = +i.value; } else if (i.type === 'checkbox') st[i.name] = i.checked; else st[i.name] = +i.value; });
    box.classList.add('live'); new ResizeObserver(draw).observe(cv.parentElement); draw();
  }
})();
