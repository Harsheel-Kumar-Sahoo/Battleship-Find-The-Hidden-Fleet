const $ = s => document.querySelector(s), R = 'ABCDEFGHIJKL', LENS = [5, 4, 3, 3, 2];
const nm = (i, n) => R[i / n | 0] + (i % n + 1), id = (s, n) => R.indexOf(s[0]) * n + +s.slice(1) - 1, rnd = a => a[Math.random() * a.length | 0];
const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt()};`);
const svg = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true">${p}</svg>`;
const I = { o: svg('<circle cx="12" cy="12" r="8"/>'), x: svg('<path d="M5 5l14 14M19 5L5 19"/>'), dot: svg('<circle cx="12" cy="12" r="4" fill="currentColor"/>'), star: svg('<path d="M12 3l3 6 6 1-4.5 4 1 7-5.500-3-5.500 3 1-7L3 10l6-1z" fill="#F2C94C" stroke-width="1.500"/>'), ring: svg('<circle cx="12" cy="12" r="10" stroke-dasharray="5 4"/>') };
let S = {}; try { S = JSON.parse(localStorage.bs || '{}') } catch (e) { }
const save = () => { try { localStorage.bs = JSON.stringify(S) } catch (e) { } };
function board(el, n, tap, cell = () => ({}), label = 'Grid') {
  let h = '<b></b>'; for (let c = 1; c <= n; c++)h += `<b>${c}</b>`;
  for (let i = 0; i < n * n; i++) { if (!(i % n)) h += `<b>${R[i / n]}</b>`; const v = cell(i); h += `<button data-i="${i}" class="${v.c || ''}" aria-label="${label} ${nm(i, n)} ${v.t || ''}">${v.h || ''}</button>` }
  const f = el.contains(document.activeElement) && document.activeElement.dataset.i;
  el.innerHTML = `<div class="grid" style="grid-template-columns:20px repeat(${n},1fr)">${h}</div>`;
  el.onclick = e => { const b = e.target.closest('[data-i]'); if (b) tap(+b.dataset.i) };
  if (f) el.querySelector(`[data-i="${f}"]`).focus({ preventScroll: true })
}
/* smooth drag: a ghost follows the pointer; a short press stays a normal click */
let dragged = false;
function drag(e, html, dx, dy, move, drop) {
  if (e.button) return; const x0 = e.clientX, y0 = e.clientY; let g;
  const mv = v => { if (!g) { if (Math.hypot(v.clientX - x0, v.clientY - y0) < 6) return; g = document.createElement('div'); g.className = 'ghost'; g.innerHTML = html; document.body.append(g); dragged = true } g.style.transform = `translate3d(${v.clientX - dx}px,${v.clientY - dy}px,0)`; move(v.clientX, v.clientY) };
  const end = v => { removeEventListener('pointermove', mv); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); if (g) { g.remove(); drop(v.type == 'pointerup' ? v.clientX : -1, v.clientY); setTimeout(() => dragged = false) } };
  addEventListener('pointermove', mv); addEventListener('pointerup', end); addEventListener('pointercancel', end)
}
const cellAt = (x, y, box) => { const c = document.elementFromPoint(x, y)?.closest('[data-i]'); return c && box.contains(c) ? +c.dataset.i : null };
function cells(i, len, v, n) { const r = i / n | 0, c = i % n; if ((v ? r : c) + len > n) return null; return [...Array(len)].map((_, k) => i + k * (v ? n : 1)) }
function randomFleet(n, lens) { for (; ;) { const f = []; for (const l of lens) { let s; for (let t = 0; t < 99 && !s; t++) { const x = cells(Math.random() * n * n | 0, l, Math.random() < .5, n); if (x && !x.some(i => f.flat().includes(i))) s = x } if (!s) break; f.push(s) } if (f.length == lens.length) return f } }
function placer(el, n, lens, done, title) {
  let at = lens.map(() => null), V = lens.map(() => false), sel = 0, msg = 'Drag a ship onto the grid. Tap a ship to turn it.';
  const of = k => at[k] == null ? [] : cells(at[k], lens[k], V[k], n);
  const fit = (k, i, v) => { const x = i == null ? null : cells(i, lens[k], v, n); return x && !x.some(j => at.some((_, m) => m != k && of(m).includes(j))) ? x : null };
  const segs = (k, z) => `<i class="seg" style="width:${z}px;height:${z}px"></i>`.repeat(lens[k]);
  function place(k, i) { if (fit(k, i, V[k])) { at[k] = i; msg = `Placed at ${nm(i, n)}.`; const nx = at.indexOf(null); sel = nx < 0 ? k : nx } else msg = 'It does not fit there. Stay inside the grid and do not overlap.'; draw() }
  function menu(k, note = '') { sel = k; draw(); pop(`<h2>${lens[k]}-square ship</h2><div class="ship-view ${V[k] ? 'v' : ''}">${segs(k, 28)}</div><p role="status">${note || (V[k] ? 'It goes up-and-down.' : 'It goes across.')}</p>`, [['Turn ship', () => { const v = !V[k]; let i = at[k]; if (i != null) { const r = Math.min(i / n | 0, v ? n - lens[k] : n - 1), c = Math.min(i % n, v ? n - 1 : n - lens[k]); i = r * n + c; if (!fit(k, i, v)) return menu(k, 'No room to turn here. Move the ship first.'); at[k] = i } V[k] = v; menu(k) }], ['Done', draw], ...(at[k] == null ? [] : [['Take off grid', () => { at[k] = null; draw() }]])]) }
  function grab(e, k, off) {
    const box = el.querySelector('.brd'), z = box.querySelector('[data-i]').offsetWidth, v = V[k];
    const start = (x, y) => { const i = cellAt(x, y, box); if (i == null) return null; const r = (i / n | 0) - (v ? off : 0), c = i % n - (v ? 0 : off); return r < 0 || c < 0 ? null : r * n + c };
    const clear = () => box.querySelectorAll('.ok,.no').forEach(c => c.classList.remove('ok', 'no'));
    drag(e, `<div class="ship-view ${v ? 'v' : ''}">${segs(k, z)}</div>`, z / 2 + (v ? 0 : off * (z + 2)), z / 2 + (v ? off * (z + 2) : 0), (x, y) => { clear(); const i = start(x, y); if (i == null) return; const good = fit(k, i, v), list = good || [...Array(lens[k])].map((_, m) => i + m * (v ? n : 1)).filter(j => j < n * n && (v || (j / n | 0) == (i / n | 0))); list.forEach(j => box.querySelector(`[data-i="${j}"]`)?.classList.add(good ? 'ok' : 'no')) }, (x, y) => { clear(); const i = x < 0 ? null : start(x, y); if (i != null) place(k, i); else { msg = 'Drop the ship on the grid.'; draw() } })
  }
  function draw() {
    if (!el.isConnected) return; const ok = at.every(i => i != null), f = document.activeElement?.dataset?.s;
    el.innerHTML = `<h2>${title}</h2><p id="say" role="status">${msg}</p><div class="dock center">${lens.map((l, k) => `<button data-s="${k}" class="${at[k] != null ? 'used' : ''}" aria-pressed="${k == sel}" aria-label="Ship of ${l} squares, ${V[k] ? 'up-and-down' : 'across'}">${'<i class="seg"></i>'.repeat(l)}</button>`).join('')}</div><div class="center"><button id="rn">Place for me</button><button id="clr">Start again</button></div><div class="brd" style="max-width:440px;margin:auto"></div><p class="center">${at.filter(i => i != null).length} of ${lens.length} ships placed. Keep them secret!</p><div class="center"><button class="alt" id="ok" ${ok ? '' : 'disabled'}>My fleet is ready</button></div>`;
    const box = el.querySelector('.brd'), who = i => at.findIndex((_, k) => of(k).includes(i));
    board(box, n, i => { if (dragged) return; const k = who(i); k >= 0 ? menu(k) : place(sel, i) }, i => who(i) >= 0 ? { c: 'ship', t: 'ship' } : {}, 'My ships');
    box.onpointerdown = e => { const c = e.target.closest('.ship'); if (c) { const k = who(+c.dataset.i); grab(e, k, of(k).indexOf(+c.dataset.i)) } };
    el.querySelectorAll('[data-s]').forEach(b => { const k = +b.dataset.s; b.onpointerdown = e => grab(e, k, 0); b.onclick = () => { if (!dragged) menu(k) } });
    if (f) el.querySelector(`[data-s="${f}"]`)?.focus({ preventScroll: true });
    el.querySelector('#rn').onclick = () => { randomFleet(n, lens).forEach((x, k) => { at[k] = x[0]; V[k] = x[1] - x[0] == n }); msg = 'All ships placed.'; draw() };
    el.querySelector('#clr').onclick = () => { at = lens.map(() => null); V = lens.map(() => false); sel = 0; msg = 'Start placing your ships.'; draw() };
    el.querySelector('#ok').onclick = () => done(lens.map((_, k) => of(k)))
  }
  draw()
}
/* neighbours of hits that are still afloat; in-line squares come first */
function smart(shots, fleet, n) {
  const open = i => shots[i] && !fleet.some(s => s.includes(i) && s.every(j => shots[j])); const all = [], line = [];
  for (const k in shots) { const i = +k; if (shots[k] != 'o' || !open(i)) continue; for (const [d, e] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const r = (i / n | 0) + d, c = i % n + e; if (r < 0 || c < 0 || r >= n || c >= n || shots[r * n + c]) continue; const j = r * n + c; all.push(j); const back = ((i / n | 0) - d) * n + i % n - e; if (shots[back] == 'o' && open(back) && i % n - e >= 0 && i % n - e < n) line.push(j) } }
  return line.length ? line : all
}
const pop = (h, acts) => { const p = $('#pop'); p.hidden = false; p.innerHTML = `<div role="dialog" aria-modal="true">${h}<br>${acts.map((a, i) => `<button data-a="${i}">${a[0]}</button>`).join('')}</div>`; p.querySelectorAll('button').forEach(b => b.onclick = () => { p.hidden = true; acts[b.dataset.a][1]() }); p.querySelector('button').focus() };
const yay = (text, label, then) => pop(`<div class="cheer">${I.star}</div><h2>Yay, you solved it!</h2><p>${text}</p>`, [[label, then]]);
let token = 0;
function game(el, { n = 9, lens = LENS, puzzle, onEnd } = {}) {
  const t = ++token, again = () => game(el, { n, lens, puzzle, onEnd });
  if (puzzle) return battle(el, n, lens, [null, puzzle], 'solo', 0, again, onEnd, t);
  el.innerHTML = '<div class="center"><h2>Who do you play with?</h2><button id="pc">The computer</button><button id="two">A partner</button></div>';
  el.querySelector('#pc').onclick = () => placer(el, n, lens, a => pop('<h2>Who starts?</h2>', [['I start', () => battle(el, n, lens, [a, randomFleet(n, lens)], 'pc', 0, again, onEnd, t)], ['Computer starts', () => battle(el, n, lens, [a, randomFleet(n, lens)], 'pc', 1, again, onEnd, t)]]), 'Hide your ships');
  el.querySelector('#two').onclick = () => placer(el, n, lens, a => { el.innerHTML = ''; pop('<h2>Pass to Player 2</h2>Player 1, look away.', [['I am Player 2', () => placer(el, n, lens, b => battle(el, n, lens, [a, b], 'two', 0, again, onEnd, t), 'Player 2: hide your ships')]]) }, 'Player 1: hide your ships')
}
function battle(el, n, lens, F, mode, turn, again, onEnd, t) {
  const shots = [{}, {}], log = [[], []]; let shown = false, over = false, lock = false, msg = '';
  const name = p => mode == 'two' ? 'Player ' + (p + 1) : p ? 'The computer' : 'You';
  function fire(p, i) {
    const foe = F[1 - p], hit = foe.some(s => s.includes(i)); shots[p][i] = hit ? 'o' : 'x'; const sunk = foe.find(s => s.includes(i) && s.every(j => shots[p][j])); log[p].push({ i, hit, note: '' });
    msg = `${name(p)} called ${nm(i, n)}: ${hit ? 'Hit! (circle)' : 'Miss (cross).'}${sunk ? ` A ${sunk.length}-square ship has sunk!` : ''}`;
    if (foe.flat().every(j => shots[p][j])) { over = true; msg += ` Every ship is found. ${mode == 'solo' ? `You did it in ${log[p].length} calls!` : name(p) + (name(p) == 'You' ? ' win!' : ' wins!')}`; onEnd && onEnd() }
  }
  function computer() { lock = true; draw(); setTimeout(() => { if (t != token || !el.isConnected) return; const s = smart(shots[1], F[0], n), free = [...Array(n * n).keys()].filter(i => !shots[1][i]); const c = rnd(s.length ? s : free); fire(1, c); turn = 0; draw(); const d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'alert'); d.innerHTML = `<div><h2>The computer chose ${nm(c, n)}</h2><p>${msg}</p></div>`; el.append(d); setTimeout(() => { d.remove(); lock = false }, 1800) }, 700) }
  function tap(i) {
    if (over || lock) return; const p = turn; if (shots[p][i]) { msg = `You already called ${nm(i, n)}. Do not call the same coordinate twice.`; return draw() } fire(p, i); if (!over && mode == 'pc') { turn = 1; return computer() } draw();
    if (!over && mode == 'two') { lock = true; setTimeout(() => { if (t != token || !el.isConnected) return; el.style.visibility = 'hidden'; pop(`<p>${msg}</p><h2>Pass to ${name(1 - p)}</h2>`, [['I am ready', () => { turn = 1 - p; lock = false; msg = ''; el.style.visibility = ''; draw() }]]) }, 1200) }
  }
  function draw() {
    const a = document.activeElement, fk = el.contains(a) ? a.dataset.k : null, at = a.selectionStart, p = mode == 'two' ? turn : 0;
    el.innerHTML = `<p id="say" role="status">${msg || name(p) + ': call a square.'}</p><div class="center"><button id="re">Restart game</button>${over ? `<button class="alt" id="rv">${shown ? 'Hide' : 'See'} opponent’s grid</button>` : ''}</div><div class="cols rv"></div><div class="cols"><div><h2>Opponent’s Battleship</h2><div class="a"></div></div>${mode == 'solo' ? '' : '<div><h2>My Battleship</h2><div class="m"></div></div>'}</div><h2>${name(p) == 'You' ? 'My' : name(p) + '’s'} record</h2><table><tr><th>My call</th><th>Hit or miss?</th><th>What do I notice or wonder?</th></tr>${log[p].map((l, k) => `<tr><td>${nm(l.i, n)}</td><td>${l.hit ? 'Hit' : 'Miss'}</td><td><input data-k="${k}" aria-label="Note for ${nm(l.i, n)}" value="${esc(l.note)}"></td></tr>`).reverse().join('')}</table>`;
    const mark = (s, i) => s[i] ? I[s[i]] : '';
    board(el.querySelector('.a'), n, tap, i => ({ h: mark(shots[p], i), t: shots[p][i] == 'o' ? 'hit' : shots[p][i] ? 'miss' : '' }), 'Call');
    if (mode != 'solo') board(el.querySelector('.m'), n, () => { }, i => ({ c: F[p].some(s => s.includes(i)) ? 'ship' : '', h: mark(shots[1 - p], i) }), 'Mine');
    el.querySelectorAll('[data-k]').forEach(x => x.oninput = () => log[p][x.dataset.k].note = x.value);
    if (fk != null) { const x = el.querySelector(`[data-k="${fk}"]`); x?.focus({ preventScroll: true }); x?.setSelectionRange(at, at) }
    if (over) { el.querySelector('#rv').onclick = () => { shown = !shown; draw() }; if (shown) (mode == 'two' ? [0, 1] : [1]).forEach(q => { const w = document.createElement('div'); w.innerHTML = `<h2>${mode == 'two' ? name(q) + '’s' : 'Opponent’s'} ships</h2><div></div>`; el.querySelector('.rv').append(w); board(w.lastChild, n, () => { }, i => ({ c: F[q].some(x => x.includes(i)) ? 'ship' : '', h: shots[1 - q][i] ? I[shots[1 - q][i]] : '' }), 'Revealed') }) }
    el.querySelector('#re').onclick = () => { token++; again() }
  }
  if (mode == 'pc' && turn == 1) computer(); else draw()
}
/* pages */
const V = {}, main = $('#main'), PAGES = ['home', 'learn', 'try', 'missions', 'challenge', 'downloads'], TITLE = { home: 'Home', learn: 'Learn', missions: 'Missions', challenge: 'Challenge', try: 'Try It', downloads: 'Downloads' };
V.home = el => el.innerHTML = `<div class="center"><div class="hand">Two players. Two secret maps. Five hidden ships.</div><h1>Find the Hidden Fleet</h1>
<svg class="sea" viewBox="0 0 400 220" aria-hidden="true"><rect width="400" height="220" rx="20" fill="#102a3a"/><g fill="none" stroke="#3A9BB8"><circle cx="200" cy="110" r="35"/><circle cx="200" cy="110" r="70"/><circle cx="200" cy="110" r="100"/></g><path class="sweep" d="M200 110V10A100 100 0 0 1 271 39z" fill="#3A9BB8" opacity=".5"/><g class="blip" fill="#F2C94C"><circle cx="150" cy="70" r="6"/><circle cx="262" cy="140" r="6"/></g><g class="boat" fill="#FBF8DC"><path d="M30 165h80l-14 22H44z"/><path d="M70 120v40H42zM74 135v25h25z"/></g><g class="boat" fill="#F2C94C"><rect x="300" y="35" width="70" height="18" rx="9"/><path d="M325 35v-14h18v14z"/></g></svg>
<p>Use letters, numbers and clues to find your partner’s ships.</p></div><div class="cards">${[['learn', 'Meet the grid and the rules.'], ['try', 'Make your own puzzle and share it.'], ['missions', 'Three missions. Finish one to open the next.'], ['challenge', 'Clue puzzle and mini fleet.']].map(([k, d]) => `<a href="#${k}"><h2>${TITLE[k]}</h2>${d}</a>`).join('')}</div>`;
V.learn = el => {
  let k = 0; const titles = ['Meet the grid', 'Your five ships', 'Hit or miss', 'Smart guess', 'Think like a computer'];
  function draw() {
    el.innerHTML = `<h1>Learn</h1><div class="center">${titles.map((t, i) => `<button data-k="${i}" aria-pressed="${i == k}">${i + 1}. ${t}</button>`).join('')}</div><div id="s" style="max-width:520px;margin:auto"></div>${k == 4 ? '<p class="center hand">Now you are ready. Do try the game!</p>' : ''}<div class="center">${k ? '<button id="bk">Back</button>' : ''}<button class="alt" id="nx">${k < 4 ? 'Next' : 'Try the game'}</button></div>`; const jump = d => { k += d; draw(); scrollTo(0, 0) }; el.querySelector('#nx').onclick = () => k < 4 ? jump(1) : location.hash = 'try'; if (k) el.querySelector('#bk').onclick = () => jump(-1); el.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { k = +b.dataset.k; draw() });
    const s = el.querySelector('#s');
    if (k == 1) return placer(s, 9, LENS, () => s.querySelector('#say').textContent = 'Great! All five ships are straight, inside the grid and not overlapping.', 'Place ships of 5, 4, 3, 3 and 2 squares');
    const next = () => el.querySelector('#nx').click(), sunk = t => pop(`<div class="cheer">${I.star}</div><h2>The ship has sunk!</h2><p>${t}</p>`, [['Go to next', next], ['Stay here', () => { }]]);
    if (k == 4) {
      const steps = ['Choose a square you have not called yet.', 'Say the coordinate clearly.', 'Listen for Hit or Miss.', 'Mark the answer on your opponent grid.', 'Look at your clues before choosing your next coordinate.'];
      const learn = () => { s.innerHTML = `<p>A clear set of steps for solving a problem is called an <b>algorithm</b>. The order matters.</p><p>A miss tells you no ship is in that square. A hit tells you part of a ship is there. Computers also keep track of what they checked, then decide what to do next.</p><div class="panel"><b>A computer-like turn</b><ol>${steps.map(x => `<li>${x}</li>`).join('')}</ol></div><div class="center"><button id="go">Now put the steps in order</button></div>`; s.querySelector('#go').onclick = play };
      const play = () => {
        let slot = [null, null, null, null, null], sel = null, marks = [], msg = 'Drag each step into a box on the right. Or tap a step, then tap a box.';
        const put = (i, n) => { const from = slot.indexOf(i); if (from >= 0) slot[from] = slot[n]; slot[n] = i; sel = null; marks = []; show() };
        const card = i => `<button class="card" data-c="${i}" aria-pressed="${sel == i}">${steps[i]}</button>`;
        const show = () => {
          if (!s.isConnected) return; s.innerHTML = `<p id="say" role="status">${msg}</p><div class="order"><div>${[2, 4, 0, 3, 1].filter(i => !slot.includes(i)).map(card).join('')}</div><div>${slot.map((i, n) => `<div class="slot ${marks[n] || ''}" data-n="${n}" tabindex="0" aria-label="Box ${n + 1}"><b>${n + 1}</b>${i == null ? '' : card(i)}</div>`).join('')}</div></div><div class="center"><button class="alt" id="sub">Submit</button><button id="r">Start again</button><button id="see">Read the lesson again</button></div>`;
          s.querySelectorAll('[data-c]').forEach(b => { const i = +b.dataset.c; b.onpointerdown = e => drag(e, `<div class="card float">${steps[i]}</div>`, 60, 20, () => { }, (x, y) => { const t = document.elementFromPoint(x, y)?.closest('[data-n]'); if (t) put(i, +t.dataset.n) }); b.onclick = e => { e.stopPropagation(); if (dragged) return; const n = b.closest('[data-n]'); if (sel != null && sel != i && n) return put(sel, +n.dataset.n); sel = i; show() } });
          s.querySelectorAll('[data-n]').forEach(z => { z.onclick = () => { if (sel != null && !dragged) put(sel, +z.dataset.n) }; z.onkeydown = e => { if (e.target == z && e.key == 'Enter') z.click() } });
          s.querySelector('#r').onclick = play; s.querySelector('#see').onclick = learn;
          s.querySelector('#sub').onclick = () => { if (slot.includes(null)) { msg = 'Fill all five boxes first.'; return show() } marks = slot.map((i, n) => i == n ? 'ok' : 'no'); const right = marks.filter(m => m == 'ok').length; msg = right == 5 ? 'That is a computer-like turn!' : `${right} of 5 are in the right box. Move the red ones.`; show(); if (right == 5) pop('<h2>Yay, you solved it!</h2><p>You built the algorithm. Do try the game!</p>', [['Try the game', next]]) }
        };
        show()
      };
      return learn()
    }
    const info = ['Every square has an address called a coordinate. Say the letter first, then the number. Tap any square.', '<b>Your job: find and sink the hidden ship.</b> It is 3 squares long and lies somewhere in rows A to E. Tap a square to call it. A circle means Hit. A cross means Miss. The ship sinks when all 3 squares are hit.', null, '<b>Your job: sink the 3-square ship.</b> You already have a hit at D5. A ship is a straight line, so try the green squares next to your hits. Never call a square twice.'][k];
    const n = k == 0 ? 9 : k == 2 ? 5 : 9, ship = k == 2 ? [11, 12, 13] : [31, 32, 33]; let m, msg;
    const reset = () => { m = k == 3 ? { 31: 'o' } : {}; msg = ''; show() };
    const show = () => {
      s.innerHTML = `<p>${info}</p><p id="say" role="status">${msg}</p><div></div><button>Start again</button>`; s.lastChild.onclick = reset; const near = k == 3 ? smart(m, [ship], 9) : [];
      board(s.children[2], n, i => {
        if (k == 0) { m = { [i]: 1 }; msg = `${nm(i, n)}: row ${R[i / n | 0]}, column ${i % n + 1}`; return show() }
        if (ship.every(j => m[j] == 'o')) return;
        if (m[i]) msg = `You already called ${nm(i, n)}.`; else if (k == 3 && !near.includes(i)) msg = `${nm(i, n)} is not the smartest call. Pick a green square.`; else { const h = ship.includes(i); m[i] = h ? 'o' : 'x'; msg = `${nm(i, n)} is a ${h ? 'Hit' : 'Miss'}!` }
        const done = ship.every(j => m[j] == 'o'); if (done) msg += ' The ship has sunk!'; show(); if (done) sunk('You found all 3 squares.')
      },
        i => k == 0 ? (m[i] ? { h: I.star } : {}) : { h: m[i] ? I[m[i]] : '', c: near.includes(i) ? 'glow' : '', t: m[i] == 'o' ? 'hit' : m[i] ? 'miss' : '' })
    };
    reset()
  }
  draw()
};
function quiz(el, q, a, why, done, opts) {
  el.innerHTML = `<p><b>${q}</b></p>${opts ? opts.map(o => `<button data-v="${o}">${o}</button>`).join('') : '<input aria-label="Your answer" style="max-width:200px"><button>Check</button>'}<p id="say" role="status"></p>`;
  let won = false; const go = v => { if (won) return; const ok = v.trim().toUpperCase() == a.toUpperCase(); el.querySelector('#say').textContent = ok ? 'Correct!' : (typeof why == 'function' ? why(v) : why); if (ok) won = true; if (ok) setTimeout(done, 600) };
  if (opts) el.querySelectorAll('button').forEach(b => b.onclick = () => go(b.dataset.v)); else { const i = el.querySelector('input'); el.querySelector('button').onclick = () => go(i.value); i.onkeydown = e => { if (e.key == 'Enter') go(i.value) } }
}
function mission1(el, done) {
  const step = S.m1 || 0, next = () => { if (!el.isConnected) return; S.m1 = step + 1; save(); yay(`Question ${step + 1} of 8 is done.`, step < 7 ? 'Next question' : 'Finish', () => mission1(el, done)) };
  if (step > 7) { S.open = Math.max(S.open || 1, 2); save(); return done() }
  el.innerHTML = `<p>Be a grid detective. Step ${step + 1} of 8.</p><div class="q"></div><div class="g" style="max-width:440px"></div>`;
  const q = el.querySelector('.q'), g = el.querySelector('.g'), st = [['B3', 'dot', 'Put a dot at B3.'], ['E7', 'star', 'Put a star at E7.'], ['H2', 'ring', 'Draw a small circle around H2.']];
  const placed = () => Object.fromEntries(st.slice(0, step).map(([c, k]) => [id(c, 9), { h: I[k], t: k }]));
  if (step < 3) {
    const [c, k, t] = st[step]; q.innerHTML = `<p><b>${t}</b> Drag the shape, or just tap the square.</p><div class="dock"><button aria-label="${k}" style="width:64px">${I[k]}</button></div><p id="say" role="status"></p>`;
    let fin = false; const put = i => { if (fin) return; if (i == id(c, 9)) { fin = true; q.querySelector('#say').textContent = 'Correct!'; board(g, 9, put, j => j == i ? { h: I[k] } : placed()[j] || {}); setTimeout(next, 900) } else q.querySelector('#say').textContent = `That is ${nm(i, 9)}. Find row ${c[0]}, then column ${c[1]}.` };
    const b = q.querySelector('button'); b.onpointerdown = e => drag(e, I[k], 22, 22, () => { }, (x, y) => { const i = cellAt(x, y, g); if (i != null) put(i) }); return board(g, 9, put, i => placed()[i] || {})
  }
  board(g, 9, () => { }, i => placed()[i] || {});
  const Q = [['04. Which coordinate is in row D and column 6?', 'D6', 'Slide along row D until you reach column 6. Letter first.'], ['05. What is the letter in the coordinate G4?', 'G', 'The letter names the row. It comes first.'], ['06. What is the number in the coordinate G4?', '4', 'The number names the column. It comes second.'], ['Pause and think: why do we need both a letter and a number?', 'The letter gives the row and the number gives the column', 'Think: what does each one tell you?', ['The letter gives the row and the number gives the column', 'Two are more fun to say', 'The number tells which player']], ['Could the letter E by itself tell us exactly which square to find?', 'No', 'Count the squares in row E.', ['Yes', 'No']]][step - 3];
  quiz(q, Q[0], Q[1], Q[2], next, Q[3])
}
V.missions = el => {
  let cur = S.open || 1;
  function draw() {
    const open = S.open || 1; el.innerHTML = `<h1>Missions</h1><div class="center">${['Grid detective', 'Play, notice, record', 'Find the mistake'].map((t, i) => `<button data-m="${i + 1}" aria-pressed="${cur == i + 1}" ${i + 1 > open ? 'disabled' : ''}>${i + 1}. ${t}${i + 1 > open ? ' (locked)' : ''}</button>`).join('')}<button id="rs">Restart missions</button></div><div id="m"></div>`;
    el.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { token++; cur = +b.dataset.m; draw() }); el.querySelector('#rs').onclick = () => { token++; delete S.open; delete S.m1; save(); cur = 1; draw() };
    const m = el.querySelector('#m');
    if (cur == 1) mission1(m, () => { m.innerHTML = '<div class="panel center"><h2>Grid detective complete!</h2><button id="n">Go to Mission 2</button><button id="a">Play Mission 1 again</button></div>'; m.querySelector('#n').onclick = () => { cur = 2; draw() }; m.querySelector('#a').onclick = () => { S.m1 = 0; save(); draw() }; el.querySelector('[data-m="2"]').disabled = false; el.querySelector('[data-m="2"]').textContent = '2. Play, notice, record' });
    if (cur == 2) { m.innerHTML = '<p>Play a full game. Write what you notice after each turn. Finish the game to open Mission 3.</p><div></div>'; game(m.lastChild, { onEnd: () => { S.open = 3; save(); setTimeout(() => { if (m.isConnected) yay('You played a full game. Mission 3 is open.', 'See my record', () => { }) }, 900); const b = el.querySelector('[data-m="3"]'); b.disabled = false; b.textContent = '3. Find the mistake' } }) }
    if (cur == 3) {
      const L = ['Call F2.', 'Mark the answer.', 'Call F2 again.', 'Mark the answer.', 'Choose a new coordinate.'];
      m.innerHTML = `<p>One step is not helpful. Tap the step that should change.</p>${L.map((t, i) => `<button data-l="${i}">0${i + 1} ${t}</button><br>`).join('')}<p id="say" role="status"></p><div id="f" hidden></div>`;
      m.querySelectorAll('[data-l]').forEach(b => b.onclick = () => {
        const ok = b.dataset.l == 2; m.querySelector('#say').textContent = ok ? 'Yes! F2 was already called. Now pick a better step.' : 'That step helps. Look for a repeated call.'; if (!ok) return; const f = m.querySelector('#f'); if (!f.hidden) return; yay('Step 03 repeats a call.', 'Next question', () => { f.hidden = false });
        quiz(f, 'Write a better step: choose one.', 'Call a square I have not called yet', 'That would not give a new clue.', () => { if (!f.isConnected) return; yay('That step gives a new clue.', 'Make my rule', () => { }); f.innerHTML = `<h2>Make your own smart-guess rule</h2>${['After a hit, I will check a nearby square.', 'I will look at my record before every call.', 'I will not call the same coordinate twice.'].map(r => `<label><input type="radio" name="r" style="width:auto" ${S.rule == r ? 'checked' : ''} value="${r}"> ${r}</label><br>`).join('')}<label>My own rule<input id="own" value="${esc(S.own || '')}"></label><label>After your next game: did your rule help? How?<textarea id="did">${esc(S.did || '')}</textarea></label><p>Saved on this device as you type.</p><button id="fin">Save my rule</button><p id="rs2" role="status"></p>`; f.querySelector('#fin').onclick = () => S.rule || S.own?.trim() ? yay('Your smart-guess rule is saved. Try it in your next game.', 'Done', () => { }) : f.querySelector('#rs2').textContent = 'Tick a rule or write your own first.'; f.oninput = e => { const x = e.target; S[x.name == 'r' ? 'rule' : x.id] = x.value; save() } }, ['Call F2 one more time', 'Call a square I have not called yet', 'Stop marking answers'])
      })
    }
  }
  draw()
};
V.challenge = el => {
  el.innerHTML = `<h1>Challenge</h1><h2>A clue puzzle</h2><p>You called D3 and D4. Both were hits. You then called D2 and it was a miss.</p><div style="max-width:300px" id="g"></div><div id="q"></div><button id="r">Try again</button><h2>Mini Battleship puzzle</h2><p>Use a 5×5 grid. Hide one 3-square ship and one 2-square ship.</p><div id="mini"></div><div class="panel"><h2>Talk about it</h2>${['How did your opponent grid help you?', 'After a hit, why did nearby squares become interesting?', 'What information did a miss give you?', 'Which rule helped you make a smart guess?'].map((t, i) => `<label>${i + 1}. ${t}<textarea data-t="${i}">${esc(S['t' + i] || '')}</textarea></label>`).join('')}</div>`;
  const clue = () => {
    board(el.querySelector('#g'), 5, () => { }, i => ({ 16: { h: I.x }, 17: { h: I.o }, 18: { h: I.o } })[i] || {}); quiz(el.querySelector('#q'), 'Which coordinate could be a sensible next guess?', 'D5', '', () => { const q = el.querySelector('#q'); if (!q) return; board(el.querySelector('#g'), 5, () => { }, i => ({ 16: { h: I.x }, 17: { h: I.o }, 18: { h: I.o }, 19: { c: 'glow' } })[i] || {}); q.innerHTML = '<p><b>D5 is sensible.</b> The ship lies across row D, and D2 is a miss, so look to the right.</p><label>Explain your choice<textarea></textarea></label>' }, ['C4', 'D5', 'D2']);
    el.querySelector('#q').querySelectorAll('button').forEach(b => { const old = b.onclick; b.onclick = () => { old(); if (b.dataset.v != 'D5') el.querySelector('#q #say').textContent = b.dataset.v == 'D2' ? 'D2 was already called. It was a miss.' : 'D3 and D4 are in a line across row D. Follow the line.' } })
  };
  clue(); el.querySelector('#r').onclick = clue; game(el.querySelector('#mini'), { n: 5, lens: [3, 2] }); el.querySelectorAll('[data-t]').forEach(x => x.oninput = () => { S['t' + x.dataset.t] = x.value; save() })
};
function decode(s) {
  const [n, ...f] = (s || '').split('.'); const N = +n; if (!(Number.isInteger(N) && N >= 4 && N <= 12) || !f.length || f.length > 5) return; const F = f.map(x => x.split('-').map(Number));
  const ok = F.every(s => s.length > 1 && s.length < 6 && s.every(i => Number.isInteger(i) && i >= 0 && i < N * N) && [1, N].some(d => s.every((v, k) => v == s[0] + k * d) && (d == N || (s[0] / N | 0) == (s.at(-1) / N | 0)))) && new Set(F.flat()).size == F.flat().length; return ok ? { n: N, F } : undefined
}
V.try = (el, arg) => {
  const p = decode(arg); el.innerHTML = '<div class="night"><h1>Night sea</h1><div id="t"></div></div>'; const t = el.querySelector('#t');
  if (arg) { if (!p) { t.innerHTML = '<p>This puzzle link is broken. Ask for a new one.</p><a class="btn" href="#try">Make a puzzle</a>'; return } t.innerHTML = '<p>A friend hid some ships. Find them all!</p><div></div><a class="btn" href="#try">Make my own</a>'; return game(t.children[1], { n: p.n, lens: p.F.map(s => s.length), puzzle: p.F }) }
  const fleet = n => n > 8 ? LENS : n > 6 ? [4, 3, 2] : [3, 2]; let n = 7;
  t.innerHTML = '<p>Make your own sea. Slide to pick n for an n×n grid.</p><label><b id="lab"></b><input type="range" id="n" min="4" max="12" value="7"></label><div id="pv" style="max-width:260px;margin:auto"></div><div class="cols"><div class="center"><button id="mk">Make a puzzle</button><p>Hide ships yourself, then send the link to a friend. Your friend has to find them.</p></div><div class="center"><button id="pl">Free play</button><p>Play a game right now, against the computer or a partner beside you.</p></div></div><div id="w"></div>'; const w = t.querySelector('#w');
  const show = () => { token++; w.innerHTML = ''; t.querySelector('#lab').textContent = `n = ${n}: a ${n}×${n} grid with ships of ${fleet(n).join(', ')} squares`; board(t.querySelector('#pv'), n, () => { }, () => ({}), 'Preview') }; show();
  t.querySelector('#n').oninput = e => { n = +e.target.value; show() };
  t.querySelector('#mk').onclick = () => { token++; const size = n; placer(w, size, fleet(size), F => { const url = location.href.split('#')[0] + '#try/' + size + '.' + F.map(s => s.join('-')).join('.'); w.innerHTML = `<h2>Share your puzzle</h2><input readonly aria-label="Puzzle link" value="${url}"><button id="c">Copy link</button><a class="btn" href="${url}">Play it</a><p id="say" role="status">The link holds your ship positions.</p>`; w.querySelector('#c').onclick = () => { w.querySelector('input').select(); (navigator.clipboard?.writeText(url) || Promise.reject()).then(() => w.querySelector('#say').textContent = 'Copied!', () => w.querySelector('#say').textContent = 'Copy the selected link.') } }, 'Hide your ships') };
  t.querySelector('#pl').onclick = () => { token++; game(w, { n, lens: fleet(n) }) }
};
V.downloads = el => el.innerHTML = '<h1>Downloads</h1><div class="cards">' + [['chapter', 'Chapter PDF'], ['game-board', 'Game board template']].map(([f, t]) => `<a href="${f}.pdf" download><h2>${t}</h2>Download PDF</a>`).join('') + '</div>';
function route() {
  const [p, arg] = location.hash.slice(1).split('/'); const k = PAGES.includes(p) ? p : 'home'; token++; $('#pop').hidden = true;
  $('#nav').innerHTML = PAGES.map(x => `<a href="#${x}" ${x == k ? 'aria-current="page"' : ''}>${TITLE[x]}</a>`).join(''); $('#nav').className = ''; $('#menu').setAttribute('aria-expanded', false);
  main.innerHTML = '<div></div>'; V[k](main.firstChild, arg); scrollTo(0, 0)
}
$('#menu').onclick = () => $('#menu').setAttribute('aria-expanded', $('#nav').classList.toggle('open')); onhashchange = route; route();