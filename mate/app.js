/* Hello Babi Mate: interfaccia. Logica in math.js, percorso in course.js.
   Ogni esercizio disegna la sua domanda (q) e la risposta (a); la tastierina numerica è sullo schermo.
   Gli esercizi guidati (casetta, trenino) correggono passo per passo; gli altri danno l'esito alla fine. */
(() => {
  'use strict';
  const M = window.MATE, C = window.MATE_COURSE;
  const { levels, units, lessons } = C;
  const unitById = Object.fromEntries(units.map((u) => [u.id, u]));
  const KEY = 'hello-babi-mate-v1';
  const app = document.getElementById('app');
  const rng = Math.random;
  const pick = (a) => M.pick(rng, a);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (sel, el = document) => el.querySelector(sel);
  const $$ = (sel, el = document) => Array.from(el.querySelectorAll(sel));
  const SG = M.SIGN;

  /* ---------------- Stato salvato ---------------- */
  const defaults = () => ({ v: 2, done: {}, stats: {}, errs: [], diag: {}, stickers: 0, seen: {}, played: 0, settings: { read: true, sound: true, unlockAll: false } });
  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const s = JSON.parse(raw);
        if (s && typeof s.done === 'object') {
          const d = defaults();
          // v1 salvava le lezioni per numero: le converte negli id stabili.
          if ((s.v || 1) < 2) {
            const done = {};
            for (const [n, st] of Object.entries(s.done)) { const id = C.v1Ids[Number(n) - 1]; if (id) done[id] = st; }
            s.done = done; s.v = 2;
          }
          return { ...d, ...s, settings: { ...d.settings, ...(s.settings || {}) } };
        }
      }
    } catch (e) { /* si parte da zero */ }
    return defaults();
  }
  let S = load();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignora */ } }
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) { /* ignora */ }

  /* ---------------- Voce (italiano) e suoni ---------------- */
  function forSpeech(t) {
    return String(t)
      .replace(/[\u{1F000}-\u{1FAFF}\u2600-\u27BF\uFE0F]/gu, ' ')
      .replace(/\b1 da\b/g, '1 decina').replace(/(\d+) da\b/g, '$1 decine').replace(/(\d+) u\b/g, '$1 unità')
      .replace(/−/g, ' meno ').replace(/\+/g, ' più ').replace(/=/g, ' fa ').replace(/→/g, ', ').replace(/✕/g, ' x ')
      .replace(/\s+/g, ' ').trim();
  }
  const Voice = {
    list: [], ok: 'speechSynthesis' in window,
    load() { if (this.ok) this.list = speechSynthesis.getVoices() || []; },
    pick() {
      const it = this.list.filter((v) => /^it/i.test(v.lang || ''));
      return it.find((v) => /enhanced|premium|natural/i.test(v.name)) || it.find((v) => /alice|federica|elsa/i.test(v.name)) || it[0] || null;
    },
    say(text) {
      if (!this.ok || !text) return;
      try {
        speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(forSpeech(text));
        const v = this.pick(); if (v) u.voice = v;
        u.lang = v ? v.lang : 'it-IT';
        u.rate = 0.92; u.pitch = 1.05;
        speechSynthesis.speak(u);
      } catch (e) { /* ignora */ }
    },
    stop() { if (this.ok) try { speechSynthesis.cancel(); } catch (e) { /* ignora */ } },
  };
  Voice.load();
  if (Voice.ok) speechSynthesis.onvoiceschanged = () => Voice.load();
  const autoSay = (t) => { if (S.settings.read) setTimeout(() => Voice.say(t), 250); };

  let ac = null;
  function tone(f, d, type, vol, delay) {
    if (!S.settings.sound) return;
    try {
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
      const t0 = ac.currentTime + (delay || 0), o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t0);
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
      o.connect(g).connect(ac.destination); o.start(t0); o.stop(t0 + d + 0.05);
    } catch (e) { /* ignora */ }
  }
  const sfx = {
    ok: () => { tone(988, 0.12, 'triangle', 0.12); tone(1480, 0.22, 'triangle', 0.1, 0.09); },
    no: () => tone(300, 0.25, 'sine', 0.08),
    tap: () => tone(660, 0.08, 'sine', 0.06),
    win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.25, 'triangle', 0.1, i * 0.1)),
  };

  const PRAISE = ['Bravissima!', 'Evviva!', 'Giusto!', 'Super!', 'Che brava!', 'Perfetto!', 'Sì, così!', 'Grande Babi!', 'Wow!'];
  const SOFT = ['Quasi!', 'Niente paura!', 'Proviamo a capire', 'Tranquilla!', 'Guardiamo insieme'];
  const STICKERS = ['🐴', '🐰', '🦄', '🥕', '🌸', '⭐', '🐎', '🐇', '🍀', '🌈', '🎀', '🍓', '🦋', '🌻', '🐣', '🎠', '👑', '💖', '🍄', '🐞', '🌷', '🍒', '🧁', '🐿️', '🦔', '🐢', '🐝', '🌙', '☀️', '🍎'];
  const ICON = {
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.4 5 5 6.4 10.6 12 5 17.6 6.4 19l5.6-5.6 5.6 5.6 1.4-1.4-5.6-5.6L19 6.4 17.6 5 12 10.6 6.4 5Z"/></svg>',
    speaker: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 4V5L7 9H3Zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4ZM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6Z"/></svg>',
  };
  const starsHtml = (n) => [0, 1, 2].map((i) => `<span class="${i < n ? '' : 'off'}">★</span>`).join('');
  const sayBtn = (text, label = 'Ascolta') => `<button class="say-btn" data-say="${esc(text)}" aria-label="${label}">${ICON.speaker}</button>`;
  function bindSay(root = document) { $$('[data-say]', root).forEach((b) => b.addEventListener('click', () => Voice.say(b.dataset.say))); }

  /* ================= Disegni ================= */
  // Cornici del 10: 2 file da 5. + : rosa poi verde. − : quelli tolti sono barrati.
  function frames({ a, b, op, bridge }) {
    const total = op === '+' ? a + b : a;
    const n = total > 10 ? 2 : 1;
    const cell = (i) => {
      if (op === '+') return i < a ? 'p' : i < a + b ? 'g' : '';
      return i < a ? (i >= a - b ? 'x' : 'p') : '';
    };
    const fr = (k) => `<div class="frame">${Array.from({ length: 10 }, (_, j) => `<i class="${cell(k * 10 + j)}"></i>`).join('')}</div>`;
    let cap;
    if (op === '+') cap = bridge && a < 10 && a + b > 10 ? `${a} + ${10 - a} = 10, poi 10 + ${b - (10 - a)} = ${a + b}` : `${a} + ${b} = ${a + b}`;
    else cap = a > 10 && a - b < 10 ? `${a} − ${a - 10} = 10, poi 10 − ${b - (a - 10)} = ${a - b}` : `${a} − ${b} = ${a - b}`;
    return `<figure class="demo"><div class="frames">${Array.from({ length: n }, (_, k) => fr(k)).join('')}</div><figcaption>${cap}</figcaption></figure>`;
  }
  function frame10(n, cap = true) {
    return `<figure class="demo"><div class="frames"><div class="frame">${Array.from({ length: 10 }, (_, j) => `<i class="${j < n ? 'p' : 'q'}"></i>`).join('')}</div></div>${cap ? `<figcaption>${n} + ${10 - n} = 10</figcaption>` : ''}</figure>`;
  }
  // Abaco: decine rosse, unità blu, come a scuola. Con più di 9 unità si vede il gruppo da 10 (il cambio).
  function abaco({ t, u, swap, borrow, num }, cap) {
    const W = 260, H = 236, base = 196, top = 26;
    const rod = (x, n, color, cls) => {
      const sp = Math.min(17, (base - top - 8) / Math.max(n, 1));
      const ry = Math.max(4, Math.min(10, sp * 0.62));
      let out = `<line x1="${x}" y1="${top}" x2="${x}" y2="${base}" stroke="#b9937a" stroke-width="5" stroke-linecap="round"/>`;
      for (let i = 0; i < n; i++) out += `<ellipse class="${cls}" cx="${x}" cy="${base - 8 - i * sp}" rx="27" ry="${ry}" fill="${color}" stroke="rgba(0,0,0,.18)" stroke-width="1.5"/>`;
      if ((swap || borrow) && n >= 10 && color === 'var(--u)') {
        const y1 = base - 8 - 9 * sp - ry - 3, y2 = base - 8 + ry + 3;
        out += `<rect x="${x - 36}" y="${y1}" width="72" height="${y2 - y1}" rx="12" fill="none" stroke="var(--sun-deep)" stroke-width="3.5" stroke-dasharray="7 5"/>`;
        out += `<text x="${x + 44}" y="${(y1 + y2) / 2 + 6}" class="ab-note">${borrow ? '1 da rotta' : '= 1 da'}</text>`;
      }
      return out;
    };
    const svg = `<svg class="abaco" viewBox="0 0 ${W + 70} ${H}" role="img" aria-label="Abaco con ${t} decine e ${u} unità">
      <rect x="20" y="${base}" width="${W - 30}" height="22" rx="8" fill="#d7a77d"/>
      ${rod(80, t, 'var(--da)', 'bd')}${rod(180, u, 'var(--u)', 'bu')}
      <text x="80" y="${H - 2}" class="ab-l da">da</text><text x="180" y="${H - 2}" class="ab-l u">u</text></svg>`;
    return `<figure class="demo">${svg}${cap ? `<figcaption>${cap}</figcaption>` : num ? `<figcaption>${t} da e ${u} u = ${t * 10 + u}</figcaption>` : ''}</figure>`;
  }
  // Linea dei numeri con i salti (avanti rosa, indietro lilla). Il coniglietto parte dal numero di partenza.
  function line({ from, to, start, jumps = [], labels }) {
    const W = 660, pad = 26, n = to - from, step = (W - 2 * pad) / n, y = 104;
    const x = (v) => pad + (v - from) * step;
    let ticks = '';
    for (let v = from; v <= to; v++) {
      const big = v % 10 === 0 || n <= 24;
      ticks += `<line x1="${x(v)}" y1="${y - (v % 10 === 0 ? 10 : 6)}" x2="${x(v)}" y2="${y + (v % 10 === 0 ? 10 : 6)}" stroke="var(--ink)" stroke-width="${v % 10 === 0 ? 2.5 : 1.5}"/>`;
      if (big) ticks += `<text x="${x(v)}" y="${y + 32}" class="nl-t${v === start ? ' st' : ''}">${v}</text>`;
    }
    const arcs = jumps.map(([p, q, lab], i) => {
      const back = q < p, h = 22 + Math.min(46, Math.abs(q - p) * step * 0.22);
      const mx = (x(p) + x(q)) / 2;
      const text = labels ? String(i + 1) : (lab || (back ? `−${p - q}` : `+${q - p}`));
      return `<path d="M${x(p)} ${y - 4} Q${mx} ${y - 4 - h * 2} ${x(q)} ${y - 4}" fill="none" stroke="${back ? 'var(--lilac)' : 'var(--pink)'}" stroke-width="3.5" marker-end="url(#ah${back ? 'b' : 'f'})"/>
        <text x="${mx}" y="${y - h - 10}" class="nl-j ${back ? 'b' : ''}">${esc(text)}</text>`;
    }).join('');
    const end = jumps.length ? jumps[jumps.length - 1][1] : null;
    return `<figure class="demo"><svg class="nline" viewBox="0 0 ${W} 150" role="img" aria-label="Linea dei numeri">
      <defs><marker id="ahf" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0 0 8 4 0 8Z" fill="var(--pink)"/></marker>
      <marker id="ahb" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0 0 8 4 0 8Z" fill="var(--lilac)"/></marker></defs>
      <line x1="${pad - 10}" y1="${y}" x2="${W - pad + 10}" y2="${y}" stroke="var(--ink)" stroke-width="3"/>${ticks}${arcs}
      ${start != null ? `<circle cx="${x(start)}" cy="${y}" r="8" fill="var(--carrot)"/>` : ''}
      ${end != null ? `<circle cx="${x(end)}" cy="${y}" r="8" fill="var(--meadow)"/>` : ''}</svg></figure>`;
  }
  // La casetta da/u come nelle schede: tetto per il riporto, cifre rosse (da) e blu (u).
  function house(c, o = {}) {
    const ta = c.a >= 10 ? M.T(c.a) : '', ua = M.U(c.a), tb = c.b >= 10 ? M.T(c.b) : '', ub = M.U(c.b);
    const cell = (v, cls = '') => `<div class="hc ${cls}">${v === '' || v == null ? '' : v}</div>`;
    const roof = o.roofHtml || cell(o.roof || '', 'roofc' + (o.roof ? ' pop' : ''));
    const tensA = o.tensAHtml || (o.borrowed
      ? `<div class="hc da"><s>${ta}</s><sup class="new">${c.tTop}</sup></div>`
      : cell(ta, 'da' + (o.hl === 't' ? ' hl' : '')));
    const unitsA = o.borrowed ? `<div class="hc u"><sup class="pre">1</sup>${ua}</div>` : cell(ua, 'u' + (o.hl === 'u' ? ' hl' : ''));
    const resT = o.resTHtml || cell(o.res && o.res.t != null ? o.res.t : '', 'da res' + (o.res && o.res.t === 0 && c.result < 10 ? ' dim' : ''));
    const resU = o.resUHtml || cell(o.res && o.res.u != null ? o.res.u : '', 'u res');
    const sign = o.signHtml || `<div class="hs sign">${o.signLabel ? `<span>${SG[c.op]}</span><small>${c.op === '+' ? 'metto insieme' : 'tolgo'}</small>` : SG[c.op]}</div>`;
    return `<div class="house ${o.hl ? 'hl-' + o.hl : ''} ${c.op === '-' ? 'minus' : 'plus'}">
      <div class="roof" aria-hidden="true"><i></i></div>
      <div class="hgrid">
        ${roof}<div class="hc"></div><div class="hs"></div>
        <div class="hh da">da</div><div class="hh u">u</div><div class="hs"></div>
        ${tensA}${unitsA}${sign}
        ${cell(tb, 'da' + (o.hl === 't' ? ' hl' : ''))}${cell(ub, 'u' + (o.hl === 'u' ? ' hl' : ''))}<div class="hs">=</div>
        ${resT}${resU}<div class="hs"></div>
      </div></div>`;
  }
  function houseStage(a, op, b, stage) {
    const c = M.column(a, op, b);
    const o = { res: {} };
    if (op === '+') {
      if (stage >= 1) { o.res.u = c.ru; if (c.carry) o.roof = '1'; o.hl = 'u'; }
      if (stage >= 3) { o.res.t = c.rt || ''; o.hl = null; }
    } else {
      if (stage >= 2) { if (c.borrow) o.borrowed = true; o.res.u = c.ru; o.hl = 'u'; }
      if (stage >= 3) { if (c.borrow) o.borrowed = true; o.res.u = c.ru; o.res.t = c.rt === 0 ? '' : c.rt; o.hl = null; }
    }
    if (stage === 0) o.signLabel = true;
    return `<figure class="demo">${house(c, o)}</figure>`;
  }
  function trainHtml(start, arrows, cells) {
    return `<div class="train"><div class="loco"><span aria-hidden="true">🚂</span><b>${start}</b></div>
      ${arrows.map((ar, i) => `<div class="arrow">${cells.arrow ? cells.arrow(i) : `<span class="tag">${SG[ar.op]}${ar.n}</span>`}<i aria-hidden="true">➜</i></div>
        <div class="wagon">${cells.wagon(i)}<span class="wheels" aria-hidden="true"><i></i><i></i></span></div>`).join('')}</div>`;
  }
  function bars({ a, b, diff, small, na = 'Stella', nb = 'Fiocco' }) {
    const sq = (n, cls, extraFrom) => Array.from({ length: n }, (_, i) => `<i class="${cls}${extraFrom != null && i >= extraFrom ? ' extra' : ''}"></i>`).join('');
    return `<figure class="demo"><div class="bars ${small ? 'small' : ''}">
      <div class="brow"><span>${esc(na)}</span><div>${sq(a, 'pa', diff ? b : null)}</div><b>${a}</b></div>
      <div class="brow"><span>${esc(nb)}</span><div>${sq(b, 'pb')}</div><b>${b}</b></div></div>
      ${diff ? `<figcaption>in più: <b>${a} − ${b} = ${a - b}</b></figcaption>` : ''}</figure>`;
  }
  function groups({ k, g, em }) {
    const e = em || (k === 6 ? '🥚' : '🥕');
    return `<figure class="demo"><div class="groups">${Array.from({ length: g }, () => `<div class="grp">${Array.from({ length: k }, () => `<span>${e}</span>`).join('')}</div>`).join('')}</div>
      <figcaption>${Array(g).fill(k).join(' + ')} = ${k * g}</figcaption></figure>`;
  }
  function chartSvg(barsData, max = 16) {
    const W = 600, left = 96, right = 18, rowH = 54, top = 14, H = top + barsData.length * rowH + 40;
    const x = (v) => left + (v / max) * (W - left - right);
    let grid = '';
    for (let v = 0; v <= max; v++) {
      grid += `<line x1="${x(v)}" y1="${top}" x2="${x(v)}" y2="${H - 34}" stroke="#ead6df" stroke-width="${v % 2 ? 1 : 1.8}"/>`;
      grid += `<text x="${x(v)}" y="${H - 12}" class="ch-t">${v}</text>`;
    }
    const rows = barsData.map((b, i) => `<text x="${left - 10}" y="${top + i * rowH + 32}" class="ch-n">${esc(b.name)}</text>
      <rect x="${left}" y="${top + i * rowH + 10}" width="${x(b.v) - left}" height="30" rx="4" fill="url(#hatch)" stroke="#6b4a58" stroke-width="2"/>`).join('');
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Grafico a barre">
      <defs><pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#bfa6b2"/><path d="M0 6 6 0" stroke="#8d7380" stroke-width="1.4"/></pattern></defs>
      ${grid}${rows}<text x="${(left + W) / 2}" y="${H + 2}" class="ch-t"></text></svg>`;
  }
  function tableHtml(d) {
    return `<div class="scroll"><table class="tab"><thead><tr><th></th>${d.names.map((n) => `<th>${esc(n)}</th>`).join('')}</tr></thead>
      <tbody>${d.days.map((day, j) => `<tr><th>${day}</th>${d.names.map((_, i) => `<td>${d.grid[i][j] ? '✕' : ''}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }
  // Il quaderno a quadretti, in stampatello come a scuola: numeri cerchiati, domanda sottolineata, DATI, OPERAZIONE, RISPOSTA.
  function notebook(x) {
    return `<div class="nb"><p class="nb-text">${x.text}</p>
      ${x.dati ? `<div class="nb-h">Dati</div>${x.dati.map((r) => `<div class="nb-row ${r.cur ? 'cur' : ''}">${r.k} = N° ${r.v ? esc(r.v) : '<span class="nb-blank">?</span>'}</div>`).join('')}` : ''}
      ${x.op != null ? `<div class="nb-h">Operazione</div><div class="nb-row op">${x.op}</div>` : ''}
      ${x.resp != null ? `<div class="nb-h">Risposta</div><div class="nb-row">${x.resp || '<span class="nb-blank">?</span>'}</div>` : ''}</div>`;
  }
  function methodDemo(stage) {
    const c = (n) => `<span class="circ">${n}</span>`;
    const q = 'Quanti gattini ci sono in tutto?';
    return `<figure class="demo">${notebook({
      text: `Dei gattini sono in spiaggia. ${c(3)} prendono il sole e ${c(2)} giocano a carte. ${stage >= 2 ? `<span class="und">${q}</span>` : q}`,
      dati: stage >= 3 ? [{ k: 3, v: 'gattini che prendono il sole' }, { k: 2, v: 'gattini che giocano a carte' }, { k: '?', v: 'gattini in tutto' }] : null,
      op: stage >= 4 ? '3 + 2 = 5' : null,
      resp: stage >= 5 ? 'In tutto ci sono 5 gattini.' : null,
    })}</figure>`;
  }
  function demo(d) {
    switch (d.w) {
      case 'method': return methodDemo(d.stage);
      case 'signs': return `<div class="signs"><div class="sgc plus"><b>+</b><span>metto insieme</span><em>🥕🥕 + 🥕 = 🥕🥕🥕</em><small>diventa più grande</small></div>
        <div class="sgc minus"><b>−</b><span>tolgo</span><em>🥕🥕🥕 − 🥕 = 🥕🥕</em><small>diventa più piccolo</small></div></div>`;
      case 'frames': return frames(d);
      case 'frame10': return frame10(d.n);
      case 'pairs': return `<div class="pairs">${[1, 2, 3, 4, 5].map((n) => `<span><b class="pa">${n}</b> + <b class="pb">${10 - n}</b></span>`).join('')}</div>`;
      case 'abaco': return abaco(d, d.u >= 10 ? (d.borrow ? `${d.t} da e ${d.u} u` : d.swap ? `10 u = 1 da` : `${d.u} unità`) : `${d.t} da e ${d.u} u = ${d.t * 10 + d.u}`);
      case 'house': return `<figure class="demo"><div class="house mini"><div class="roof" aria-hidden="true"><i></i></div><div class="hgrid"><div class="hh da">da</div><div class="hh u">u</div><div class="hc da">${M.T(d.n)}</div><div class="hc u">${M.U(d.n)}</div></div></div><figcaption>${M.T(d.n)} da e ${M.U(d.n)} u = ${d.n}</figcaption></figure>`;
      case 'line': return line(d);
      case 'col': return houseStage(d.a, d.op, d.b, d.stage);
      case 'bars': return bars(d);
      case 'groups': return groups(d);
      case 'chart': return `<figure class="demo">${chartSvg(d.bars)}</figure>`;
      default: return `<div class="big-text">${esc(d.text || '')}</div>`;
    }
  }

  /* ================= Navigazione ================= */
  let tab = 'path';
  let run = null;
  function render() {
    if (run) return renderStep();
    if (tab === 'rules') return renderRules();
    if (tab === 'album') return renderAlbum();
    if (tab === 'grown') return renderGrownups();
    return renderPath();
  }
  function tabbar() {
    const b = (id, label, icon) => `<button data-tab="${id}" ${tab === id ? 'aria-current="page"' : ''}><span class="ti" aria-hidden="true">${icon}</span><span>${label}</span></button>`;
    return `<div class="tabbar"><nav>${b('path', 'Gioca', '🐴')}${b('rules', 'Regole', '💡')}${b('album', 'Figurine', '⭐')}${b('grown', 'Per i grandi', '⚙️')}</nav></div>`;
  }
  function bindTabs() { $$('[data-tab]').forEach((b) => b.addEventListener('click', () => { tab = b.dataset.tab; render(); scrollTo(0, 0); })); }
  const unlocked = (l) => S.settings.unlockAll || l.n === 1 || !!S.done[lessons[l.n - 2].id] || !!S.done[l.id];
  const nextLesson = () => lessons.find((l) => !S.done[l.id] && unlocked(l)) || null;
  const totalStars = () => Object.values(S.done).reduce((x, y) => x + y, 0);

  /* ---------------- Mappa ---------------- */
  function renderPath() {
    const nx = nextLesson();
    const nu = nx ? unitById[nx.u] : null;
    const weak = M.weakest(S.stats, Object.keys(S.stats), 3).filter((k) => M.accuracy(S.stats, k) < 0.85);
    const bubble = !S.played
      ? 'Ciao Babi! Sono <b>Fiocco</b>. Ti spiego i trucchi della matematica, uno alla volta. Niente fretta!'
      : nx ? `Adesso: <b>${esc(nu.title)}</b>. ${nx.i === 0 ? 'Prima ti spiego la regola!' : 'Ce la fai!'}` : 'Hai finito tutto il percorso! Fai il ripasso per restare allenata.';
    let map = '';
    for (const lv of levels) {
      map += `<div class="level-banner lv${lv.lv}"><span class="le" aria-hidden="true">${lv.icon}</span><div><small>Livello ${lv.lv}</small><b>${esc(lv.title)}</b><em>${esc(lv.sub)}</em></div></div>`;
      for (const u of units.filter((x) => x.lv === lv.lv)) {
        const ls = lessons.filter((l) => l.u === u.id);
        map += `<div class="unit-head"><span aria-hidden="true">${u.icon}</span>${esc(u.title)}<button class="rule-btn" data-rule="${u.id}">💡 Regola</button></div>
          <div class="trail">${ls.map((l) => {
            const st = S.done[l.id] || 0, open = unlocked(l), isNext = nx && nx.n === l.n;
            return `<div class="node ${st ? 'done' : ''} ${isNext ? 'next' : ''}"><button class="stone" data-lesson="${l.n}" ${open ? '' : 'disabled'} aria-label="Lezione ${l.n}">${open ? l.n : '🔒'}</button>
              <div class="stars">${st ? starsHtml(st) : ''}</div></div>`;
          }).join('')}</div>`;
      }
    }
    app.innerHTML = `<div class="wrap screen home"><div class="side">
        <h1 class="hello">Mate con <span>Babi</span></h1>
        <div class="mascots"><div class="mascot" aria-hidden="true">🐰</div><div class="bubble">${bubble}</div></div>
        ${nx ? `<button class="btn primary block" id="go">Gioca: lezione ${nx.n}</button>` : ''}
        ${Object.keys(S.stats).length ? `<button class="btn soft block" id="review">🔁 Ripasso${weak.length ? `: ${esc(C.SKILL_LABEL[weak[0]])}` : ''}</button>` : ''}
        <div class="counters"><div class="counter"><b>${Object.keys(S.done).length}</b><span>lezioni</span></div>
          <div class="counter"><b>${totalStars()}</b><span>stelle</span></div><div class="counter"><b>${S.stickers}</b><span>figurine</span></div></div>
      </div><div class="map">${map}</div></div>${tabbar()}`;
    bindTabs();
    const go = $('#go'); if (go) go.addEventListener('click', () => startLesson(nx));
    const rv = $('#review'); if (rv) rv.addEventListener('click', startReview);
    $$('[data-lesson]').forEach((b) => b.addEventListener('click', () => startLesson(lessons[Number(b.dataset.lesson) - 1])));
    $$('[data-rule]').forEach((b) => b.addEventListener('click', () => startRule(b.dataset.rule)));
    if (nx) { const el = $(`[data-lesson="${nx.n}"]`); if (el && S.played && innerWidth < 900) el.scrollIntoView({ block: 'center' }); }
  }

  function renderRules() {
    app.innerHTML = `<div class="wrap screen"><h1 class="hello">Le regole di <span>Fiocco</span></h1>
      <p class="lead">Tocca una regola per riascoltarla, con i disegni.</p>
      <div class="list">${units.map((u) => `<button class="rule-row" data-rule="${u.id}"><span class="e" aria-hidden="true">${u.icon}</span><b>${esc(u.title)}</b><small>${esc(u.rule[0].say.slice(0, 70))}…</small></button>`).join('')}</div>
      </div>${tabbar()}`;
    bindTabs();
    $$('[data-rule]').forEach((b) => b.addEventListener('click', () => startRule(b.dataset.rule)));
  }

  function renderAlbum() {
    const n = S.stickers;
    app.innerHTML = `<div class="wrap screen"><h1 class="hello">Le mie <span>figurine</span></h1>
      <p class="lead">Una figurina per ogni lezione finita. Ne hai ${n}!</p>
      <div class="album">${STICKERS.map((s, i) => i < n ? `<div class="sticker">${s}</div>` : `<div class="sticker off">${i + 1}</div>`).join('')}
        ${n > STICKERS.length ? `<div class="sticker">+${n - STICKERS.length}</div>` : ''}</div></div>${tabbar()}`;
    bindTabs();
  }

  /* ---------------- Per i grandi ---------------- */
  function renderGrownups() {
    const skills = Object.keys(S.stats).map((k) => ({ k, acc: M.accuracy(S.stats, k), n: S.stats[k].length })).sort((x, y) => x.acc - y.acc);
    const diag = Object.entries(S.diag).sort((x, y) => y[1] - x[1]);
    const last = S.errs.slice(-10).reverse();
    app.innerHTML = `<div class="wrap screen grown"><h1 class="hello">Per i <span>grandi</span></h1>
      <div class="card"><h3>Come va, abilità per abilità</h3><p>Percentuale di risposte giuste al primo colpo, sulle ultime 12 di ogni abilità.</p>
        ${skills.length ? skills.map((s) => `<div class="meter"><span>${esc(C.SKILL_LABEL[s.k] || s.k)}</span><div><i style="width:${Math.round(s.acc * 100)}%" class="${s.acc < 0.6 ? 'low' : s.acc < 0.85 ? 'mid' : ''}"></i></div><b>${Math.round(s.acc * 100)}%</b></div>`).join('') : '<p>Ancora niente: si riempie giocando.</p>'}</div>
      <div class="card"><h3>Gli errori che fa di più</h3>
        ${diag.length ? diag.map(([k, v]) => `<div class="drow"><span>${esc(M.DIAG_LABEL[k] || k)}</span><b>${v}</b></div>`).join('') : '<p>Nessun errore registrato.</p>'}
        ${last.length ? `<h3>Ultimi sbagli</h3><div class="errs">${last.map((e) => `<span>${esc(e.q)} → <s>${esc(e.a)}</s></span>`).join('')}</div>` : ''}</div>
      <div class="card"><h3>Impostazioni</h3>
        ${toggle('read', 'Leggi ad alta voce consegne e regole')}${toggle('sound', 'Suoni')}${toggle('unlockAll', 'Sblocca tutte le lezioni')}
        <button class="btn soft" id="voice">${ICON.speaker} Prova la voce</button>
        <p>${Voice.ok ? (Voice.pick() ? 'Voce italiana: ' + esc(Voice.pick().name) : 'Nessuna voce italiana trovata: su iPad vai in Impostazioni › Accessibilità › Contenuti letti › Voci › Italiano.') : 'Questo browser non sa leggere ad alta voce.'}</p></div>
      <div class="card"><h3>Come funziona</h3><p>Ogni capitolo comincia con una regola spiegata con l'abaco, la casetta da/u, la linea dei numeri o le cornici del 10. Gli esercizi sbagliati tornano nella stessa lezione; nel ripasso tornano le abilità più deboli. Quando sbaglia, l'app riconosce l'errore (segno, riporto, prestito…) e glielo spiega. Niente cronometro.</p>
        <button class="btn ghost" id="reset">Ricomincia da capo</button></div>
      </div>${tabbar()}`;
    bindTabs();
    $$('.switch').forEach((b) => b.addEventListener('click', () => { const k = b.dataset.set; S.settings[k] = !S.settings[k]; save(); renderGrownups(); }));
    $('#voice').addEventListener('click', () => Voice.say('Ciao Babi! 8 + 5 = 13. Bravissima!'));
    $('#reset').addEventListener('click', () => confirmSheet('Cancellare tutti i progressi?', 'Lezioni, stelle e figurine tornano a zero.', 'Sì, cancella', () => { S = defaults(); save(); render(); }));
  }
  const toggle = (k, label) => `<div class="toggle"><span>${label}</span><button class="switch" role="switch" aria-checked="${!!S.settings[k]}" data-set="${k}" aria-label="${label}"></button></div>`;
  function confirmSheet(title, note, yes, onYes) {
    const el = document.createElement('div');
    el.className = 'sheet neutral';
    el.innerHTML = `<div class="in"><div class="who"><span class="m" aria-hidden="true">🐰</span><h3>${title}</h3></div><p class="note">${note}</p>
      <button class="btn go block" id="no">No, resto qui</button><button class="btn ghost block" id="yes">${yes}</button></div>`;
    document.body.appendChild(el);
    $('#no', el).addEventListener('click', () => el.remove());
    $('#yes', el).addEventListener('click', () => { el.remove(); onYes(); });
  }

  /* ================= Lezione ================= */
  function itemsToSteps(items) {
    const out = [];
    for (const [k, n, p] of items) for (let j = 0; j < n; j++) out.push({ t: 'ex', k, p, skill: C.skillOf(k, p) });
    return out;
  }
  function startLesson(lesson) {
    const u = unitById[lesson.u];
    const steps = [];
    if (lesson.i === 0 || !S.seen[u.id]) steps.push({ t: 'rule', u: u.id });
    steps.push(...itemsToSteps(lesson.items));
    // Due esercizi di ripasso sulle abilità più deboli, se ce ne sono.
    const mine = new Set(steps.map((s) => s.skill));
    M.weakest(S.stats, Object.keys(S.stats).filter((k) => !mine.has(k)), 2)
      .filter((k) => M.accuracy(S.stats, k) < 0.85)
      .forEach((k) => steps.push({ t: 'ex', k: C.REVIEW[k][0], p: C.REVIEW[k][1], skill: k, review: true }));
    beginRun({ lesson, steps });
  }
  function startReview() {
    const known = Object.keys(S.stats);
    const weak = M.weakest(S.stats, known, 3);
    const pool = weak.length ? weak : known;
    const steps = [];
    for (let i = 0; i < 8; i++) { const k = pool[i % pool.length]; steps.push({ t: 'ex', k: C.REVIEW[k][0], p: C.REVIEW[k][1], skill: k }); }
    beginRun({ lesson: null, steps: M.shuffle(steps, rng) });
  }
  function startRule(uid) { beginRun({ lesson: null, ruleOnly: true, steps: [{ t: 'rule', u: uid }] }); }
  function beginRun(r) {
    run = { ...r, i: 0, mistakes: 0, retried: {}, settled: false };
    renderStep();
  }
  function shell(extraCls = '') {
    const pct = Math.round((run.i / run.steps.length) * 100);
    return `<div class="wrap lesson"><div class="topbar"><button class="icon-btn" id="quit" aria-label="Esci">${ICON.close}</button>
      <div class="track" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i><span class="runner" style="left:${pct}%" aria-hidden="true">🐴</span></div><span class="goal" aria-hidden="true">🏆</span></div>
      <div class="ex ${extraCls}" id="ex"><div class="kicker" id="kick"></div><div class="q" id="q"></div><div class="a" id="a"></div></div></div>`;
  }
  function renderStep() {
    if (run.i >= run.steps.length) return finish();
    const st = run.steps[run.i];
    run.settled = false;
    run.key = null;
    Voice.stop();
    if (st.t === 'rule') return renderRule(st);
    app.innerHTML = shell();
    $('#quit').addEventListener('click', askQuit);
    const ex = KIND[st.k](st);
    run.ex = ex;
    kicker(ex.kicker, ex.say || ex.kicker, ex.quiet);
    ex.paint();
    scrollTo(0, 0);
  }
  function kicker(text, speech, quiet) {
    $('#kick').innerHTML = `<span>${text}</span>${sayBtn(speech || text)}`;
    bindSay($('#kick'));
    if (!quiet) autoSay(speech || text);
  }
  function put(q, a, wide) {
    $('#ex').classList.toggle('wide', !!wide);
    $('#q').innerHTML = q; $('#a').innerHTML = a;
    bindSay($('#q')); bindSay($('#a'));
    bindFields();
  }
  function next() { run.i += 1; renderStep(); }
  function askQuit() {
    confirmSheet('Vuoi smettere?', 'Quello che hai già fatto resta salvato.', 'Esco', () => { run = null; Voice.stop(); render(); });
    $('.sheet #no').textContent = 'Continuo a giocare';
  }

  /* ---------------- Regola (slide) ---------------- */
  function renderRule(st) {
    const u = unitById[st.u];
    let k = st.k || 0;
    const slide = u.rule[k];
    app.innerHTML = `<div class="wrap lesson"><div class="topbar"><button class="icon-btn" id="quit" aria-label="Esci">${ICON.close}</button>
      <div class="dots">${u.rule.map((_, i) => `<i class="${i <= k ? 'on' : ''}"></i>`).join('')}</div><span class="goal" aria-hidden="true">${u.icon}</span></div>
      <div class="ex rule" id="ex"><div class="kicker">La regola di Fiocco: ${esc(u.title)}</div>
        <div class="q">${demo(slide.demo)}</div>
        <div class="a"><div class="mascot-talk"><span class="m" aria-hidden="true">🐰</span><p class="talk">${esc(slide.say)}</p></div>
          <div class="row-btns"><button class="btn soft" data-say="${esc(slide.say)}">${ICON.speaker} Ascolta di nuovo</button></div>
          <div class="row-btns">${k ? '<button class="btn ghost" id="back">Indietro</button>' : ''}
          <button class="btn go" id="fwd">${k < u.rule.length - 1 ? 'Avanti' : run.ruleOnly ? 'Ho capito!' : 'Ho capito, giochiamo!'}</button></div></div></div></div>`;
    bindSay(app);
    autoSay(slide.say);
    $('#quit').addEventListener('click', askQuit);
    const b = $('#back'); if (b) b.addEventListener('click', () => { st.k = k - 1; renderRule(st); });
    $('#fwd').addEventListener('click', () => {
      if (k < u.rule.length - 1) { st.k = k + 1; renderRule(st); return; }
      S.seen[u.id] = true; save();
      if (run.ruleOnly) { run = null; Voice.stop(); render(); return; }
      next();
    });
    scrollTo(0, 0);
  }

  /* ---------------- Campi numerici e tastierina ---------------- */
  let F = null; // { vals: {id: '...'}, max: {id: n}, order: [...], active, lock }
  function fields(defs) {
    F = { vals: {}, max: {}, order: defs.map((d) => d.id), active: defs[0] ? defs[0].id : null, lock: false };
    defs.forEach((d) => { F.vals[d.id] = ''; F.max[d.id] = d.max || 3; });
    return F;
  }
  const fh = (id, cls = '') => `<button class="field ${cls} ${F && F.active === id ? 'on' : ''}" data-field="${id}" aria-label="Risposta">${F && F.vals[id] ? esc(F.vals[id]) : ''}</button>`;
  function bindFields() {
    $$('[data-field]').forEach((b) => b.addEventListener('click', () => { if (F.lock) return; F.active = b.dataset.field; paintFields(); }));
  }
  function paintFields() {
    $$('[data-field]').forEach((b) => { const id = b.dataset.field; b.textContent = F.vals[id] || ''; b.classList.toggle('on', F.active === id && !F.lock); });
  }
  const keypad = (okLabel = '✓') => `<div class="keypad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => `<button class="key" data-k="${d}">${d}</button>`).join('')}
    <button class="key del" data-k="del" aria-label="Cancella">⌫</button><button class="key" data-k="0">0</button><button class="key ok" data-k="ok" aria-label="Controlla">${okLabel}</button></div>`;
  function bindKeypad(onOk) {
    run.key = (k) => {
      if (run.settled || !F) return;
      if (k === 'ok') { onOk(); return; }
      if (F.lock || !F.active) return;
      const id = F.active, v = F.vals[id];
      if (k === 'del') F.vals[id] = v.slice(0, -1);
      else if (v.length < F.max[id]) {
        F.vals[id] = v + k;
        sfx.tap();
        const i = F.order.indexOf(id);
        if (F.vals[id].length >= F.max[id] && F.max[id] === 1 && i < F.order.length - 1 && !F.vals[F.order[i + 1]]) F.active = F.order[i + 1];
      }
      paintFields();
    };
    $$('#ex .key').forEach((b) => b.addEventListener('click', () => run.key(b.dataset.k)));
  }
  document.addEventListener('keydown', (e) => {
    if (!run || !run.key || document.querySelector('.sheet')) {
      if (e.key === 'Enter') { const n = $('.sheet #next'); if (n) n.click(); }
      return;
    }
    if (/^\d$/.test(e.key)) run.key(e.key);
    else if (e.key === 'Backspace') run.key('del');
    else if (e.key === 'Enter') run.key('ok');
  });
  function shake(el) { if (!el) return; el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }
  const num = (id) => (F.vals[id] === '' ? null : Number(F.vals[id]));
  function tip(html, cls = '') {
    const t = $('#tip');
    if (!t) return;
    t.innerHTML = `<div class="tip ${cls}"><span aria-hidden="true">🐰</span><div>${html}</div></div>`;
    bindSay(t);
  }

  /* ---------------- Esito ---------------- */
  function logError(st, q, a, code) {
    S.errs = [...S.errs, { q, a: String(a), d: code, t: Date.now() }].slice(-80);
    if (code && code !== 'ok') S.diag[code] = (S.diag[code] || 0) + 1;
  }
  // ok: giusto al primo colpo. o: { msg, answer, code, q, given, how: {demo, say} | 'guided', soft }
  function settle(ok, o = {}) {
    if (run.settled) return;
    run.settled = true;
    const st = run.steps[run.i];
    if (!st.practice) {
      S.stats = M.record(S.stats, st.skill, ok);
      if (!ok) {
        run.mistakes += 1;
        if (o.q != null && o.given != null) logError(st, o.q, o.given, o.code || 'other');
        const key = st.k + JSON.stringify(st.p);
        if (!run.retried[key]) {
          run.retried[key] = 1;
          run.steps.splice(Math.min(run.steps.length, run.i + 3), 0, { t: 'ex', k: st.k, p: st.p, skill: st.skill, again: true });
        }
      }
      save();
    }
    F && (F.lock = true);
    const good = ok || o.soft;
    if (good) sfx.ok(); else sfx.no();
    const title = ok ? pick(PRAISE) : o.soft ? 'Ce l\u2019hai fatta!' : pick(SOFT);
    const el = document.createElement('div');
    el.className = 'sheet ' + (good ? 'ok' : 'no');
    el.setAttribute('role', 'status');
    const howBtn = !ok && o.how ? (o.how === 'guided' ? '<button class="btn soft block" id="how">🏠 Facciamolo insieme</button>' : '<button class="btn soft block" id="how">💡 Fammi vedere come si fa</button>') : '';
    el.innerHTML = `<div class="in">
      <div class="who"><span class="m" aria-hidden="true">${good ? pick(['🐰', '🐴', '🦄']) : '🐰'}</span><h3>${title}</h3></div>
      ${o.msg ? `<p class="note big">${esc(o.msg)}</p>` : ''}
      ${o.answer ? `<div class="ans">${ok ? '' : 'Si fa così: '}<b>${esc(o.answer)}</b></div>` : ''}
      ${o.soft && !ok ? '<p class="note">Hai corretto da sola gli sbagli: brava! Questo esercizio tornerà per allenarti.</p>' : ''}
      <div class="how-box" id="howBox"></div>
      ${howBtn}<button class="btn ${good ? 'go' : 'primary'} block" id="next">Avanti</button></div>`;
    document.body.appendChild(el);
    if (!ok && o.msg) setTimeout(() => Voice.say(o.msg), 300);
    else if (ok && o.answer) Voice.say(pick(PRAISE));
    const h = $('#how', el);
    if (h) h.addEventListener('click', () => {
      if (o.how === 'guided') {
        run.steps.splice(run.i + 1, 0, { t: 'ex', k: 'col', p: { ...st.p, guided: true }, skill: st.skill, practice: true, fixed: o.fixed });
        el.remove(); next(); return;
      }
      $('#howBox', el).innerHTML = `${demo(o.how.demo)}<p class="note">${esc(o.how.say)}</p>`;
      Voice.say(o.how.say);
      h.remove();
    });
    $('#next', el).addEventListener('click', () => { el.remove(); next(); });
  }

  /* ---------------- Aiuti ("Fammi vedere") ---------------- */
  function helpFor(a, op, b) {
    const ans = M.calc(a, op, b);
    if (op === '+') {
      const big = Math.max(a, b), small = Math.min(a, b);
      if (ans <= 20) {
        if (big < 10 && ans > 10) return { demo: { w: 'frames', a: big, b: small, op: '+', bridge: true }, say: `Parti dal più grande, ${big}. Arriva a 10 con il suo amico ${10 - big}, poi aggiungi ancora ${small - (10 - big)}: fa ${ans}.` };
        return { demo: { w: 'frames', a: big, b: small, op: '+' }, say: `Parti dal più grande, ${big}, e fai ${small} salti in avanti: arrivi a ${ans}.` };
      }
      if (small % 10 === 0) return { demo: { w: 'abaco', t: M.T(ans), u: M.U(ans) }, say: `Più ${small}: aggiungi ${small / 10} ${small === 10 ? 'decina' : 'decine'}. Le unità restano ${M.U(big)}: fa ${ans}.` };
      if (small < 10) {
        const ten = (M.T(big) + 1) * 10;
        const jumps = ans > ten && big % 10 ? [[big, ten], [ten, ans]] : [[big, ans]];
        return { demo: { w: 'line', from: Math.max(0, big - 2), to: Math.min(100, ans + 2), start: big, jumps }, say: jumps.length > 1 ? `Da ${big} arrivo a ${ten} con ${ten - big}, poi aggiungo ancora ${ans - ten}: fa ${ans}.` : `Da ${big} faccio ${small} salti in avanti: arrivo a ${ans}.` };
      }
      return { demo: { w: 'col', a: big, op: '+', b: small, stage: 3 }, say: `In colonna: prima le unità, poi le decine. Fa ${ans}.` };
    }
    if (a <= 20) {
      if (a > 10 && ans < 10) return { demo: { w: 'frames', a, b, op: '-' }, say: `${a} − ${a - 10} fa 10. Poi togli ancora ${b - (a - 10)}: fa ${ans}.` };
      return { demo: { w: 'frames', a, b, op: '-' }, say: `Parti da ${a} e togli ${b}: restano ${ans}.` };
    }
    if (b % 10 === 0) return { demo: { w: 'abaco', t: M.T(ans), u: M.U(ans) }, say: `Meno ${b}: togli ${b / 10} ${b === 10 ? 'decina' : 'decine'}. Le unità restano ${M.U(a)}: fa ${ans}.` };
    if (b < 10) {
      const ten = M.T(a) * 10;
      const jumps = ans < ten && a % 10 ? [[a, ten], [ten, ans]] : [[a, ans]];
      return { demo: { w: 'line', from: Math.max(0, ans - 2), to: Math.min(100, a + 2), start: a, jumps }, say: jumps.length > 1 ? `Da ${a} torno a ${ten} con ${a - ten}, poi tolgo ancora ${ten - ans}: fa ${ans}.` : `Da ${a} faccio ${b} salti indietro: arrivo a ${ans}.` };
    }
    return { demo: { w: 'col', a, op: '-', b, stage: 3 }, say: `In colonna: prima le unità, poi le decine. Fa ${ans}.` };
  }
  const hintBtn = '<button class="btn ghost hint-btn" id="hint">💡 Fammi vedere</button>';
  function bindHint(h) {
    const b = $('#hint');
    if (b) b.addEventListener('click', () => { $('#hintBox').innerHTML = `${demo(h.demo)}`; Voice.say(h.say); b.remove(); });
  }

  /* ================= Esercizi ================= */
  const STORIES = {
    '+': ['Arrivano altri 4 cavalli nella scuderia', 'La nonna mi regala 5 caramelle', 'Nascono 3 coniglietti', 'Trovo 6 conchiglie sulla spiaggia', 'Aggiungo 2 fiori al vaso', 'Marti mi dà 3 figurine'],
    '-': ['Fiocco mangia 3 carote', 'Regalo 2 figurine a Marti', '4 uccellini volano via', 'Perdo 1 bottone', 'Spendo 5 euro', '3 coniglietti saltano fuori dal recinto'],
  };
  const KIND = {
    sign(st) {
      const p = st.p;
      const d = st.d || (st.d = p.mode === 'story'
        ? (() => { const op = pick(['+', '-']); return { op, text: pick(STORIES[op]) }; })()
        : (() => { const op = pick(['+', '-']); const a = p.big ? M.ri(rng, 30, 89) : M.ri(rng, 5, 15); const b = p.big ? M.ri(rng, 11, a - 10) : M.ri(rng, 1, Math.min(9, a - 1)); return { op, a, b }; })());
      const symbol = p.mode !== 'story';
      return {
        kicker: symbol ? 'Guarda il segno! Che cosa devi fare?' : 'Alla fine ce ne sono di più o di meno?',
        say: symbol ? 'Guarda il segno! Che cosa devi fare?' : `${d.text}. Alla fine ce ne sono di più o di meno?`,
        paint() {
          const q = symbol ? `<div class="op-big">${d.a} <b class="sg">${SG[d.op]}</b> ${d.b}</div>` : `<div class="story-card">${esc(d.text)} ${sayBtn(d.text)}</div>`;
          const a = `<div class="options two">
            <button class="opt plus" data-v="+"><b>+</b><span>${symbol ? 'Metto insieme' : 'Di più'}</span><small>${symbol ? 'il numero diventa più grande' : 'è un più'}</small></button>
            <button class="opt minus" data-v="-"><b>−</b><span>${symbol ? 'Tolgo' : 'Di meno'}</span><small>${symbol ? 'il numero diventa più piccolo' : 'è un meno'}</small></button></div>`;
          put(q, a);
          $$('#ex .opt').forEach((b) => b.addEventListener('click', () => {
            if (run.settled) return;
            const ok = b.dataset.v === d.op;
            b.classList.add(ok ? 'right' : 'wrong');
            if (!ok) $(`#ex .opt[data-v="${d.op}"]`).classList.add('right');
            const why = d.op === '+' ? (symbol ? 'Il più vuol dire mettere insieme: il risultato è più grande.' : 'Alla fine ce ne sono di più: è un più.') : (symbol ? 'Il meno vuol dire togliere: il risultato è più piccolo.' : 'Alla fine ce ne sono di meno: è un meno.');
            settle(ok, { msg: ok ? '' : why, answer: symbol ? `${d.a} ${SG[d.op]} ${d.b}: ${d.op === '+' ? 'metto insieme' : 'tolgo'}` : `${d.op === '+' ? '+ più' : '− meno'}`, q: symbol ? `segno ${SG[d.op]}` : d.text, given: SG[b.dataset.v], code: 'sign' });
          }));
        },
      };
    },

    fact(st) {
      const d = st.d || (st.d = M.fact(rng, st.p));
      return {
        kicker: 'Quanto fa?', say: `Quanto fa ${d.text}?`,
        paint() {
          fields([{ id: 'ans', max: 2 }]);
          put(`<div class="op-big">${d.a} <b class="sg">${SG[d.op]}</b> ${d.b} = ${fh('ans')}</div><div id="hintBox"></div>`, `${keypad()}${hintBtn}`);
          bindHint(helpFor(d.a, d.op, d.b));
          bindKeypad(() => checkSimple(d.a, d.op, d.b, num('ans')));
        },
      };
    },

    friends(st) {
      const d = st.d || (st.d = M.friends(rng, st.p));
      const showFrame = st.p.frame && d.to === 10;
      return {
        kicker: d.to === 10 ? 'Trova l\u2019amico del 10!' : 'Amici del 100: con le decine!',
        say: `${d.n} più quanto fa ${d.to}?`,
        paint() {
          fields([{ id: 'ans', max: 2 }]);
          put(`<div class="op-big">${d.n} + ${fh('ans')} = ${d.to}</div>${showFrame ? frame10(d.n, false) : ''}<div id="hintBox"></div>`, `${keypad()}${showFrame ? '' : hintBtn}`);
          bindHint(d.to === 10 ? { demo: { w: 'frame10', n: d.n }, say: `Conta le caselle vuote: sono ${d.ans}.` } : { demo: { w: 'big', text: `${d.n / 10} + ${d.ans / 10} = 10` }, say: `${d.n / 10} e ${d.ans / 10} sono amici del 10. Allora ${d.n} e ${d.ans} fanno 100.` });
          bindKeypad(() => {
            const v = num('ans');
            if (v == null) return shake($('[data-field]'));
            const ok = v === d.ans;
            settle(ok, { msg: ok ? '' : d.to === 10 ? `${d.n} e ${d.ans} sono amici: insieme fanno 10.` : `${d.n / 10} decine + ${d.ans / 10} decine = 10 decine, cioè 100.`, answer: `${d.n} + ${d.ans} = ${d.to}`, q: d.text, given: v, code: v === d.ans + 1 || v === d.ans - 1 ? 'one' : 'other', how: d.to === 10 ? { demo: { w: 'frame10', n: d.n }, say: `Guarda la cornice: ${d.n} palline, ${d.ans} caselle vuote.` } : null });
          });
        },
      };
    },

    bridge(st) {
      const d = st.d || (st.d = M.bridge(rng, st.p));
      const plus = d.op === '+';
      return {
        kicker: 'Il ponte del 10: prima arrivo a 10!',
        say: plus ? `${d.text}. Prima arrivo a 10, poi aggiungo il resto.` : `${d.text}. Prima torno a 10, poi tolgo il resto.`,
        paint() {
          fields([{ id: 'first', max: 1 }, { id: 'rest', max: 1 }, { id: 'ans', max: 2 }]);
          const s = SG[d.op];
          put(`<div class="op-big small">${d.a} ${s} ${d.b} = ?</div>
            <div class="steps-eq"><div>${d.a} ${s} ${fh('first')} = 10</div><div>10 ${s} ${fh('rest')} = ${fh('ans')}</div></div>
            ${frames({ a: d.a, b: d.b, op: d.op, bridge: true }).replace(/<figcaption>.*<\/figcaption>/, '')}`, keypad());
          bindKeypad(() => {
            const f = num('first'), r = num('rest'), v = num('ans');
            if (f == null || r == null || v == null) return shake($('.steps-eq'));
            const ok = f === d.first && r === d.rest && v === d.ans;
            const msg = plus
              ? `Da ${d.a} a 10 mancano ${d.first}. Il ${d.b} si spezza in ${d.first} e ${d.rest}. Allora 10 + ${d.rest} = ${d.ans}.`
              : `Da ${d.a} per tornare a 10 tolgo ${d.first}. Il ${d.b} si spezza in ${d.first} e ${d.rest}. Allora 10 − ${d.rest} = ${d.ans}.`;
            settle(ok, { msg: ok ? '' : msg, answer: `${d.a} ${s} ${d.first} ${s} ${d.rest} = ${d.ans}`, q: d.text, given: v == null ? '?' : v, code: v === d.ans ? 'other' : M.diagnose(d.a, d.op, d.b, v).code });
          });
        },
      };
    },

    place(st) {
      const d = st.d || (st.d = M.place(rng, st.p));
      if (d.mode === 'build') return placeBuild(d);
      const kick = { read: 'Che numero c\u2019è sull\u2019abaco?', split: 'Quante decine e quante unità?', swap: 'Fai il cambio: che numero è?' }[d.mode];
      return {
        kicker: kick, say: d.mode === 'split' ? `${d.n}: quante decine e quante unità?` : d.mode === 'swap' ? `${d.t} decine e ${d.u} unità. Che numero è?` : kick,
        paint() {
          if (d.mode === 'split') {
            fields([{ id: 't', max: 1 }, { id: 'u', max: 1 }]);
            put(`<div class="op-big">${d.n}</div><div class="steps-eq"><div>${d.n} = ${fh('t', 'da')} da e ${fh('u', 'u')} u</div></div><div id="hintBox"></div>`, `${keypad()}${hintBtn}`);
            bindHint({ demo: { w: 'abaco', t: d.t, u: d.u }, say: `Le decine sono la cifra a sinistra: ${d.t}. Le unità a destra: ${d.u}.` });
            bindKeypad(() => {
              const t = num('t'), u = num('u');
              if (t == null || u == null) return shake($('.steps-eq'));
              const ok = t === d.t && u === d.u;
              settle(ok, { msg: ok ? '' : (t === d.u && u === d.t ? 'Hai scambiato! Le decine sono la cifra a sinistra, le unità quella a destra.' : `In ${d.n} la cifra a sinistra (${d.t}) sono le decine, quella a destra (${d.u}) le unità.`), answer: `${d.n} = ${d.t} da e ${d.u} u`, q: `${d.n} in da e u`, given: `${t} da ${u} u`, code: t === d.u ? 'swap' : 'other', how: { demo: { w: 'abaco', t: d.t, u: d.u }, say: `${d.t} palline rosse e ${d.u} blu.` } });
            });
            return;
          }
          fields([{ id: 'ans', max: 2 }]);
          const pic = d.mode === 'swap' ? abaco({ t: d.t, u: d.u }, `${d.t} da e ${d.u} u`) : abaco({ t: d.t, u: d.u });
          put(`${pic}<div id="hintBox"></div>`, `<div class="op-big">${fh('ans')}</div>${keypad()}${d.mode === 'swap' ? hintBtn : ''}`);
          if (d.mode === 'swap') bindHint({ demo: { w: 'abaco', t: d.t, u: d.u, swap: true }, say: `10 palline blu fanno 1 decina. Restano ${d.u - 10} unità e le decine diventano ${d.t + 1}.` });
          bindKeypad(() => {
            const v = num('ans');
            if (v == null) return shake($('[data-field]'));
            const ok = v === d.ans;
            const msg = d.mode === 'swap'
              ? `${d.u} unità sono 1 decina e ${d.u - 10} unità. Allora ${d.t} + 1 = ${d.t + 1} decine e ${d.u - 10} unità: ${d.ans}.`
              : (v === d.u * 10 + d.t ? 'Hai scambiato! Le palline rosse sono le decine e si scrivono a sinistra.' : `${d.t} palline rosse sono ${d.t} decine, ${d.u} blu sono ${d.u} unità.`);
            settle(ok, { msg: ok ? '' : msg, answer: String(d.ans), q: d.mode === 'swap' ? d.text : `abaco ${d.ans}`, given: v, code: d.mode === 'swap' ? 'carry' : v === d.u * 10 + d.t ? 'swap' : 'other', how: d.mode === 'swap' ? { demo: { w: 'abaco', t: d.t, u: d.u, swap: true }, say: msg } : null });
          });
        },
      };
    },

    jump(st) {
      const d = st.d || (st.d = M.jump(rng, st.p));
      return {
        kicker: d.b % 10 === 0 ? 'Salta di decine!' : 'Salto sulla linea dei numeri', say: `Quanto fa ${d.text}?`,
        paint() {
          fields([{ id: 'ans', max: 2 }]);
          put(`<div class="op-big">${d.a} <b class="sg">${SG[d.op]}</b> ${d.b} = ${fh('ans')}</div><div id="hintBox"></div>`, `${keypad()}${hintBtn}`);
          bindHint(helpFor(d.a, d.op, d.b));
          bindKeypad(() => checkSimple(d.a, d.op, d.b, num('ans')));
        },
      };
    },

    train(st) {
      const d = st.d || (st.d = M.train(rng, st.p));
      let idx = 0, tries = 0, mistakes = 0;
      return {
        kicker: 'Il trenino: calcola ogni vagone seguendo la freccia', say: 'Il trenino. Calcola il valore di ogni vagone seguendo la freccia.',
        paint() {
          fields(d.values.map((_, i) => ({ id: 'w' + i, max: 2 })));
          const draw = () => {
            put(trainHtml(d.start, d.arrows, { wagon: (i) => (i < idx ? `<b class="ok">${d.values[i]}</b>` : fh('w' + i, i === idx ? '' : 'off')) }), `<div id="tip"><p class="ask">Vagone ${idx + 1}: ${idx ? d.values[idx - 1] : d.start} ${SG[d.arrows[idx] ? d.arrows[idx].op : '+']} ${d.arrows[idx] ? d.arrows[idx].n : ''}</p></div>${keypad()}`, true);
            F.active = 'w' + idx; F.order = ['w' + idx]; paintFields();
            $$('[data-field]').forEach((b) => { if (b.dataset.field !== 'w' + idx) b.disabled = true; });
            bindKeypad(check);
          };
          const check = () => {
            const v = num('w' + idx);
            if (v == null) return shake($('.field.on'));
            const prev = idx ? d.values[idx - 1] : d.start, ar = d.arrows[idx];
            if (v === d.values[idx]) {
              sfx.ok(); idx += 1; tries = 0;
              if (idx === d.values.length) { draw(); settle(mistakes === 0, { soft: true, answer: [d.start, ...d.values].join(' → ') }); return; }
              draw(); return;
            }
            sfx.no(); tries += 1;
            if (tries === 1) { mistakes += 1; logError(st, `${prev} ${SG[ar.op]} ${ar.n}`, v, M.diagnose(prev, ar.op, ar.n, v).code); }
            const h = helpFor(prev, ar.op, ar.n);
            const dg = M.diagnose(prev, ar.op, ar.n, v);
            if (tries >= 2) {
              F.vals['w' + idx] = String(d.values[idx]);
              tip(`${esc(h.say)}`, 'warn');
              Voice.say(h.say);
              idx += 1; tries = 0;
              setTimeout(() => { if (idx === d.values.length) { draw(); settle(false, { soft: true, answer: [d.start, ...d.values].join(' → ') }); } else draw(); }, 2600);
              return;
            }
            F.vals['w' + idx] = ''; paintFields();
            const msg = dg.msg || `Parti da ${prev}: ${prev} ${SG[ar.op]} ${ar.n}. Riprova!`;
            tip(`${esc(msg)}<div class="mini">${demo(h.demo)}</div>`, 'warn');
            Voice.say(msg);
          };
          draw();
        },
      };
    },

    arrow(st) {
      const d = st.d || (st.d = M.train(rng, st.p));
      let idx = 0, tries = 0, mistakes = 0, sign = null;
      return {
        kicker: 'Manca la freccia: mettila tu!', say: 'Nel trenino manca la freccia. Il numero diventa più grande o più piccolo? Di quanto?',
        paint() {
          const draw = () => {
            fields([{ id: 'n', max: 2 }]);
            const vals = [d.start, ...d.values];
            put(trainHtml(d.start, d.arrows, {
              wagon: (i) => `<b>${d.values[i]}</b>`,
              arrow: (i) => (i < idx ? `<span class="tag ok">${SG[d.arrows[i].op]}${d.arrows[i].n}</span>` : i === idx ? `<span class="tag cur">${sign ? SG[sign] : '?'}${F.vals.n || ''}</span>` : '<span class="tag off">?</span>'),
            }) + '<div id="tip"></div>',
            `<p class="ask">Da <b>${vals[idx]}</b> a <b>${vals[idx + 1]}</b>: ${sign ? '' : 'più grande o più piccolo?'}</p>
              <div class="options two small"><button class="opt plus ${sign === '+' ? 'sel' : ''}" data-s="+"><b>+</b><span>più grande</span></button><button class="opt minus ${sign === '-' ? 'sel' : ''}" data-s="-"><b>−</b><span>più piccolo</span></button></div>
              <div class="op-big small">${sign ? SG[sign] : '?'} ${fh('n')}</div>${keypad()}`, true);
            $$('#ex [data-s]').forEach((b) => b.addEventListener('click', () => { sign = b.dataset.s; sfx.tap(); const v = F.vals.n; draw(); F.vals.n = v; paintFields(); }));
            bindKeypad(check);
            const _key = run.key;
            run.key = (k) => { _key(k); const cur = $('.tag.cur'); if (cur) cur.textContent = `${sign ? SG[sign] : '?'}${F.vals.n || ''}`; };
          };
          const check = () => {
            const n = num('n');
            if (!sign) return shake($('.options'));
            if (n == null) return shake($('.field'));
            const prev = idx ? d.values[idx - 1] : d.start, nx = d.values[idx], ar = d.arrows[idx];
            const right = Math.abs(nx - prev), rightSign = nx > prev ? '+' : '-';
            if (sign === rightSign && n === right) {
              sfx.ok(); idx += 1; tries = 0; sign = null;
              if (idx === d.values.length) { draw(); F.lock = true; settle(mistakes === 0, { soft: true, answer: d.arrows.map((x) => SG[x.op] + x.n).join('  ') }); return; }
              draw(); return;
            }
            sfx.no(); tries += 1;
            if (tries === 1) { mistakes += 1; logError(st, `${prev} → ${nx}`, `${SG[sign]}${n}`, sign !== rightSign ? 'sign' : 'other'); }
            const msg = sign !== rightSign
              ? `Da ${prev} a ${nx} il numero è diventato più ${rightSign === '+' ? 'grande: è un più' : 'piccolo: è un meno'}!`
              : `Il segno è giusto! Ora conta di quanto: da ${prev} a ${nx}${right % 10 === 0 ? ` cambiano solo le decine: ${right / 10} ${right === 10 ? 'decina' : 'decine'}` : ''}.`;
            if (tries >= 2) {
              tip(`La freccia è <b>${SG[ar.op]}${ar.n}</b>: ${prev} ${SG[ar.op]} ${ar.n} = ${nx}.`, 'warn');
              Voice.say(`La freccia è ${SG[ar.op]} ${ar.n}`);
              idx += 1; tries = 0; sign = null;
              setTimeout(() => { if (idx === d.values.length) { draw(); F.lock = true; settle(false, { soft: true, answer: d.arrows.map((x) => SG[x.op] + x.n).join('  ') }); } else draw(); }, 2600);
              return;
            }
            const lo = Math.min(prev, nx), hi = Math.max(prev, nx);
            tip(`${esc(msg)}${hi - lo <= 12 ? `<div class="mini">${line({ from: lo - 1, to: hi + 1, start: prev, jumps: [[prev, nx, '?']] })}</div>` : ''}`, 'warn');
            Voice.say(msg);
          };
          draw();
        },
      };
    },

    col(st) {
      const p = st.p;
      const d = st.d || (st.d = st.fixed || (p.op === '+' ? M.colAdd(rng, { carry: p.carry }) : p.op === '-' ? M.colSub(rng, { borrow: p.borrow }) : M.colAny(rng, p)));
      st.fixed = st.fixed || { a: d.a, op: d.op, b: d.b, ans: d.ans, text: d.text };
      return p.guided ? colGuided(st, d) : colFree(st, d);
    },

    prob(st) {
      const d = st.d || (st.d = M.problem(rng, st.p));
      let phase = 'op', mistakes = 0, showKeys = false;
      const explain = {
        add: 'Alla fine ce ne sono di più: è un più.',
        sub: 'Alla fine ce ne sono di meno: è un meno.',
        conf: 'Si confrontano due numeri: quanti in più, in meno, la differenza. Si fa sempre il più grande meno il più piccolo!',
        miss: 'Quanto manca: dal numero che voglio tolgo quello che ho già. È un meno!',
        group: `Ciascuno vuol dire che ogni gruppo ne ha ${d.k}. Ripeto ${d.k} per ${d.g} volte: ${d.right}.`,
      }[d.type];
      const marked = () => {
        let t = esc(d.text);
        if (showKeys) for (const k of d.key) t = t.replace(new RegExp(`(^|[^\\wàèéìòù])(${k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})(?=[^\\wàèéìòù]|$)`, 'i'), '$1<mark>$2</mark>');
        return t;
      };
      const howFor = () => (d.type === 'conf' || d.type === 'miss')
        ? { demo: { w: 'bars', a: d.a, b: d.b, diff: true, small: d.a > 20, na: d.type === 'miss' ? 'voglio' : 'più grande', nb: d.type === 'miss' ? 'ho' : 'più piccolo' }, say: explain }
        : d.type === 'group' ? { demo: { w: 'groups', k: d.k, g: d.g }, say: explain } : null;
      return {
        kicker: 'Il problema: ascolta bene la storia', say: d.text,
        paint() {
          const draw = () => {
            const q = `<div class="story-card prob">${marked()} ${sayBtn(d.text, 'Rileggi')}</div><div id="tip"></div><div id="hintBox"></div>`;
            if (phase === 'op') {
              put(q, `<p class="ask">Quale operazione risolve il problema?</p><div class="options">${d.opts.map((o) => `<button class="opt op" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div>`);
              $$('#ex .opt').forEach((b) => b.addEventListener('click', () => {
                const o = b.dataset.o;
                const ok = d.type === 'group' ? o === d.right : d.ok.includes(o);
                if (ok) { sfx.ok(); phase = 'calc'; draw(); return; }
                mistakes += 1; sfx.no();
                logError(st, d.text.slice(0, 40) + '…', o, 'pickOp');
                b.classList.add('wrong'); $$('#ex .opt').forEach((x) => { x.disabled = true; if (x.dataset.o === d.right) x.classList.add('right'); });
                showKeys = true;
                $('.story-card').innerHTML = `${marked()} ${sayBtn(d.text, 'Rileggi')}`; bindSay($('.story-card'));
                const h = howFor();
                tip(`${esc(explain)}${h ? `<div class="mini">${demo(h.demo)}</div>` : ''}<button class="btn go" id="gotit">Ho capito</button>`, 'warn');
                Voice.say(explain);
                $('#gotit').addEventListener('click', () => { phase = 'calc'; draw(); });
              }));
              return;
            }
            fields([{ id: 'ans', max: 2 }]);
            const [x, op, y] = d.type === 'group' ? [null] : [d.a, d.op, d.b];
            put(q, `<p class="ask">Ora calcola:</p><div class="op-big small">${esc(d.right)} = ${fh('ans')}</div>${keypad()}${d.type === 'group' ? '' : hintBtn}`);
            if (d.type !== 'group') bindHint(helpFor(x, op, y));
            bindKeypad(() => {
              const v = num('ans');
              if (v == null) return shake($('[data-field]'));
              const ok = v === d.ans;
              const dg = d.type === 'group' ? { code: 'other', msg: '' } : M.diagnose(x, op, y, v);
              if (!ok) logError(st, d.right, v, dg.code);
              settle(ok && mistakes === 0, { soft: ok, msg: ok ? '' : dg.msg, answer: `${d.right} = ${d.ans}`, how: ok ? null : (howFor() || helpFor(x, op, y)) });
            });
          };
          draw();
        },
      };
    },

    solve(st) {
      const d = st.d || (st.d = M.solveProblem(rng, st.p));
      const plus = d.op === '+';
      const words = d.sentences.map((sn) => sn.split(' '));
      const qi = words.length - 1;
      const isNum = (w) => /^\d+$/.test(w.replace(/[.,?!]/g, ''));
      const numCount = words.flat().filter(isNum).length;
      const circled = new Set();
      const labelOrder = M.shuffle(d.labels.map((l, i) => i), rng);
      const filled = [];
      let phase = 'circle', row = 0, underlined = false, sign = null, first = null, mistakes = 0, wrongHere = 0, chosen = null;
      const why = {
        add: 'La domanda dice "in tutto": si mettono insieme, è un più.',
        sub: 'Alla fine ce ne sono di meno (restano, rimangono): è un meno.',
        conf: 'Quanti in più: si confrontano due numeri, si fa il più grande meno il più piccolo. È un meno.',
        miss: 'Quanto manca: da quelle che servono tolgo quelle che ho. È un meno.',
      }[d.type];
      const textHtml = () => words.map((ws, si) => {
        const inner = ws.map((w, wi) => {
          const core = w.replace(/[.,?!]+$/, ''), punct = w.slice(core.length), key = si + '-' + wi;
          const body = circled.has(key) ? `<span class="circ">${esc(core)}</span>${esc(punct)}` : esc(w);
          return phase === 'circle' || phase === 'under' ? `<span class="w" role="button" tabindex="0" data-k="${key}">${body}</span>` : body;
        }).join(' ');
        return si === qi && underlined ? `<span class="und">${inner}</span>` : inner;
      }).join(' ');
      const opLine = () => {
        if (phase === 'circle' || phase === 'under' || phase === 'dati') return null;
        if (phase === 'op') return '<span class="nb-blank">?</span>';
        const n1 = first == null ? '<span class="nb-blank">?</span>' : first;
        const n2 = first == null ? '' : (first === d.a ? d.b : d.a);
        if (phase === 'order') return `<span class="nb-blank">?</span> ${SG[d.op]} <span class="nb-blank">?</span>`;
        if (phase === 'calc') return `${n1} ${SG[d.op]} ${n2} = ${fh('ans')}`;
        return `${d.a} ${SG[d.op]} ${d.b} = ${d.ans}`;
      };
      const nbHtml = () => notebook({
        text: textHtml(),
        dati: phase === 'circle' || phase === 'under' ? null : [d.a, d.b, '?'].map((k, i) => ({ k, v: filled[i] || '', cur: phase === 'dati' && i === row })),
        op: opLine(),
        resp: phase === 'done' ? esc(d.right) : phase === 'resp' ? '' : null,
      });
      const miss = (msg, q, given, code) => {
        sfx.no(); wrongHere += 1;
        if (wrongHere === 1) { mistakes += 1; logError(st, q, given, code); }
        tip(esc(msg), 'warn'); Voice.say(msg);
      };
      const advance = (ph) => { phase = ph; wrongHere = 0; sfx.ok(); draw(); };
      const PROMPT = {
        circle: ['✏️ Cerchia i numeri', 'Tocca i numeri del problema per cerchiarli in rosso.'],
        under: ['✏️ Sottolinea la domanda', 'Tocca la domanda per sottolinearla: è la frase con il punto di domanda.'],
        dati: ['Dati', 'Che cosa vuol dire?'],
        op: ['Operazione', 'È un più o un meno?'],
        order: ['Operazione', 'Nella sottrazione, quale numero scrivi per primo?'],
        calc: ['Operazione', 'Ora fai il calcolo.'],
        resp: ['Risposta', 'Quale frase risponde alla domanda?'],
      };
      const draw = () => {
        const [title, text] = PROMPT[phase] || ['', ''];
        let ctl = '';
        if (phase === 'dati') {
          const k = [d.a, d.b, '?'][row];
          ctl = `<p class="ask"><b>${k}</b> = N° …</p><div class="options">${labelOrder.map((i) => `<button class="opt lab" data-l="${i}" ${filled.includes(d.labels[i]) ? 'disabled' : ''}>${esc(d.labels[i])}</button>`).join('')}</div>`;
        } else if (phase === 'op') {
          ctl = `<div class="options two"><button class="opt plus" data-v="+"><b>+</b><span>più</span></button><button class="opt minus" data-v="-"><b>−</b><span>meno</span></button></div>`;
        } else if (phase === 'order') {
          ctl = `<div class="options two">${M.shuffle([d.a, d.b], rng).map((n) => `<button class="opt" data-n="${n}"><b>${n}</b></button>`).join('')}</div>`;
        } else if (phase === 'calc') {
          ctl = `${keypad()}${hintBtn}<div id="hintBox"></div>`;
        } else if (phase === 'resp') {
          ctl = `<div class="options">${d.answers.map((r, i) => `<button class="opt resp" data-r="${i}">${esc(r)}</button>`).join('')}</div>`;
        }
        if (phase === 'calc') fields([{ id: 'ans', max: 2 }]);
        put(nbHtml(), phase === 'done' ? '' : `<div class="step-title">${title}</div><p class="ask">${text}</p>${ctl}<div id="tip"></div>`);
        if (phase === 'calc') paintFields();
        $$('#ex .w').forEach((el) => el.addEventListener('click', () => {
          const key = el.dataset.k, [si, wi] = key.split('-').map(Number), w = words[si][wi];
          if (phase === 'circle') {
            if (isNum(w)) { if (!circled.has(key)) { circled.add(key); sfx.tap(); } if (circled.size === numCount) advance('under'); else draw(); }
            else miss('Cerchia solo i numeri, quelli scritti con le cifre.', 'cerchia i numeri', w, 'other');
          } else if (phase === 'under') {
            if (si === qi) { underlined = true; advance('dati'); }
            else miss('La domanda è la frase che finisce con il punto di domanda.', 'sottolinea la domanda', d.sentences[si], 'other');
          }
        }));
        $$('#ex .opt.lab').forEach((b) => b.addEventListener('click', () => {
          const i = Number(b.dataset.l);
          if (i === row) { filled[row] = d.labels[i]; row += 1; wrongHere = 0; sfx.ok(); if (row === 3) advance(plus ? 'op' : 'op'); else draw(); return; }
          b.classList.add('wrong');
          const k = [d.a, d.b, '?'][row];
          miss(row < 2 ? `Cerca il ${k} nel testo: di che cosa parla la frase dove si trova?` : 'Il punto di domanda è quello che chiede la domanda sottolineata.', `dati: ${k}`, d.labels[i], 'other');
        }));
        $$('#ex .opt[data-v]').forEach((b) => b.addEventListener('click', () => {
          sign = b.dataset.v;
          if (sign === d.op) { if (plus) { first = d.a; advance('calc'); } else advance('order'); return; }
          b.classList.add('wrong');
          miss(why, d.sentences[qi], SG[sign], 'pickOp');
        }));
        $$('#ex .opt[data-n]').forEach((b) => b.addEventListener('click', () => {
          const n = Number(b.dataset.n);
          if (n === d.a) { first = d.a; advance('calc'); return; }
          b.classList.add('wrong');
          miss(`Nella sottrazione il numero più grande va per primo: ${d.a} − ${d.b}.`, `${d.a} − ${d.b}`, `${d.b} − ${d.a}`, 'sign');
        }));
        $$('#ex .opt.resp').forEach((b) => b.addEventListener('click', () => {
          const r = d.answers[Number(b.dataset.r)];
          if (r === d.right) { chosen = r; phase = 'done'; sfx.ok(); draw(); F && (F.lock = true); settle(mistakes === 0, { soft: true, answer: d.right }); return; }
          b.classList.add('wrong');
          miss(`Nella risposta va il risultato dell'operazione: ${d.ans}.`, 'risposta', r, 'other');
        }));
        if (phase === 'calc') {
          bindHint(helpFor(d.a, d.op, d.b));
          bindKeypad(() => {
            const v = num('ans');
            if (v == null) return shake($('[data-field]'));
            if (v === d.ans) { advance('resp'); return; }
            const dg = M.diagnose(d.a, d.op, d.b, v);
            if (wrongHere >= 1) {
              tip(`${esc(dg.msg || '')} Il risultato è <b>${d.ans}</b>.`, 'warn'); Voice.say(`${dg.msg || ''} Il risultato è ${d.ans}.`);
              wrongHere += 1; setTimeout(() => advance('resp'), 2800);
              return;
            }
            F.vals.ans = ''; paintFields();
            miss(dg.msg || 'Ricontrolla il calcolo con calma.', `${d.a} ${SG[d.op]} ${d.b}`, v, dg.code);
          });
        }
      };
      return {
        kicker: 'Il problema: leggi bene, poi segui i passi', say: d.sentences.join(' '),
        paint() { draw(); },
      };
    },

    graph(st) {
      const d = st.d || (st.d = st.p.kind === 'table' ? M.table(rng) : M.chart(rng));
      const isTable = st.p.kind === 'table';
      const qText = d.q.replace(/\b(più|meno)\b/, '<b class="w">$1</b>');
      return {
        kicker: isTable ? 'Leggi la tabella delle assenze' : 'Leggi il grafico a barre', say: d.q,
        paint() {
          const pic = isTable ? tableHtml(d) : chartSvg(d.bars, d.max);
          const why = () => (isTable
            ? `Conto le X di ognuno: ${d.names.map((n, i) => `${n} ${d.perKid[i]}`).join(', ')}.${d.word ? ` ${d.word === 'più' ? 'Più assenze = il numero più grande.' : 'Meno assenze = il numero più piccolo.'}` : ''}${/giorno/.test(d.q) ? ` Per i giorni conto le X di ogni riga: ${d.days.map((g, j) => `${g} ${d.perDay[j]}`).join(', ')}.` : ''}`
            : `La barra dei maschi arriva a ${d.bars[0].v}, quella delle femmine a ${d.bars[1].v}.${d.op ? ` Allora ${d.op} = ${d.ans}.` : ''}`);
          if (d.num) {
            fields([{ id: 'ans', max: 2 }]);
            put(`<div class="pic">${pic}</div>`, `<p class="ask">${qText} ${sayBtn(d.q)}</p><div class="op-big small">${fh('ans')}</div>${keypad()}`);
            bindKeypad(() => {
              const v = num('ans');
              if (v == null) return shake($('[data-field]'));
              const ok = v === d.ans;
              settle(ok, { msg: ok ? '' : why(), answer: String(d.ans), q: d.q, given: v, code: 'other' });
            });
            return;
          }
          put(`<div class="pic">${pic}</div>`, `<p class="ask">${qText} ${sayBtn(d.q)}</p><div class="options grid2">${d.opts.map((o) => `<button class="opt" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div>`);
          $$('#ex .opt').forEach((b) => b.addEventListener('click', () => {
            if (run.settled) return;
            const ok = b.dataset.o === d.ans;
            b.classList.add(ok ? 'right' : 'wrong');
            if (!ok) $$('#ex .opt').forEach((x) => { if (x.dataset.o === d.ans) x.classList.add('right'); });
            settle(ok, { msg: ok ? '' : why(), answer: d.ans, q: d.q, given: b.dataset.o, code: 'other' });
          }));
        },
      };
    },
  };

  function checkSimple(a, op, b, v) {
    if (v == null) return shake($('[data-field]'));
    const ans = M.calc(a, op, b), ok = v === ans;
    const dg = M.diagnose(a, op, b, v);
    settle(ok, { msg: ok ? '' : dg.msg, answer: `${a} ${SG[op]} ${b} = ${ans}`, q: `${a} ${SG[op]} ${b}`, given: v, code: dg.code, how: ok ? null : helpFor(a, op, b) });
  }

  // Abaco da costruire: + e − sotto ogni asta.
  function placeBuild(d) {
    let t = 0, u = 0;
    return {
      kicker: `Costruisci il numero ${d.n} sull\u2019abaco`, say: `Costruisci il numero ${d.n} sull'abaco. Rosse le decine, blu le unità.`,
      paint() {
        F = null;
        const draw = () => {
          put(`<div class="op-big">${d.n}</div>${abaco({ t, u })}
            <div class="ab-ctl"><div><button class="rb da" data-r="t-">−</button><button class="rb da" data-r="t+">+</button></div><div><button class="rb u" data-r="u-">−</button><button class="rb u" data-r="u+">+</button></div></div>`,
          `<p class="ask">Rosse = decine, blu = unità.</p><button class="btn go block" id="chk">Controlla</button>`);
          $$('[data-r]').forEach((b) => b.addEventListener('click', () => {
            if (run.settled) return;
            const r = b.dataset.r;
            if (r === 't+' && t < 9) t++; if (r === 't-' && t > 0) t--;
            if (r === 'u+') { if (u < 9) u++; else { sfx.ok(); } }
            if (r === 'u-' && u > 0) u--;
            sfx.tap(); draw();
          }));
          $('#chk').addEventListener('click', () => {
            const ok = t === d.t && u === d.u;
            const msg = t === d.u && u === d.t && d.t !== d.u ? 'Hai scambiato le aste! Le decine (rosse) sono la cifra a sinistra.' : `${d.n} ha ${d.t} decine e ${d.u} unità: ${d.t} palline rosse e ${d.u} blu.`;
            settle(ok, { msg: ok ? '' : msg, answer: `${d.n} = ${d.t} da e ${d.u} u`, q: `costruisci ${d.n}`, given: `${t} da ${u} u`, code: t === d.u && u === d.t ? 'swap' : 'other', how: { demo: { w: 'abaco', t: d.t, u: d.u }, say: msg } });
          });
        };
        draw();
      },
    };
  }

  /* ---------------- Casetta guidata ---------------- */
  function colGuided(st, d) {
    const c = M.column(d.a, d.op, d.b);
    const plus = d.op === '+';
    const steps = ['sign'];
    if (plus) { steps.push('units'); if (c.carry) steps.push('write'); steps.push('tens'); }
    else { if (st.p.borrow !== 'no' || c.borrow) steps.push('can'); if (c.borrow) steps.push('borrow'); steps.push('units', 'tens'); }
    let k = 0, mistakes = 0, wrongHere = 0;
    const o = { res: {} };
    const sayPrompt = (t) => { Voice.say(t); };
    return {
      kicker: `Facciamolo insieme: ${d.text}`, say: `Facciamolo insieme, passo per passo. ${d.text}.`, quiet: true,
      paint() {
        const draw = () => {
          const step = steps[k];
          const pr = prompt(step);
          let ans = '';
          if (step === 'sign') ans = `<div class="options two"><button class="opt plus" data-v="+"><b>+</b><span>Metto insieme</span></button><button class="opt minus" data-v="-"><b>−</b><span>Tolgo</span></button></div>`;
          else if (step === 'can') ans = `<div class="options two"><button class="opt" data-v="yes"><span>Sì, si può</span></button><button class="opt" data-v="no"><span>No: chiedo il prestito</span></button></div>`;
          else if (step === 'borrow') ans = '<p class="ask">👆 Tocca la cifra rossa che lampeggia</p>';
          else if (step === 'done') ans = '';
          else { fields([{ id: 'v', max: step === 'units' && plus ? 2 : 1 }]); ans = `<div class="op-big small">${pr.eq} ${fh('v')}</div>${keypad()}`; }
          const hOpts = { ...o, hl: step === 'units' || step === 'write' || step === 'can' ? 'u' : step === 'tens' ? 't' : null, signLabel: step === 'sign' ? false : true };
          if (step === 'borrow') hOpts.tensAHtml = `<button class="hc da tapme" id="tapT">${c.ta}</button>`;
          if (step === 'sign') hOpts.signHtml = `<div class="hs sign pulse">${SG[d.op]}</div>`;
          put(`${house(c, hOpts)}`, `<div class="mascot-talk"><span class="m" aria-hidden="true">🐰</span><p class="talk">${esc(pr.text)}</p></div>${ans}<div id="tip"></div>`);
          if (step !== 'done') sayPrompt(pr.text);
          if (step === 'sign' || step === 'can') {
            $$('#ex .opt').forEach((b) => b.addEventListener('click', () => {
              const right = step === 'sign' ? d.op : c.borrow ? 'no' : 'yes';
              if (b.dataset.v === right) { sfx.ok(); k += 1; wrongHere = 0; draw(); return; }
              miss(step === 'sign' ? `Guarda bene il segno: è un ${plus ? 'PIÙ, si mette insieme' : 'MENO, si toglie'}!` : c.borrow ? `${c.ua} è più piccolo di ${c.ub}: da ${c.ua} non posso toglierne ${c.ub}. Serve il prestito!` : `${c.ua} è più grande di ${c.ub}: si può togliere, niente prestito.`, step === 'sign' ? 'sign' : 'borrow');
              b.classList.add('wrong');
            }));
          }
          if (step === 'borrow') $('#tapT').addEventListener('click', () => {
            sfx.ok(); o.borrowed = true;
            Voice.say(`Il ${c.ta} diventa ${c.tTop}, e il ${c.ua} diventa ${c.uTop}.`);
            k += 1; draw();
          });
          if (pr.expect != null) bindKeypad(() => {
            const v = num('v');
            if (v == null) return shake($('.field'));
            if (v === pr.expect) {
              sfx.ok(); wrongHere = 0;
              if (step === 'units') { if (!plus || !c.carry) o.res.u = c.ru; }
              if (step === 'write') { o.res.u = c.ru; o.roof = '1'; Voice.say('E la decina va sul tetto!'); }
              if (step === 'tens') o.res.t = c.rt === 0 && !plus ? 0 : c.rt;
              k += 1;
              if (k >= steps.length) { steps.push('done'); draw(); finishGuided(); return; }
              draw(); return;
            }
            F.vals.v = ''; paintFields();
            miss(pr.wrong(v), pr.code ? pr.code(v) : 'other');
          });
        };
        const miss = (msg, code) => {
          sfx.no(); wrongHere += 1;
          if (wrongHere === 1) { mistakes += 1; if (!st.practice) logError(st, d.text, `passo: ${steps[k]}`, code); }
          tip(esc(msg), 'warn');
          Voice.say(msg);
        };
        const prompt = (step) => {
          if (step === 'sign') return { text: 'Prima cosa: guarda il segno! Che cosa facciamo?' };
          if (step === 'can') return { text: `Unità: sopra c'è ${c.ua}, sotto c'è ${c.ub}. Posso togliere ${c.ub} da ${c.ua}?` };
          if (step === 'borrow') return { text: `Chiedo in prestito una decina: tocca il ${c.ta} delle decine!` };
          if (step === 'done') return { text: `Fatto! ${d.text} = ${c.result}.` };
          if (plus && step === 'units') return {
            text: `Si parte dalle unità, a destra: ${c.ua} + ${c.ub}. Quanto fa?`, eq: `${c.ua} + ${c.ub} =`, expect: c.uSum,
            wrong: (v) => (v === c.uSum - 1 || v === c.uSum + 1 ? 'Quasi! Parti dal più grande e conta i salti, senza contare il numero di partenza.' : c.uSum > 10 ? `Usa il ponte del 10: ${Math.max(c.ua, c.ub)} + ${10 - Math.max(c.ua, c.ub)} = 10, poi aggiungi il resto.` : `Parti da ${Math.max(c.ua, c.ub)} e fai ${Math.min(c.ua, c.ub)} salti.`),
            code: (v) => (Math.abs(v - c.uSum) === 1 ? 'one' : 'other'),
          };
          if (plus && step === 'write') return {
            text: `${c.uSum} è 1 decina e ${c.ru} unità. Nella casetta delle unità ci sta una cifra sola: quale scrivi?`, eq: 'unità:', expect: c.ru,
            wrong: (v) => (v === 1 ? `L'1 è la decina: quella va sul tetto! Nelle unità scrivi ${c.ru}.` : `${c.uSum} = 10 + ${c.ru}. Nelle unità scrivi ${c.ru}.`),
            code: () => (c.uSum === 10 ? 'ten' : 'carry'),
          };
          if (plus && step === 'tens') {
            const parts = [c.carry ? '1' : null, d.a >= 10 ? String(c.ta) : null, d.b >= 10 ? String(c.tb) : null].filter(Boolean);
            return {
              text: `Ora le decine${c.carry ? ', con la decina sul tetto' : ''}: ${parts.join(' + ')}. Quanto fa?`, eq: `${parts.join(' + ')} =`, expect: c.rt,
              wrong: (v) => (c.carry && v === c.rt - 1 ? 'Non dimenticare la decina sul tetto!' : `Conta: ${parts.join(' + ')}.`),
              code: (v) => (c.carry && v === c.rt - 1 ? 'carry' : 'tens'),
            };
          }
          if (!plus && step === 'units') return {
            text: `Unità: ${c.uTop} − ${c.ub}. Quanto fa?`, eq: `${c.uTop} − ${c.ub} =`, expect: c.ru,
            wrong: (v) => (v === c.uTop + c.ub || v === (c.uTop + c.ub) % 10 ? 'Hai sommato! È un meno: devi togliere.' : `Parti da ${c.uTop} e torna indietro di ${c.ub}.${c.uTop > 10 ? ` Prima torna a 10 (− ${c.uTop - 10}), poi togli ancora ${c.ub - (c.uTop - 10)}.` : ''}`),
            code: (v) => (v === c.uTop + c.ub || v === (c.uTop + c.ub) % 10 ? 'sign' : 'units'),
          };
          const top = c.tTop;
          return {
            text: `Ora le decine: ${top}${d.b >= 10 ? ` − ${c.tb}` : ', sotto non c\u2019è niente'}. ${c.borrow ? `Ricorda: il ${c.ta} è diventato ${top}!` : ''} Quanto fa?`, eq: d.b >= 10 ? `${top} − ${c.tb} =` : `${top} =`, expect: c.rt,
            wrong: (v) => (c.borrow && v === c.ta - c.tb ? `Il ${c.ta} ha prestato una decina: ora è ${top}!` : v === top + c.tb ? 'Hai sommato! È un meno: togli.' : `${top} − ${c.tb}: torna indietro di ${c.tb}.`),
            code: (v) => (c.borrow && v === c.ta - c.tb ? 'borrowTens' : v === top + c.tb ? 'sign' : 'tens'),
          };
        };
        const finishGuided = () => {
          F && (F.lock = true);
          settle(mistakes === 0, { soft: true, answer: `${d.text} = ${c.result}` });
        };
        draw();
      },
    };
  }

  /* ---------------- Casetta da sola ---------------- */
  function colFree(st, d) {
    const c = M.column(d.a, d.op, d.b);
    const plus = d.op === '+';
    let signSeen = false, roof = '', borrowed = false;
    return {
      kicker: `In colonna: ${d.text}`, say: `In colonna: ${d.text}. Prima tocca il segno, poi comincia dalle unità.`,
      paint() {
        fields([{ id: 'u', max: 1 }, { id: 't', max: 1 }]);
        const draw = () => {
          const keep = { ...F.vals }, act = F.active;
          const o = {
            res: {},
            signHtml: `<button class="hs sign ${signSeen ? 'seen' : 'pulse'}" id="sg"><span>${SG[d.op]}</span>${signSeen ? `<small>${plus ? 'metto insieme' : 'tolgo'}</small>` : ''}</button>`,
            roofHtml: plus ? `<button class="hc roofc tap ${roof ? 'pop' : ''}" id="roof" aria-label="Tetto: riporto">${roof}</button>` : '<div class="hc roofc"></div>',
            tensAHtml: !plus && !borrowed ? `<button class="hc da tap" id="bt" aria-label="Prestito">${c.ta}</button>` : null,
            borrowed: !plus && borrowed,
            resUHtml: fh('u', 'hc u res'), resTHtml: fh('t', 'hc da res'),
          };
          put(house(c, o) + '<div id="tip"></div>', `<p class="ask">${signSeen ? (plus ? 'Comincia dalle unità. Se fanno più di 9, tocca il tetto per il riporto.' : 'Comincia dalle unità. Se sopra è più piccolo, tocca la decina rossa per il prestito.') : '👆 Prima tocca il segno!'}</p>${keypad()}`);
          F.vals = keep; F.active = act; F.lock = !signSeen; paintFields();
          $('#sg').addEventListener('click', () => { if (!signSeen) { signSeen = true; Voice.say(plus ? 'Più: metto insieme' : 'Meno: tolgo'); draw(); } });
          const r = $('#roof'); if (r) r.addEventListener('click', () => { if (!signSeen) return; roof = roof ? '' : '1'; sfx.tap(); draw(); });
          const bt = $('#bt'); if (bt) bt.addEventListener('click', () => { if (!signSeen) return; borrowed = true; sfx.tap(); Voice.say(`Il ${c.ta} diventa ${c.tTop}, il ${c.ua} diventa ${c.uTop}`); draw(); });
          bindKeypad(check);
          if (!signSeen) { const k = run.key; run.key = (x) => { if (!signSeen) { shake($('#sg')); return; } k(x); }; }
        };
        const check = () => {
          const u = num('u'), t = num('t');
          if (u == null) { F.active = 'u'; paintFields(); return shake($('[data-field="u"]')); }
          if (t == null && c.result >= 10) { F.active = 't'; paintFields(); return shake($('[data-field="t"]')); }
          const v = (t || 0) * 10 + u;
          const ok = v === c.result;
          const dg = M.diagnose(d.a, d.op, d.b, v);
          settle(ok, { msg: ok ? '' : dg.msg, answer: `${d.text} = ${c.result}`, q: d.text, given: v, code: dg.code, how: ok ? null : 'guided', fixed: st.fixed });
        };
        draw();
      },
    };
  }

  /* ---------------- Fine lezione ---------------- */
  function finish() {
    const r = run;
    run = null;
    Voice.stop();
    if (r.ruleOnly) return render();
    const stars = M.starsFor(r.mistakes);
    let sticker = null;
    S.played += 1;
    if (r.lesson) {
      const first = !S.done[r.lesson.id];
      S.done[r.lesson.id] = Math.max(S.done[r.lesson.id] || 0, stars);
      if (first) { sticker = STICKERS[S.stickers % STICKERS.length]; S.stickers += 1; }
    }
    save();
    sfx.win();
    const nx = nextLesson();
    app.innerHTML = `<div class="confetti" aria-hidden="true">${Array.from({ length: 18 }, (_, i) => `<span style="left:${(i * 37) % 100}%;animation-duration:${2.4 + (i % 5) * 0.4}s;animation-delay:${(i % 6) * 0.15}s">${pick(['⭐', '🥕', '🌸', '💖', '✨'])}</span>`).join('')}</div>
      <div class="wrap done"><h1>${r.lesson ? 'Lezione finita!' : 'Ripasso finito!'} <span>Brava Babi!</span></h1>
      <div class="big-stars">${starsHtml(stars)}</div>
      ${sticker ? `<div class="sticker-won"><div class="s">${sticker}</div><span>Nuova figurina!</span></div>` : ''}
      <p class="lead">${r.mistakes === 0 ? 'Neanche un errore!' : `Hai sistemato ${r.mistakes} ${r.mistakes === 1 ? 'sbaglio' : 'sbagli'}: è così che si impara.`}</p>
      ${nx ? `<button class="btn primary block" id="more">Prossima lezione (${nx.n})</button>` : ''}
      <button class="btn soft block" id="home">Torna alla mappa</button></div>`;
    const m = $('#more'); if (m) m.addEventListener('click', () => startLesson(nx));
    $('#home').addEventListener('click', () => { tab = 'path'; render(); });
    Voice.say(r.mistakes === 0 ? 'Bravissima! Neanche un errore!' : 'Brava Babi! Lezione finita!');
  }

  // Solo per i test automatici (?test): permette di leggere l'esercizio in corso.
  if (/[?&]test\b/.test(location.search)) window.__mate = { get run() { return run; }, get S() { return S; } };
  render();
})();
