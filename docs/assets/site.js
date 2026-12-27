/* Angle of the wall, filters, theme switch, screw length. The page also works without this file. */
(() => {
  const $ = (q, e = document) => [...e.querySelectorAll(q)], root = document.documentElement;
  $('.theme')[0].addEventListener('click', () => {
    const dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; root.dataset.theme = dark ? 'light' : 'dark';
    try { localStorage.setItem('theme', root.dataset.theme); } catch (e) { /* private window */ }
  });

  // One angle for the whole site: drawings, 3D view, slope, how hard. The page is written for the angle the holds were drawn for.
  const made = +root.dataset.designed, turn = { hand: root.dataset.hand.split(' ').map(Number), foot: root.dataset.foot.split(' ').map(Number) }, names = { good: 'Good', medium: 'Medium', hard: 'Hard', very: 'Very hard' }, load = root.dataset.pull.split(' ').map(Number);
  const shift = (t, a) => { const i = Math.min(Math.floor(a / 10), t.length - 2); return t[i] + (t[i + 1] - t[i]) * (a / 10 - i); }, deg = x => { const r = Math.floor(x + .5); return (r < 0 ? '−' + -r : r) + '°'; };
  const at = (s, a) => { const q = s.split(' '); let v = ''; for (let i = 0; i < q.length; i += 2) if (+q[i + 1] <= a) v = q[i]; return v; };
  const effort = a => $('.card[data-grip]').forEach(c => { c.dataset.e = shift(load, a) / shift(c.dataset.grip.split(' ').map(Number), a); });      // what the wall asks for against what the hand can hold
  const paint = a => {
    $('input[name=tilt]').forEach(i => { i.value = a; }); $('.tilt output').forEach(o => { o.textContent = a + '°'; }); $('.undo').forEach(b => { b.hidden = a === made; }); $('[data-angle]').forEach(e => { e.textContent = a + '°'; });
    $('[data-slope]').forEach(e => { const d = shift('shoe' in e.dataset ? turn.foot : turn.hand, a); e.textContent = e.dataset.slope.split(' ').map(x => deg(+x + d)).join(' / '); });
    $('[data-levels]').forEach(e => { const v = at(e.dataset.levels, a), c = e.closest('.card'); e.lastElementChild.textContent = names[v]; if (e.classList.contains('lev')) e.className = 'lev ' + v; if (c) c.dataset.level = v; });
    $('.card').forEach(c => { const e = $('[data-slope]', c)[0]; if (e) c.dataset.s = Math.min(...e.dataset.slope.split(' ')) + shift('shoe' in e.dataset ? turn.foot : turn.hand, a); });
    $('[data-hold]').forEach(e => { e.textContent = Math.round(100 * shift(e.dataset.hold.split(' ').map(Number), a)) + ' %'; }); effort(a);
    $('[data-tally]').forEach(b => { b.textContent = $('.card[data-level=' + b.dataset.tally + ']').length; });
    $('.cut').forEach(s => { const g = $('.hang', s)[0], [x, y] = g.dataset.tip.split(' ').map(Number), r = (a - made) * Math.PI / 180; g.setAttribute('transform', 'rotate(' + (a - made) + ')'); $('.lvl', s)[0].setAttribute('transform', 'translate(0 ' + (x * Math.sin(r) + y * Math.cos(r)).toFixed(2) + ')'); s.setAttribute('aria-label', 'Cut through the hold on a ' + a + ' degree wall'); });
  };
  const WALL = window.WALL = { now: made, set(a, keep = true) {
    a = Math.round(a); if (!(a >= 0 && a <= 70)) return; if (keep) try { localStorage.setItem('wall', a); } catch (e) { /* private window */ }
    if (a === this.now) return; this.now = a; paint(a); document.dispatchEvent(new CustomEvent('wall', { detail: a }));
  } };
  try { const a = localStorage.getItem('wall'); if (a !== null) WALL.set(+a); } catch (e) { /* private window */ }
  addEventListener('input', e => { if (e.target.name === 'tilt') WALL.set(+e.target.value); }); addEventListener('storage', e => { if (e.key === 'wall' && e.newValue !== null) WALL.set(+e.newValue, false); });
  $('.undo').forEach(b => b.addEventListener('click', () => { $('input', b.parentElement)[0].focus(); WALL.set(made); }));

  effort(WALL.now);
  const form = $('.filter')[0];
  if (form) {
    const grid = document.getElementById('grid'), cards = $('.card', grid), sets = $('fieldset', form), sort = form.sort, clear = $('[type=reset]', form)[0], none = $('.none')[0];
    const picked = () => sets.map(f => [f.dataset.key, $('input:checked', f).map(i => i.value)]).filter(([, v]) => v.length);
    const has = (c, k, v) => k === 'type' ? c.dataset.type.split(' ').includes(v) : c.dataset[k] === v;
    const update = write => {
      const on = picked(); let n = 0;
      cards.forEach(c => { const ok = on.every(([k, v]) => v.some(x => has(c, k, x))); c.hidden = !ok; n += ok; });
      const s = sort.value, key = s.replace('-', ''), dir = s[0] === '-' ? -1 : 1, val = c => { const x = +c.dataset[key]; return key === 's' && x === 99 || key === 'd' && !x || key === 'e' && !(x > 0) ? 1e6 : dir * x; };      // holds without a value come last
      (s ? [...cards].sort((a, b) => val(a) - val(b)) : cards).forEach(c => grid.append(c));
      $('[role=status]', form)[0].innerHTML = '<b>' + n + '</b> ' + (n === 1 ? 'hold' : 'holds'); none.hidden = n > 0; clear.hidden = !on.length && !s;
      if (write) { const h = on.map(([k, v]) => k + '=' + v.map(encodeURIComponent).join(',')).concat(s ? ['sort=' + s] : [], WALL.now === made ? [] : ['wall=' + WALL.now]).join('&'); history.replaceState(null, '', '#' + (h || 'holds')); }
    };
    const read = () => { const h = location.hash.slice(1); if (!h.includes('=')) return; const q = Object.fromEntries(h.split('&').map(x => x.split('='))); sets.forEach(f => { const v = (q[f.dataset.key] || '').split(',').map(decodeURIComponent); $('input', f).forEach(i => { i.checked = v.includes(i.value); }); }); if (q.sort) sort.value = q.sort; if (q.wall) WALL.set(+q.wall); if (Object.keys(q).some(k => k !== 'wall')) document.getElementById('holds').scrollIntoView(); };
    form.addEventListener('change', () => update(true)); form.addEventListener('reset', () => setTimeout(() => update(true))); form.addEventListener('submit', e => e.preventDefault()); addEventListener('hashchange', () => { read(); update(); }); document.addEventListener('wall', () => update());
    addEventListener('change', e => { if (e.target.name === 'tilt' && location.hash.includes('=')) update(true); }); read(); update();
  }

  // Before the first download of a visit: ask for a donation. Donating shows Ko-fi's own panel in the box, and the file waits for the button below it: a page cannot see what happens inside a panel from another site, so it cannot know whether somebody has paid. Ko-fi is loaded only then. Without this file, or in an old browser, links simply download.
  const give = $('.give')[0];
  if (give && give.showModal) {
    let link = null, asked = false; try { asked = !!sessionStorage.getItem('asked'); } catch (e) { /* private window */ }
    let timer = 0; const pay = $('.pay', give)[0], step = on => { if (!pay) return; clearTimeout(timer); pay.classList.toggle('early', on); if (on) timer = setTimeout(() => pay.classList.remove('early'), 5000);      // “Done” comes after 5 seconds, so that nobody clicks it before Ko-fi is there
      $('.ask', give)[0].hidden = on; pay.hidden = !on; give.classList.toggle('paying', on); give.setAttribute('aria-labelledby', on ? 'pay-title' : 'give-title'); };
    document.addEventListener('click', e => {
      const a = e.target.closest('a[download]'); if (!a || asked || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault(); link = a; $('.which', give)[0].textContent = decodeURIComponent(a.pathname.split('/').pop()); step(false); give.showModal();
    });
    $('[data-pay]', give).forEach(b => b.addEventListener('click', () => { const f = $('iframe', pay)[0]; if (!f.src) f.src = f.dataset.src; step(true); $('h2', pay)[0].focus(); }));
    $('[data-get]', give).forEach(b => b.addEventListener('click', () => { asked = true; try { sessionStorage.setItem('asked', 1); } catch (e) { /* private window */ } give.close(); link.click(); }));
    give.addEventListener('click', e => { if (e.target === give && (!pay || pay.hidden)) give.close(); });      // a click beside the box, but not in the middle of a payment
  }

  // Counting visits and clicks with GoatCounter (no cookies), only on the public address: not from disk, not in the local network. The script lies next to this one, so the browser talks to GoatCounter's counter only. Without it everything works the same.
  const me = document.currentScript, gc = me && me.dataset.count, off = () => { try { return localStorage.getItem('skipgc') === 't'; } catch (e) { return true; } }; let tell = () => {};
  if (gc && location.href.startsWith(me.dataset.home)) {
    window.goatcounter = { endpoint: gc, path: () => location.pathname.replace(/index\.html$/, '') }; const s = document.createElement('script'); s.async = true; s.src = me.src.replace(/site\.js.*/, 'count.js'); document.head.append(s);
    tell = (path, title) => { try { window.goatcounter.count({ event: true, path: 'plateau-holds ' + path, title }); } catch (e) { /* blocked or not loaded yet */ } };
  }
  document.addEventListener('click', e => {      // after the donation box had its say: a click that it stopped is not a download yet
    const a = e.target.closest('a[href]'); if (!a) return; const f = decodeURIComponent(a.pathname.split('/').pop());
    if (a.hasAttribute('download')) { if (!e.defaultPrevented) tell('download ' + f, 'Download ' + f); } else if (a.hostname === 'ko-fi.com') tell('ko-fi link', 'Opened the Ko-fi page');
  });
  $('[data-pay]').forEach(b => b.addEventListener('click', () => tell('donate button', 'Clicked “Donate and download”')));
  $('[data-nocount]').forEach(b => { const say = () => { b.textContent = off() ? 'You are not counted in this browser. Count me again' : 'Do not count me in this browser'; }; b.hidden = false; b.addEventListener('click', () => { try { if (off()) localStorage.removeItem('skipgc'); else localStorage.setItem('skipgc', 't'); } catch (e) { /* private window */ } say(); }); say(); });

  $('.calc').forEach(f => {                     // screws go right through the panel: panel + plastic + 7 mm, next 5 mm
    const i = $('input', f)[0], len = (p, z) => Math.ceil((p + z + 7) / 5 - 1e-6) * 5; f.addEventListener('submit', e => e.preventDefault());
    const list = L => [...new Set(L)].sort((a, b) => b - a).map(q => L.filter(x => x === q).length + ' × ' + q + ' mm').join(' + ');
    const show = () => { const p = +i.value; if (!(p > 0)) return; if (f.dataset.mode === 'table') $('[data-hi]').forEach(t => { const a = len(p, +t.dataset.lo), b = len(p, +t.dataset.hi); t.textContent = (a === b ? a : a + ' to ' + b) + ' mm'; }); else $('output', f)[0].textContent = list(f.dataset.seats.split(',').map(z => len(p, +z))); };
    i.addEventListener('input', show); show();
  });
})();
