/* Hello Babi Mate: logica pura (nessun DOM), usata dall'app e dai test.
   - generatori di esercizi, con caso casuale iniettabile (rng) per i test;
   - procedimento in colonna (riporto e prestito) cifra per cifra;
   - diagnosi degli errori tipici, con la spiegazione per una bambina di 7 anni;
   - statistiche per abilità e scelta del ripasso. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.MATE = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ---------------- Caso ---------------- */
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const ri = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
  const pick = (rng, a) => a[Math.floor(rng() * a.length)];
  function shuffle(a, rng) {
    const b = a.slice();
    for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
    return b;
  }
  const T = (n) => Math.floor(n / 10);
  const U = (n) => n % 10;
  const SIGN = { '+': '+', '-': '−' };
  const show = (a, op, b) => `${a} ${SIGN[op]} ${b}`;
  const calc = (a, op, b) => (op === '+' ? a + b : a - b);

  /* ---------------- Colonna ---------------- */
  // Tutto quello che serve per fare (e spiegare) un'operazione in colonna nella casetta da/u.
  function column(a, op, b) {
    const ta = T(a), ua = U(a), tb = T(b), ub = U(b);
    if (op === '+') {
      const uSum = ua + ub, carry = uSum >= 10 ? 1 : 0;
      return { a, b, op, ta, ua, tb, ub, uSum, carry, borrow: 0, ru: uSum % 10, rt: ta + tb + carry, result: a + b };
    }
    const borrow = ua < ub ? 1 : 0;
    const uTop = ua + 10 * borrow, tTop = ta - borrow;
    return { a, b, op, ta, ua, tb, ub, uTop, tTop, carry: 0, borrow, ru: uTop - ub, rt: tTop - tb, result: a - b };
  }

  /* ---------------- Generatori ---------------- */
  // Fatti entro il 10 o il 20. cross: true = si passa il 10 (8+5, 13−5); false = no; null = come capita.
  function fact(rng, p = {}) {
    const max = p.max || 20;
    const op = p.op === 'mix' || !p.op ? pick(rng, ['+', '-']) : p.op;
    for (let k = 0; k < 200; k++) {
      let a, b;
      if (op === '+') {
        if (p.doubles) { a = ri(rng, 2, 9); b = p.doubles === 'near' ? a + 1 : a; if (rng() < 0.5) [a, b] = [b, a]; }
        else { a = ri(rng, max === 10 ? 1 : 2, max - 1); b = ri(rng, 1, Math.min(9, max - a)); }
        const crosses = U(a) + b >= 10 && a < 10 && a + b > 10;
        if (a + b > max) continue;
        if (p.cross === true && !crosses) continue;
        if (p.cross === false && a < 10 && a + b > 10) continue;
        if (p.cross === false && a >= 10 && U(a) + b > 9) continue;
        if (p.bigFirst === false && a > b) [a, b] = [b, a];
        return { a, op, b, ans: a + b, text: show(a, op, b) };
      }
      a = ri(rng, 2, max);
      b = ri(rng, 1, Math.min(9, a));
      const crosses = a > 10 && a < 20 && a - b < 10;
      if (p.cross === true && !crosses) continue;
      if (p.cross === false && (crosses || (a > 10 && U(a) < b))) continue;
      return { a, op, b, ans: a - b, text: show(a, op, b) };
    }
    return { a: 5, op, b: 3, ans: calc(5, op, 3), text: show(5, op, 3) };
  }

  // Gli amici del 10: n + ? = 10.
  function friends(rng, p = {}) {
    const to = p.to || 10;
    if (to === 100) { const n = ri(rng, 1, 9) * 10; return { n, to, ans: to - n, text: `${n} + ? = 100` }; }
    const n = ri(rng, 1, 9);
    return { n, to, ans: to - n, text: `${n} + ? = 10` };
  }

  // Il ponte del 10: 8 + 5 = 8 + 2 + 3. Per il meno: 13 − 5 = 13 − 3 − 2.
  function bridge(rng, p = {}) {
    const op = p.op === 'mix' || !p.op ? pick(rng, ['+', '-']) : p.op;
    if (op === '+') {
      const a = ri(rng, 6, 9), b = ri(rng, 11 - a, 9);
      const first = 10 - a;
      return { a, op, b, first, rest: b - first, ans: a + b, text: show(a, op, b) };
    }
    const a = ri(rng, 11, 17), first = U(a), b = ri(rng, first + 1, 9);
    return { a, op, b, first, rest: b - first, ans: a - b, text: show(a, op, b) };
  }

  // Decine e unità. mode: read (leggi l'abaco), build (costruisci il numero), split (da e u), swap (cambio 10u = 1da).
  function place(rng, p = {}) {
    const mode = p.mode || 'read';
    if (mode === 'swap') {
      const t = ri(rng, 1, 7), u = ri(rng, 10, 18);
      return { mode, t, u, ans: t * 10 + u, text: `${t} da e ${u} u` };
    }
    const n = ri(rng, p.min || 11, p.max || 99);
    return { mode, n, t: T(n), u: U(n), ans: n, text: String(n) };
  }

  // Salti sulla linea dei numeri: +10, −10, +20, +n...
  function jump(rng, p = {}) {
    const steps = p.steps || ['+10', '-10'];
    for (let k = 0; k < 200; k++) {
      const s = pick(rng, steps);
      const op = s[0], n = s.slice(1) === 'n' ? ri(rng, 2, 9) : Number(s.slice(1));
      const a = ri(rng, 3, 95), ans = calc(a, op, n);
      if (ans < 0 || ans > 99) continue;
      if (p.cross === true && s.slice(1) === 'n' && T(a) === T(ans)) continue;
      return { a, op, b: n, ans, text: show(a, op, n) };
    }
    return { a: 24, op: '+', b: 10, ans: 34, text: '24 + 10' };
  }

  // Il trenino: un numero di partenza e 4 frecce. Tutti i vagoni restano tra 0 e 99.
  function train(rng, p = {}) {
    const steps = p.steps || ['+10', '-10', '+n', '-n', '-20', '+20'];
    for (let k = 0; k < 500; k++) {
      let v = ri(rng, 12, 70);
      const start = v, arrows = [], values = [];
      let good = true;
      for (let i = 0; i < (p.len || 4); i++) {
        const s = pick(rng, steps);
        const op = s[0], n = s.slice(1) === 'n' ? ri(rng, 2, 9) : Number(s.slice(1));
        const nv = calc(v, op, n);
        if (nv < 1 || nv > 99) { good = false; break; }
        arrows.push({ op, n }); values.push(nv); v = nv;
      }
      if (!good) continue;
      // Niente freccia uguale due volte di seguito: il trenino deve far pensare.
      if (arrows.some((x, i) => i && x.op === arrows[i - 1].op && x.n === arrows[i - 1].n)) continue;
      return { start, arrows, values };
    }
    return { start: 24, arrows: [{ op: '+', n: 10 }, { op: '+', n: 6 }, { op: '-', n: 20 }, { op: '+', n: 10 }], values: [34, 40, 20, 30] };
  }

  // Addizione in colonna. carry: no | yes | ten (le unità fanno proprio 10) | mix.
  function colAdd(rng, p = {}) {
    const kind = p.carry === 'mix' || !p.carry ? pick(rng, ['no', 'yes', 'yes', 'ten']) : p.carry;
    for (let k = 0; k < 500; k++) {
      const a = ri(rng, 10, 89);
      const b = p.small !== false && rng() < 0.15 ? ri(rng, 2, 9) : ri(rng, 10, 89);
      const us = U(a) + U(b);
      if (a + b > 99) continue;
      if (kind === 'no' && us > 9) continue;
      if (kind === 'yes' && us < 10) continue;
      if (kind === 'ten' && us !== 10) continue;
      const [x, y] = rng() < 0.2 && b < a ? [b, a] : [a, b];
      return { a: x, op: '+', b: y, ans: x + y, kind, text: show(x, '+', y) };
    }
    return { a: 24, op: '+', b: 18, ans: 42, kind: 'yes', text: '24 + 18' };
  }

  // Sottrazione in colonna. borrow: no | yes (prestito) | mix.
  function colSub(rng, p = {}) {
    const kind = p.borrow === 'mix' || !p.borrow ? pick(rng, ['no', 'yes', 'yes']) : p.borrow;
    for (let k = 0; k < 500; k++) {
      const a = ri(rng, 20, 99);
      const b = rng() < 0.15 ? ri(rng, 2, 9) : ri(rng, 10, a - 1);
      if (b >= a) continue;
      if (kind === 'no' && U(a) < U(b)) continue;
      if (kind === 'yes' && U(a) >= U(b)) continue;
      if (kind === 'yes' && T(a) - 1 - T(b) < 0) continue;
      if (kind === 'yes' && T(a - b) === 0 && rng() < 0.7) continue;
      return { a, op: '-', b, ans: a - b, kind, text: show(a, '-', b) };
    }
    return { a: 52, op: '-', b: 17, ans: 35, kind: 'yes', text: '52 − 17' };
  }
  // Ogni tanto un numero tondo, come 60 − 30: qui si vede subito se si guarda il segno.
  function colAny(rng, p = {}) {
    if (p.round && rng() < 0.2) {
      const a = ri(rng, 3, 9) * 10, b = ri(rng, 1, T(a) - 1) * 10;
      return { a, op: '-', b, ans: a - b, kind: 'no', text: show(a, '-', b) };
    }
    return rng() < 0.5 ? colAdd(rng, { carry: p.carry || 'mix' }) : colSub(rng, { borrow: p.borrow || 'mix' });
  }

  /* ---------------- Problemi ---------------- */
  const WHO = ['Babi', 'Marti', 'Fiocco', 'Stella', 'Luna', 'Nuvola', 'il nonno', 'la maestra'];
  const THINGS = [
    ['carote', 'carota'], ['mele', 'mela'], ['figurine', 'figurina'], ['caramelle', 'caramella'],
    ['ferri di cavallo', 'ferro di cavallo'], ['fiocchi', 'fiocco'], ['biscotti', 'biscotto'], ['conchiglie', 'conchiglia'],
  ];
  const PROBLEMS = {
    add: [
      (x, a, b) => ({ t: `${x.w1} ha ${a} ${x.th}. ${x.w2} gliene regala altre ${b}. Quante ${x.th} ha ora ${x.w1}?`, key: ['gliene regala', 'ha ora'] }),
      (x, a, b) => ({ t: `Nella scuderia ci sono ${a} cavalli. Arrivano altri ${b} cavalli. Quanti cavalli ci sono in tutto?`, key: ['arrivano', 'in tutto'] }),
      (x, a, b) => ({ t: `Nel salvadanaio ci sono ${a} euro. ${x.w1} aggiunge ${b} euro. Quanti euro ci sono adesso?`, key: ['aggiunge', 'adesso'] }),
      (x, a, b) => ({ t: `Nel prato ci sono ${a} coniglietti bianchi e ${b} coniglietti grigi. Quanti coniglietti ci sono in tutto?`, key: ['e', 'in tutto'] }),
    ],
    sub: [
      (x, a, b) => ({ t: `${x.w1} ha ${a} ${x.th}. Ne regala ${b} ai suoi amici. Quante ${x.th} le rimangono?`, key: ['ne regala', 'rimangono'] }),
      (x, a, b) => ({ t: `Nel cesto ci sono ${a} carote. I cavalli ne mangiano ${b}. Quante carote restano nel cesto?`, key: ['mangiano', 'restano'] }),
      (x, a, b) => ({ t: `Nel recinto ci sono ${a} coniglietti. ${b} saltano fuori. Quanti coniglietti sono rimasti nel recinto?`, key: ['saltano fuori', 'rimasti'] }),
      (x, a, b) => ({ t: `${x.w1} ha ${a} euro e spende ${b} euro per una spazzola per Stella. Quanti euro le restano?`, key: ['spende', 'restano'] }),
    ],
    conf: [
      (x, a, b) => ({ t: `Al gioco dei salti Stella fa ${a} punti, Fiocco fa ${b} punti. Quanti punti in più ha fatto Stella?`, key: ['in più'] }),
      (x, a, b) => ({ t: `${x.w1} ha ${a} anni, sua cugina ha ${b} anni. Qual è la differenza tra le loro età?`, key: ['differenza'] }),
      (x, a, b) => ({ t: `Nuvola ha mangiato ${a} carote, Luna ne ha mangiate ${b}. Quante carote in meno ha mangiato Luna?`, key: ['in meno'] }),
      (x, a, b) => ({ t: `Il cavallo bianco è alto ${a} spanne, il pony è alto ${b} spanne. Di quante spanne il cavallo è più alto del pony?`, key: ['più alto'] }),
    ],
    miss: [
      (x, a, b) => ({ t: `${x.w1} vuole collezionare ${a} figurine. Ne ha già ${b}. Quante figurine le mancano?`, key: ['mancano'] }),
      (x, a, b) => ({ t: `Il recinto ha posto per ${a} pony. Ci sono già ${b} pony. Quanti pony possono ancora entrare?`, key: ['ancora'] }),
    ],
    group: [
      (x, k, g) => ({ t: `Per la torta uso ${g} confezioni con ${k} uova ciascuna. Quante uova uso in tutto?`, key: ['ciascuna'] }),
      (x, k, g) => ({ t: `${x.w1} prepara ${g} sacchetti con ${k} carote ciascuno. Quante carote servono in tutto?`, key: ['ciascuno'] }),
      (x, k, g) => ({ t: `Ci sono ${g} cavalli. Ogni cavallo ha 4 zampe. Quante zampe ci sono in tutto?`, key: ['ogni'], fixed: 4 }),
    ],
  };
  function problem(rng, p = {}) {
    const type = pick(rng, p.types || ['add', 'sub']);
    const max = p.max || 99;
    const [w1, w2] = shuffle(WHO.slice(0, 6), rng);
    const [th] = pick(rng, THINGS);
    const x = { w1, w2, th };
    const tpl = pick(rng, PROBLEMS[type]);
    let a, b, op, opts, ans;
    if (type === 'group') {
      const g = ri(rng, 2, 3);
      const probe = tpl(x, 0, g);
      let k = probe.fixed || ri(rng, 2, 9);
      if (k === g) k = g + 1 + ri(rng, 0, 5);
      const out = tpl(x, k, g);
      const right = Array(g).fill(k).join(' + ');
      opts = shuffle([right, `${k} + ${g}`, `${k} − ${g}`], rng);
      return { type, text: out.t, key: out.key, right, opts, ans: k * g, k, g };
    }
    for (let k = 0; k < 200; k++) {
      a = ri(rng, max <= 20 ? 6 : 12, max); b = ri(rng, 2, a - 2);
      if (type === 'add' && a + b > max) continue;
      if (type === 'conf' || type === 'sub' || type === 'miss') { if (a - b < 1) continue; }
      break;
    }
    if (type === 'conf' && /anni/.test(tpl(x, a, b).t)) { a = ri(rng, 8, 18); b = ri(rng, 3, a - 1); }
    op = type === 'add' ? '+' : '-';
    ans = calc(a, op, b);
    const out = tpl(x, a, b);
    const right = show(a, op, b);
    const wrong = op === '+' ? [show(a, '-', b), show(b, '-', a)] : [show(a, '+', b), show(b, '-', a)];
    // Come a scuola: anche l'operazione giusta "scritta al contrario" (13 + 24) è giusta per l'addizione.
    if (op === '+') wrong[1] = show(b, '+', a);
    opts = shuffle([right, ...wrong], rng);
    const okSet = op === '+' ? [right, show(b, '+', a)] : [right];
    return { type, text: out.t, key: out.key, a, b, op, right, ok: okSet, opts, ans };
  }

  /* ---------------- Problema completo (metodo della maestra) ----------------
     Si cerchiano i numeri, si sottolinea la domanda, poi DATI, OPERAZIONE e RISPOSTA.
     s: frasi del testo (l'ultima è la domanda); l: cosa vuol dire ogni numero; r: frase della risposta. */
  const SOLVE = {
    add: [
      (a, b) => ({ s: ['Dei gattini sono in spiaggia.', `${a} prendono il sole e ${b} giocano a carte.`, 'Quanti gattini ci sono in tutto?'], l: ['gattini che prendono il sole', 'gattini che giocano a carte', 'gattini in tutto'], r: (n) => `In tutto ci sono ${n} gattini.` }),
      (a, b) => ({ s: [`Marta ha ${a} matite rosse e ${b} matite blu.`, 'Quante matite ha in tutto?'], l: ['matite rosse', 'matite blu', 'matite in tutto'], r: (n) => `In tutto Marta ha ${n} matite.` }),
      (a, b) => ({ s: [`Nella scuderia ci sono ${a} cavalli bianchi e ${b} cavalli neri.`, 'Quanti cavalli ci sono in tutto?'], l: ['cavalli bianchi', 'cavalli neri', 'cavalli in tutto'], r: (n) => `In tutto ci sono ${n} cavalli.` }),
      (a, b) => ({ s: [`Babi raccoglie ${a} fragole la mattina.`, `Il pomeriggio ne raccoglie altre ${b}.`, 'Quante fragole raccoglie in tutto?'], l: ['fragole della mattina', 'fragole del pomeriggio', 'fragole in tutto'], r: (n) => `In tutto Babi raccoglie ${n} fragole.` }),
      (a, b) => ({ s: [`Sull'albero ci sono ${a} uccellini.`, `Ne arrivano altri ${b}.`, 'Quanti uccellini ci sono ora sull\u2019albero?'], l: ['uccellini sull\u2019albero', 'uccellini che arrivano', 'uccellini ora'], r: (n) => `Ora sull'albero ci sono ${n} uccellini.` }),
    ],
    sub: [
      (a, b) => ({ s: [`Nel prato ci sono ${a} coniglietti.`, `${b} coniglietti tornano nella tana.`, 'Quanti coniglietti restano nel prato?'], l: ['coniglietti nel prato', 'coniglietti che tornano nella tana', 'coniglietti che restano'], r: (n) => `Nel prato restano ${n} coniglietti.` }),
      (a, b) => ({ s: [`Luca ha ${a} figurine.`, `Ne regala ${b} a Marti.`, 'Quante figurine gli rimangono?'], l: ['figurine di Luca', 'figurine regalate', 'figurine rimaste'], r: (n) => `A Luca rimangono ${n} figurine.` }),
      (a, b) => ({ s: [`Nel cesto ci sono ${a} mele.`, `Stella ne mangia ${b}.`, 'Quante mele rimangono nel cesto?'], l: ['mele nel cesto', 'mele mangiate', 'mele rimaste'], r: (n) => `Nel cesto rimangono ${n} mele.` }),
      (a, b) => ({ s: [`Sulla spiaggia ci sono ${a} gattini.`, `${b} gattini vanno a fare il bagno.`, 'Quanti gattini restano sulla spiaggia?'], l: ['gattini sulla spiaggia', 'gattini che fanno il bagno', 'gattini che restano'], r: (n) => `Sulla spiaggia restano ${n} gattini.` }),
    ],
    conf: [
      (a, b) => ({ s: [`Stella ha ${a} nastri.`, `Fiocco ha ${b} nastri.`, 'Quanti nastri in più ha Stella?'], l: ['nastri di Stella', 'nastri di Fiocco', 'nastri in più'], r: (n) => `Stella ha ${n} nastri in più.` }),
      (a, b) => ({ s: [`La maestra fa ${a} punti al gioco dei dadi.`, `Dora fa ${b} punti.`, 'Quanti punti in più ha fatto la maestra?'], l: ['punti della maestra', 'punti di Dora', 'punti in più'], r: (n) => `La maestra ha fatto ${n} punti in più.` }),
    ],
    miss: [
      (a, b) => ({ s: [`Per finire l'album servono ${a} figurine.`, `Babi ne ha già ${b}.`, 'Quante figurine le mancano?'], l: ['figurine che servono', 'figurine che ha', 'figurine che mancano'], r: (n) => `Le mancano ${n} figurine.` }),
    ],
  };
  function solveProblem(rng, p = {}) {
    const type = pick(rng, p.types || ['add', 'sub']);
    const max = p.max || 20;
    let a, b;
    for (let k = 0; k < 300; k++) {
      if (type === 'add') { a = ri(rng, max <= 20 ? 2 : 10, max <= 20 ? 14 : 80); b = ri(rng, 2, Math.max(2, max - a)); if (a + b > max) continue; }
      else { a = ri(rng, max <= 20 ? 6 : 20, max); b = ri(rng, 2, a - 2); }
      if (a !== b) break;
    }
    const op = type === 'add' ? '+' : '-';
    const ans = calc(a, op, b);
    const t = pick(rng, SOLVE[type])(a, b);
    const wrong = op === '+' ? Math.abs(a - b) : a + b;
    const right = t.r(ans);
    // Distrattori: il risultato dell'altra operazione e un numero copiato dal testo.
    const others = [wrong, a, b, ans + 10].filter((v, i, arr) => v !== ans && v > 0 && arr.indexOf(v) === i).slice(0, 2);
    const answers = shuffle([right, ...others.map(t.r)], rng);
    return { type, a, b, op, ans, sentences: t.s, labels: t.l, right, answers };
  }

  /* ---------------- Tabelle e grafici ---------------- */
  const KIDS_NAMES = ['Anna', 'Sara', 'Marco', 'Dario', 'Luca', 'Gaia'];
  const DAYS = ['Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì'];
  function table(rng) {
    for (let k = 0; k < 200; k++) {
      const names = shuffle(KIDS_NAMES, rng).slice(0, 4);
      const grid = names.map(() => DAYS.map(() => rng() < 0.4));
      const perKid = grid.map((r) => r.filter(Boolean).length);
      const perDay = DAYS.map((_, d) => grid.filter((r) => r[d]).length);
      const uniq = (arr, f) => arr.filter((v) => v === f(...arr)).length === 1;
      if (!uniq(perKid, Math.max) || !uniq(perKid, Math.min) || !uniq(perDay, Math.max)) continue;
      const qs = [
        { q: 'Chi ha fatto più assenze?', word: 'più', opts: names, ans: names[perKid.indexOf(Math.max(...perKid))] },
        { q: 'Chi ha fatto meno assenze?', word: 'meno', opts: names, ans: names[perKid.indexOf(Math.min(...perKid))] },
        { q: 'In quale giorno ci sono state più assenze?', word: 'più', opts: DAYS, ans: DAYS[perDay.indexOf(Math.max(...perDay))] },
      ];
      const who = ri(rng, 0, 3);
      qs.push({ q: `Quante assenze ha fatto ${names[who]}?`, num: true, ans: perKid[who] });
      return { names, days: DAYS, grid, perKid, perDay, ...pick(rng, qs) };
    }
    return null;
  }
  function chart(rng) {
    const a = ri(rng, 4, 15), b = ri(rng, 4, 15);
    if (a === b) return chart(rng);
    const bars = [{ name: 'maschi', v: a }, { name: 'femmine', v: b }];
    const qs = [
      { q: 'Quanti sono i maschi?', num: true, ans: a },
      { q: 'Quante sono le femmine?', num: true, ans: b },
      { q: 'Quanti bambini ci sono in tutto?', num: true, ans: a + b, op: `${a} + ${b}` },
      { q: `Quanti ${a > b ? 'maschi' : 'femmine'} in più ci sono?`, num: true, ans: Math.abs(a - b), op: `${Math.max(a, b)} − ${Math.min(a, b)}` },
    ];
    return { bars, max: 16, ...pick(rng, qs) };
  }

  /* ---------------- Diagnosi degli errori ---------------- */
  // Riconosce l'errore più probabile e lo spiega con parole semplici. Il codice serve alla pagina dei grandi.
  function diagnose(a, op, b, ans) {
    const right = calc(a, op, b);
    if (ans === right) return { code: 'ok', msg: '' };
    const c = column(a, op, b);
    const sgn = SIGN[op];
    if (op === '-' && ans === a + b) {
      return { code: 'sign', msg: `Hai fatto un'addizione! Guarda il segno: è un MENO (${sgn}). Il meno vuol dire togliere: il numero deve diventare più piccolo.` };
    }
    if (op === '+' && (ans === a - b || ans === b - a)) {
      return { code: 'sign', msg: 'Hai tolto! Guarda il segno: è un PIÙ (+). Il più vuol dire mettere insieme: il numero diventa più grande.' };
    }
    if (op === '+' && c.carry) {
      if (ans === right - 10) {
        return c.uSum === 10
          ? { code: 'ten', msg: `${c.ua} + ${c.ub} fa 10. Dieci unità sono 1 decina e 0 unità: nelle unità scrivi 0 e porti 1 decina sul tetto delle decine.` }
          : { code: 'carry', msg: `Ti sei dimenticata il riporto! ${c.ua} + ${c.ub} = ${c.uSum}: scrivi ${c.ru} nelle unità e porti 1 decina sul tetto. Poi la conti con le altre decine.` };
      }
      if (ans === (c.ta + c.tb) * 100 + c.uSum) {
        return { code: 'carry', msg: `Nella casetta delle unità ci sta una cifra sola! ${c.uSum} è 1 decina e ${c.ru} unità: scrivi ${c.ru} e porta 1 sul tetto delle decine.` };
      }
      if (c.uSum === 10 && U(ans) !== 0) {
        return { code: 'ten', msg: `${c.ua} + ${c.ub} fa 10. Dieci unità sono 1 decina e 0 unità: nelle unità scrivi 0 e porti 1 decina.` };
      }
    }
    if (op === '-' && c.borrow) {
      const swapped = (c.ta - c.tb) * 10 + (c.ub - c.ua);
      if (ans === swapped) {
        return { code: 'borrow', msg: `Nelle unità hai fatto ${c.ub} − ${c.ua}, al contrario! Sopra c'è ${c.ua}, che è più piccolo di ${c.ub}: chiedi in prestito una decina. ${c.ua} diventa ${c.uTop}, e ${c.uTop} − ${c.ub} = ${c.ru}.` };
      }
      if (ans === right + 10) {
        return { code: 'borrowTens', msg: `Hai fatto il prestito, bravissima! Ma la decina prestata va tolta: le decine di sopra diventano ${c.tTop} e non più ${c.ta}.` };
      }
      if (ans === right - 10 && U(ans) === c.ru) {
        return { code: 'borrowTens', msg: `Le unità sono giuste! Nelle decine togli la decina prestata una volta sola: ${c.tTop} − ${c.tb} = ${c.rt}.` };
      }
    }
    if (Math.abs(ans - right) === 1) {
      return { code: 'one', msg: 'Ci sei quasi, manca solo 1! Quando conti in avanti, il numero da cui parti non si conta: si conta solo dal salto dopo.' };
    }
    if (right >= 10 && ans === U(right) * 10 + T(right) && U(right) !== T(right)) {
      return { code: 'swap', msg: `Hai scambiato decine e unità! Le decine vanno a sinistra (rosse), le unità a destra (blu): si scrive ${right}.` };
    }
    if (right >= 10 && ans >= 0 && U(ans) === U(right) && T(ans) !== T(right)) {
      return { code: 'tens', msg: `Le unità sono giuste! Ricontrolla le decine: ${c.op === '+' ? `${c.ta} + ${c.tb}${c.carry ? ' + 1 del riporto' : ''}` : `${c.borrow ? c.tTop : c.ta} − ${c.tb}`}.` };
    }
    if (right >= 10 && T(ans) === T(right) && U(ans) !== U(right)) {
      return { code: 'units', msg: 'Le decine sono giuste! Ricontrolla le unità, con calma.' };
    }
    // Nessun errore tipico riconosciuto: si rifà il procedimento con calma.
    if (a <= 20 && b < 10) {
      return { code: 'other', msg: op === '+' ? `Rifacciamolo con calma: parti dal numero più grande, ${Math.max(a, b)}, e fai ${Math.min(a, b)} salti in avanti.` : `Rifacciamolo con calma: parti da ${a} e torna indietro di ${b} salti.` };
    }
    if (op === '+') {
      return { code: 'other', msg: `Rifacciamolo con calma, in colonna: prima le unità, ${c.ua} + ${c.ub} = ${c.uSum}${c.carry ? ' (c\u2019è il riporto!)' : ''}. Poi le decine.` };
    }
    return { code: 'other', msg: `Rifacciamolo con calma: prima le unità, ${c.borrow ? `con il prestito: ${c.uTop} − ${c.ub}` : `${c.ua} − ${c.ub}`}. Poi le decine: ${c.tTop} − ${c.tb}.` };
  }

  // Che tipo di errore è, detto ai grandi.
  const DIAG_LABEL = {
    sign: 'Fa l\u2019operazione sbagliata (somma invece di togliere, o il contrario)',
    carry: 'Dimentica il riporto',
    ten: 'Quando le unità fanno esattamente 10',
    borrow: 'Nel prestito toglie la cifra piccola dalla grande',
    borrowTens: 'Dopo il prestito non abbassa le decine',
    one: 'Sbaglia di 1 contando (conta anche il numero di partenza)',
    swap: 'Scambia decine e unità',
    tens: 'Sbaglia le decine',
    units: 'Sbaglia le unità',
    pickOp: 'Nei problemi sceglie l\u2019operazione sbagliata',
    other: 'Altri errori',
  };

  /* ---------------- Statistiche e ripasso ---------------- */
  const KEEP = 12;
  function record(stats, skill, ok) {
    const s = { ...stats };
    s[skill] = [...(s[skill] || []), ok ? 1 : 0].slice(-KEEP);
    return s;
  }
  function accuracy(stats, skill) {
    const r = stats[skill];
    if (!r || !r.length) return null;
    return r.reduce((x, y) => x + y, 0) / r.length;
  }
  // Le abilità più deboli, tra quelle già incontrate: le prime a tornare nel ripasso.
  function weakest(stats, skills, n) {
    return skills
      .filter((k) => stats[k] && stats[k].length)
      .map((k) => ({ k, acc: accuracy(stats, k) }))
      .sort((x, y) => x.acc - y.acc)
      .slice(0, n)
      .map((x) => x.k);
  }
  function starsFor(mistakes) { return mistakes <= 1 ? 3 : mistakes <= 3 ? 2 : 1; }

  return {
    mulberry32, ri, pick, shuffle, T, U, SIGN, show, calc,
    column, fact, friends, bridge, place, jump, train, colAdd, colSub, colAny, problem, solveProblem, table, chart,
    diagnose, DIAG_LABEL, record, accuracy, weakest, starsFor,
  };
});
