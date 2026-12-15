/* Logica pura del ripasso: pianifica la lezione, sceglie gli esercizi, aggiorna la memoria di ogni parola.
   Nessun accesso al DOM: si usa uguale nel browser e nei test con Node. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SRS = factory();
})(typeof self !== 'undefined' ? self : globalThis, function () {
  'use strict';

  // Giorni di attesa per ogni livello di memoria (box). Box 0 = appena vista.
  const INTERVALS = [0, 1, 2, 4, 7, 14, 30, 60];
  const MAX_BOX = INTERVALS.length - 1;
  const NEW_PER_DAY = 5;
  const MAX_REVIEW = 14;
  const MAX_PHRASES_PER_DAY = 4;
  // Lezioni in più nello stesso giorno: novità come una lezione normale, e i ripassi che restano.
  const MORE_NEW = 5;
  const MORE_REVIEW = 6;
  // Parole troppo piccole per il "completa la frase": si nasconde una parola che conta.
  const GAP_SKIP = new Set(['a', 'an', 'the', 'is', 'i', 'am', 'are', 'my', 'to', 'in', 'on', 'at', 'it', 'you', 'do', 'can', 'he', 'she', 'we', 'they', 'his', 'her', 'with', 'of', 'this', 'by', 'me']);
  const LEARNED_BOX = 3;

  function dayNumber(date) {
    return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  }

  function shuffle(arr, rng) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function newCard(today) {
    return { box: 0, due: today, right: 0, wrong: 0, seen: 0, added: today };
  }

  /** Aggiorna una carta dopo il primo tentativo della giornata. Un errore fa scendere di due livelli, mai sotto 1. */
  /** hinted: risposta giusta ma con l'aiutino. Conta come giusta, però la voce non sale di livello e torna domani. */
  function grade(card, ok, today, hinted) {
    const c = Object.assign(newCard(today), card || {});
    c.seen += 1;
    if (ok && hinted) { c.box = Math.max(1, c.box); c.right += 1; c.due = today + 1; c.last = today; return c; }
    if (ok) { c.box = Math.min(MAX_BOX, c.box + 1); c.right += 1; }
    else { c.box = Math.max(1, c.box - 2); c.wrong += 1; }
    c.due = today + INTERVALS[c.box];
    c.last = today;
    return c;
  }

  /** Da 0 a 5 cuori. */
  function mastery(card) {
    if (!card) return 0;
    return Math.min(5, Math.ceil((card.box * 5) / MAX_BOX));
  }
  const isLearned = (card) => !!card && card.box >= LEARNED_BOX;

  function recentAccuracy(state, today, days = 3) {
    let ok = 0, total = 0;
    for (let d = today - 1, seen = 0; d >= today - 14 && seen < days; d--) {
      const log = state.days && state.days[d];
      if (log && log.total) { ok += log.ok; total += log.total; seen++; }
    }
    return total ? ok / total : 1;
  }

  function streak(state, today) {
    const days = state.days || {};
    let d = days[today] && days[today].done ? today : today - 1;
    let n = 0;
    while (days[d] && days[d].done) { n++; d--; }
    return n;
  }

  const RECOVER_WINDOW = 7;

  /** Primo giorno in cui Giupli ha usato l'app, o null. */
  function firstDay(state) {
    const days = Object.keys(state.days || {}).filter((d) => state.days[d].done).map(Number);
    const added = Object.values(state.cards || {}).map((c) => c.added).filter((d) => typeof d === 'number');
    const all = days.concat(added);
    return all.length ? Math.min(...all) : null;
  }

  /** Il giorno saltato più recente negli ultimi 7, se si può ancora recuperare. Uno al giorno. */
  function missedDay(state, today) {
    const first = firstDay(state);
    if (first === null || state.lastRecover === today) return null;
    const days = state.days || {};
    for (let d = today - 1; d >= Math.max(first, today - RECOVER_WINDOW); d--) {
      if (!(days[d] && days[d].done)) return d;
    }
    return null;
  }

  /** Testo per la voce: una "I" da sola viene letta "capital I", quindi le si fa dire "eye". */
  function forSpeech(text) {
    return String(text).trim() === 'I' ? 'eye' : String(text);
  }

  /** Quali parole ripassare e quali introdurre oggi. */
  function planSession(state, items, today, opts) {
    const mode = (opts && opts.mode) || 'normal';
    const cards = state.cards || {};
    const introduced = items.filter((it) => cards[it.id]);

    const weakestFirst = () => introduced.slice().sort((a, b) =>
      (cards[a.id].box - cards[b.id].box) || (cards[b.id].wrong - cards[a.id].wrong));
    if (mode === 'extra') return { review: weakestFirst().slice(0, 8).map((x) => x.id), fresh: [] };

    const due = introduced
      .filter((it) => cards[it.id].due <= today)
      .sort((a, b) => (cards[a.id].due - cards[b.id].due) || (cards[a.id].box - cards[b.id].box));
    const review = due.slice(0, MAX_REVIEW).map((x) => x.id);

    // Il ritmo segue Giupli: rallenta se fa fatica, accelera quando va bene e non ha arretrati.
    const acc = recentAccuracy(state, today);
    let n = NEW_PER_DAY;
    if (due.length >= 14) n = 3;
    else if (acc < 0.7) n = 4;
    else if (introduced.length && due.length < 10 && acc >= 0.9) n = 8;
    else if (introduced.length && due.length < 10 && acc >= 0.8) n = 7;
    // "Altre parole nuove" dopo la lezione del giorno: poche novità e un ripasso delle più deboli.
    if (mode === 'more') n = MORE_NEW;

    const fresh = [];
    let phrases = 0;
    for (const it of items) {
      if (fresh.length >= n) break;
      if (cards[it.id]) continue;
      if (it.k === 'p') { if (phrases >= MAX_PHRASES_PER_DAY) break; phrases++; }
      fresh.push(it.id);
    }
    if (mode === 'more') {
      // Prima i ripassi ancora in scadenza (quelli rimasti fuori dalla lezione), poi le voci più deboli.
      const review = due.slice(0, MORE_REVIEW).map((x) => x.id);
      for (const it of weakestFirst()) { if (review.length >= MORE_REVIEW) break; if (!review.includes(it.id)) review.push(it.id); }
      return { review, fresh };
    }
    return { review, fresh };
  }

  /** Indice della parola da nascondere nel "completa la frase": la più lunga che conta, o -1. */
  function gapIndex(en) {
    const words = tiles(en);
    if (words.length < 2) return -1;
    let best = -1;
    words.forEach((w, i) => {
      if (GAP_SKIP.has(w.toLowerCase())) return;
      if (best < 0 || w.length > words[best].length) best = i;
    });
    return best;
  }
  const canGap = (item) => item.k === 'p' && gapIndex(item.en) >= 0;

  /**
   * Esercizio adatto a quanto bene è conosciuta una parola: prima si riconosce, poi si ricorda, poi si produce.
   * Frasi: ascolta → componi → completa o componi con parole in più → dettato.
   * Parole: ascolta → scegli → scrivi → dettato.
   */
  function exerciseFor(item, box, rng) {
    if (item.k === 's') return 'storyQ';
    const r = rng();
    if (item.k === 'p') {
      if (box <= 1) return r < 0.5 ? 'listenP' : 'build';
      if (box === 2) return canGap(item) && r < 0.5 ? 'gap' : 'buildX';
      // Da qui si produce: tradurre, scrivere sotto dettatura, rispondere a una domanda.
      const pool = ['translate', 'translate', 'dictation', 'buildX'];
      if (item.reply) pool.push('reply', 'reply');
      if (canGap(item)) pool.push('gap');
      return pool[Math.floor(r * pool.length)];
    }
    if (box <= 0) return r < 0.5 ? 'listen' : 'enIt';
    if (box === 1) return r < 0.5 ? 'itEn' : 'type';
    if (box === 2) return r < 0.6 ? 'type' : 'dictation';
    return r < 0.5 ? 'dictation' : 'type';
  }
  const easyFor = (item) => (item.k === 's' ? 'storyQ' : item.k === 'p' ? 'listenP' : 'enIt');

  const stepIds = (s) => (s.ids ? s.ids : s.id ? [s.id] : []);
  // Il gioco delle coppie usa tante parole insieme: può stare vicino a un esercizio su una di esse.
  const clash = (a, b) => !!a && !!b && a.t !== 'match' && b.t !== 'match' && stepIds(a).some((id) => stepIds(b).includes(id));

  const hasClash = (seq, head) => seq.some((st, i) => clash(st, i === 0 ? head : seq[i - 1]));

  /** Mescola la coda della lezione finché la stessa parola non compare in due esercizi di fila. */
  function spreadOut(tail, head, rng) {
    for (let tries = 0; tries < 200 && hasClash(tail, head); tries++) shuffle(tail, rng);
    return tail;
  }

  /**
   * Sequenza degli esercizi della lezione.
   * opts.firstOfUnit: id delle prime parole di ogni capitolo; prima di presentarle arriva la regoletta del capitolo.
   */
  function buildSteps(plan, state, byId, rng, opts = {}) {
    const cards = state.cards || {};
    const fresh = plan.fresh.map((id) => byId[id]);
    const steps = [];

    // 1. Presentazione di ogni novità, subito seguita da un esercizio facile.
    fresh.forEach((it, i) => {
      if (opts.firstOfUnit && opts.firstOfUnit.has(it.id)) steps.push({ t: 'tip', u: it.u });
      steps.push({ t: 'intro', id: it.id });
      steps.push({ t: it.k === 's' ? 'storyQ' : it.k === 'p' ? 'listenP' : 'listen', id: it.id });
      if (i > 0) steps.push({ t: easyFor(fresh[i - 1]), id: fresh[i - 1].id });
    });

    // 2. Gioco delle coppie con le parole nuove: entra nel mescolamento, così non segue un esercizio sulla stessa parola.
    const freshWords = fresh.filter((x) => !x.k);

    // 3. Ripassi e novità mescolati.
    const mixed = plan.review.map((id) => {
      const it = byId[id];
      return { t: exerciseFor(it, (cards[id] && cards[id].box) || 0, rng), id };
    });
    fresh.forEach((it) => mixed.push({ t: it.k === 's' ? 'storyQ' : it.k === 'p' ? 'build' : 'itEn', id: it.id }));
    if (freshWords.length >= 3) mixed.push({ t: 'match', ids: freshWords.slice(0, 4).map((x) => x.id) });
    const reviewWords = plan.review.filter((id) => !byId[id].k);
    if (reviewWords.length >= 4) mixed.push({ t: 'match', ids: shuffle(reviewWords.slice(), rng).slice(0, 4) });
    spreadOut(shuffle(mixed, rng), steps[steps.length - 1], rng);
    steps.push(...mixed);

    // 4. Ultimo giro sulle novità: la ripetizione a distanza fissa la memoria.
    const last = shuffle(fresh.map((it) => ({ t: it.k === 's' ? 'storyQ' : it.k === 'p' ? 'build' : 'type', id: it.id })), rng);
    spreadOut(last, steps[steps.length - 1], rng);
    steps.push(...last);
    return steps;
  }

  // Forme contratte: "I'm" e "I am" valgono uguale.
  const CONTRACTIONS = [[/\bi'm\b/g, 'i am'], [/\b(you|we|they)'re\b/g, '$1 are'], [/\b(it|he|she|that|what|where)'s\b/g, '$1 is'],
    [/\bcan't\b/g, 'cannot'], [/\bwon't\b/g, 'will not'], [/\b(\w+)n't\b/g, '$1 not'], [/\b(i|you|we|they|he|she|it)'ll\b/g, '$1 will'],
    [/\b(i|you|we|they)'ve\b/g, '$1 have'], [/\b(i|you|we|they|he|she)'d\b/g, '$1 would'],
    // Sul telefono l'apostrofo si salta spesso: "dont", "cant", "im" valgono come "don't", "can't", "I'm".
    [/\bcant\b/g, 'cannot'], [/\b(do|does|did|is|are|was|were|has|have|could|would|should)nt\b/g, '$1 not'], [/\bim\b/g, 'i am']];
  function normalize(s) {
    let t = String(s).toLowerCase().replace(/[’`]/g, "'").replace(/[.,!?;:"()]/g, ' ').replace(/\s+/g, ' ').trim();
    CONTRACTIONS.forEach(([re, to]) => { t = t.replace(re, to); });
    return t.replace(/\bcan not\b/g, 'cannot');
  }

  function levenshtein(a, b) {
    const m = a.length, n = b.length;
    let prev = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) {
      const cur = [i];
      for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
    return prev[n];
  }

  /** 'exact', 'close' (piccoli errori di battitura: 1 su parole di almeno 4 lettere, 2 sulle frasi lunghe) o 'no'. */
  function checkTyped(input, target) {
    const a = normalize(input), b = normalize(target);
    if (!a) return 'no';
    if (a === b) return 'exact';
    const allowed = b.length >= 14 ? 2 : b.length >= 4 ? 1 : 0;
    if (allowed && levenshtein(a, b) <= allowed) return 'close';
    return 'no';
  }

  /** Parole della frase come tessere, senza punteggiatura. */
  function tiles(en) {
    return en.replace(/[.,!?]/g, '').split(/\s+/).filter(Boolean);
  }

  return {
    INTERVALS, MAX_BOX, NEW_PER_DAY, MAX_REVIEW, LEARNED_BOX, MORE_NEW, MORE_REVIEW,
    dayNumber, shuffle, newCard, grade, mastery, isLearned, recentAccuracy, streak, firstDay, missedDay, forSpeech, RECOVER_WINDOW,
    planSession, exerciseFor, easyFor, buildSteps, spreadOut, normalize, levenshtein, checkTyped, tiles, gapIndex, canGap,
  };
});
