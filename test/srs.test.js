// Esegui con: node --test test/
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const SRS = require('../srs.js');
const { items, units } = require('../data.js');

const byId = Object.fromEntries(items.map((i) => [i.id, i]));
const seeded = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const T = 20000;

test('il corso ha id unici e campi completi', () => {
  const ids = new Set();
  const unitIds = new Set(units.map((u) => u.id));
  for (const it of items) {
    assert.ok(!ids.has(it.id), 'id doppio: ' + it.id);
    ids.add(it.id);
    for (const f of ['en', 'it', 'pr', 'em']) assert.ok(it[f], `${it.id} senza ${f}`);
    assert.ok(unitIds.has(it.u), `${it.id} in un capitolo inesistente`);
  }
  assert.ok(items.length >= 90);
});

test('grade: risposta giusta sale di livello e allunga l\'attesa', () => {
  let c = SRS.grade(null, true, T);
  assert.equal(c.box, 1); assert.equal(c.due, T + 1);
  c = SRS.grade(c, true, T + 1);
  assert.equal(c.box, 2); assert.equal(c.due, T + 1 + 2);
  c = SRS.grade(c, true, T + 3);
  assert.equal(c.box, 3); assert.equal(c.due, T + 3 + 4);
  assert.ok(SRS.isLearned(c));
});

test('grade: un errore scende di due livelli ma mai sotto 1', () => {
  let c = { box: 5, due: T, right: 5, wrong: 0, seen: 5 };
  c = SRS.grade(c, false, T);
  assert.equal(c.box, 3); assert.equal(c.due, T + 4); assert.equal(c.wrong, 1);
  c = SRS.grade({ box: 1 }, false, T);
  assert.equal(c.box, 1); assert.equal(c.due, T + 1);
  c = SRS.grade({ box: SRS.MAX_BOX }, true, T);
  assert.equal(c.box, SRS.MAX_BOX);
});

test('primo giorno: 5 novità nell\'ordine del corso, nessun ripasso', () => {
  const plan = SRS.planSession({ cards: {}, days: {} }, items, T);
  assert.deepEqual(plan.review, []);
  assert.deepEqual(plan.fresh, items.slice(0, 5).map((i) => i.id));
});

test('molti ripassi: solo 3 novità e al massimo 14 ripassi', () => {
  const cards = {};
  items.slice(0, 20).forEach((it, i) => { cards[it.id] = { box: 1, due: T - (i % 3), right: 1, wrong: 0, seen: 1 }; });
  const plan = SRS.planSession({ cards, days: {} }, items, T);
  assert.equal(plan.review.length, SRS.MAX_REVIEW);
  assert.equal(plan.fresh.length, 3);
  assert.equal(plan.fresh[0], items[20].id);
});

test('giorni difficili: con meno del 70% di risposte giuste le novità scendono a 4', () => {
  const state = { cards: {}, days: { [T - 1]: { done: true, ok: 5, total: 10 } } };
  assert.equal(SRS.planSession(state, items, T).fresh.length, 4);
});

test('al massimo 4 frasi nuove al giorno', () => {
  const cards = {};
  items.filter((i) => i.k !== 'p').forEach((it) => { cards[it.id] = { box: 7, due: T + 30 }; });
  const plan = SRS.planSession({ cards, days: {} }, items, T);
  assert.ok(plan.fresh.length <= 4);
  plan.fresh.forEach((id) => assert.equal(byId[id].k, 'p'));
});

test('primo giorno: mai la stessa parola in due esercizi singoli di fila', () => {
  const state = { cards: {}, days: {} };
  for (let seed = 1; seed < 60; seed++) {
    const steps = SRS.buildSteps(SRS.planSession(state, items, T), state, byId, seeded(seed));
    steps.forEach((s, i) => {
      if (i === 0 || steps[i - 1].t === 'intro' || s.t === 'match' || steps[i - 1].t === 'match') return;
      const ids = s.ids || [s.id], prev = steps[i - 1].ids || [steps[i - 1].id];
      assert.ok(!ids.some((id) => prev.includes(id)), `seed ${seed} passo ${i}`);
    });
  }
});

test('la lezione presenta ogni novità prima di esercitarla e non ripete la stessa parola di fila (tranne subito dopo la presentazione)', () => {
  const cards = {};
  items.slice(0, 12).forEach((it, i) => { cards[it.id] = { box: i % 5, due: T, right: 1, wrong: 0, seen: 1 }; });
  const state = { cards, days: {} };
  for (let seed = 1; seed < 40; seed++) {
    const plan = SRS.planSession(state, items, T);
    const steps = SRS.buildSteps(plan, state, byId, seeded(seed));
    const introAt = {};
    steps.forEach((s, i) => {
      if (s.t === 'intro') introAt[s.id] = i;
      const ids = s.ids || [s.id];
      ids.forEach((id) => { if (plan.fresh.includes(id) && s.t !== 'intro') assert.ok(introAt[id] < i, `${id} esercitata prima di essere presentata`); });
      if (i > 0 && steps[i - 1].t !== 'intro' && s.t !== 'match' && steps[i - 1].t !== 'match') {
        const prev = steps[i - 1].ids || [steps[i - 1].id];
        assert.ok(!ids.some((id) => prev.includes(id)), `stessa parola di fila al passo ${i} (seed ${seed})`);
      }
    });
    assert.ok(steps.length >= 20 && steps.length <= 50, 'lezione di ' + steps.length + ' esercizi');
  }
});

test('checkTyped perdona maiuscole, punteggiatura e un errore di battitura', () => {
  assert.equal(SRS.checkTyped('Hello', 'hello'), 'exact');
  assert.equal(SRS.checkTyped('  thank you! ', 'thank you'), 'exact');
  assert.equal(SRS.checkTyped('helo', 'hello'), 'close');
  assert.equal(SRS.checkTyped('yse', 'yes'), 'no');
  assert.equal(SRS.checkTyped('', 'yes'), 'no');
  assert.equal(SRS.checkTyped('I dont understand', "I don't understand"), 'exact', 'senza apostrofo vale uguale');
  assert.equal(SRS.checkTyped('I dont understnd', "I don't understand"), 'close');
});

test('streak conta i giorni consecutivi, anche se oggi non è ancora fatto', () => {
  const days = { [T - 1]: { done: true }, [T - 2]: { done: true }, [T - 4]: { done: true } };
  assert.equal(SRS.streak({ days }, T), 2);
  days[T] = { done: true };
  assert.equal(SRS.streak({ days }, T), 3);
  assert.equal(SRS.streak({ days: {} }, T), 0);
});

test('tiles toglie la punteggiatura e tiene gli apostrofi', () => {
  assert.deepEqual(SRS.tiles("I don't understand"), ['I', "don't", 'understand']);
  assert.deepEqual(SRS.tiles('A coffee, please'), ['A', 'coffee', 'please']);
});

test('quando va bene il ritmo accelera: 7 novità sopra l\'80%, 8 sopra il 90%', () => {
  const cards = { [items[0].id]: { box: 2, due: T + 1 } };
  const s80 = { cards, days: { [T - 1]: { done: true, ok: 17, total: 20 } } };
  const s90 = { cards, days: { [T - 1]: { done: true, ok: 19, total: 20 } } };
  assert.equal(SRS.planSession(s80, items, T).fresh.length, 7);
  assert.equal(SRS.planSession(s90, items, T).fresh.length, 8);
});

test('forSpeech: la "I" da sola si legge "eye", il resto non cambia', () => {
  assert.equal(SRS.forSpeech('I'), 'eye');
  assert.equal(SRS.forSpeech(' I '), 'eye');
  assert.equal(SRS.forSpeech('I love you'), 'I love you');
  assert.equal(SRS.forSpeech('hello'), 'hello');
});

test('missedDay: propone il giorno saltato più recente, al massimo 7 giorni indietro e uno al giorno', () => {
  const cards = { hello: { box: 1, due: T, added: T - 10 } };
  const days = {};
  for (let d = T - 10; d < T; d++) days[d] = { done: true };
  delete days[T - 3];
  assert.equal(SRS.missedDay({ cards, days }, T), T - 3);
  delete days[T - 1];
  assert.equal(SRS.missedDay({ cards, days }, T), T - 1);
  assert.equal(SRS.missedDay({ cards, days, lastRecover: T }, T), null);
  const old = { cards, days: { ...days, [T - 1]: { done: true }, [T - 3]: { done: true } } };
  delete old.days[T - 9];
  assert.equal(SRS.missedDay(old, T), null, 'oltre i 7 giorni non si recupera');
  assert.equal(SRS.missedDay({ cards: {}, days: {} }, T), null, 'prima del primo giorno non c\'è nulla da recuperare');
});

test('un giorno recuperato ricuce i giorni di fila', () => {
  const days = { [T - 1]: { done: true, recovered: true }, [T - 2]: { done: true }, [T]: { done: true } };
  assert.equal(SRS.streak({ days }, T), 3);
});

test('livello 2: i capitoli del livello 1 restano identici e in testa al corso', () => {
  const { levels } = require('../data.js');
  assert.deepEqual(levels.map((l) => l.lv), [1, 2, 3]);
  const lv = Object.fromEntries(units.map((u) => [u.id, u.lv]));
  const firstLv2 = items.findIndex((i) => lv[i.u] === 2);
  assert.equal(firstLv2, 98, 'le 98 voci del livello 1 vengono prima');
  assert.ok(items.slice(firstLv2).every((i) => lv[i.u] >= 2));
  units.forEach((u) => assert.ok(u.tip && u.tip.title && u.tip.text && u.tip.ex.length, 'regoletta mancante: ' + u.id));
});

test('la regoletta arriva prima della prima voce di un capitolo nuovo', () => {
  const firstOfUnit = new Set(units.map((u) => items.find((i) => i.u === u.id).id));
  const state = { cards: {}, days: {} };
  const steps = SRS.buildSteps(SRS.planSession(state, items, T), state, byId, seeded(2), { firstOfUnit });
  assert.deepEqual(steps[0], { t: 'tip', u: 'saluti' });
  assert.equal(steps[1].t, 'intro');
});

test('esercizi più difficili quando la voce è ben ricordata', () => {
  const r = seeded(9);
  const phrase = items.find((i) => i.id === 'p-i-would-like-the-fish');
  const question = items.find((i) => i.reply);
  for (let k = 0; k < 60; k++) {
    assert.ok(['listenP', 'build'].includes(SRS.exerciseFor(phrase, 1, r)));
    assert.ok(['gap', 'buildX'].includes(SRS.exerciseFor(phrase, 2, r)));
    assert.ok(['translate', 'dictation', 'gap', 'buildX'].includes(SRS.exerciseFor(phrase, 3, r)));
    assert.ok(['translate', 'dictation', 'gap', 'buildX', 'reply'].includes(SRS.exerciseFor(question, 4, r)));
    assert.ok(['itEn', 'type'].includes(SRS.exerciseFor(byId.fish, 1, r)), 'si scrive già dal secondo incontro');
    assert.ok(['dictation', 'type'].includes(SRS.exerciseFor(byId.fish, 3, r)));
  }
  items.filter((i) => i.k === 'p' && i.en.split(' ').length >= 2).forEach((i) => assert.ok(SRS.canGap(i), 'frase senza parola da completare: ' + i.en));
});

test('completa la frase nasconde la parola che conta', () => {
  assert.equal(SRS.tiles('I would like the fish')[SRS.gapIndex('I would like the fish')], 'would');
  assert.equal(SRS.tiles('Turn left')[SRS.gapIndex('Turn left')], 'Turn');
  assert.equal(SRS.gapIndex('hello'), -1);
});

test('dettato: sulle frasi lunghe perdona due errori di battitura', () => {
  assert.equal(SRS.checkTyped('a table for two pleas', 'A table for two, please'), 'close');
  assert.equal(SRS.checkTyped('a tabel for tow please', 'A table for two, please'), 'no');
  assert.equal(SRS.checkTyped('I would lik the fsh', 'I would like the fish'), 'close');
});

test('aiutino: la risposta conta, ma la voce non sale di livello e torna domani', () => {
  const c = SRS.grade({ box: 3, due: T, right: 2, wrong: 0, seen: 2 }, true, T, true);
  assert.equal(c.box, 3);
  assert.equal(c.due, T + 1);
  assert.equal(c.right, 3);
});

test('lezione in più nello stesso giorno: 5 novità dopo quelle già viste e 6 ripassi', () => {
  const cards = {};
  items.slice(0, 10).forEach((it, i) => { cards[it.id] = { box: (i % 5) + 1, due: T + 3, wrong: i % 2 }; });
  const plan = SRS.planSession({ cards, days: { [T]: { done: true } } }, items, T, { mode: 'more' });
  assert.equal(plan.fresh.length, SRS.MORE_NEW);
  assert.equal(plan.fresh[0], items[10].id);
  assert.equal(plan.review.length, SRS.MORE_REVIEW);
});

test('almeno 5 lezioni intere al giorno: ogni lezione in più porta voci nuove fino alla fine del livello 2', () => {
  let cards = {};
  const lv = Object.fromEntries(units.map((u) => [u.id, u.lv]));
  const state = { cards, days: {} };
  let plan = SRS.planSession(state, items, T);
  const seen = new Set();
  for (let lesson = 1; lesson <= 6; lesson++) {
    assert.ok(plan.fresh.length >= 3, 'lezione ' + lesson + ' senza novità');
    plan.fresh.forEach((id) => { assert.ok(!seen.has(id)); seen.add(id); cards[id] = SRS.grade(null, true, T); });
    state.days[T] = { done: true, ok: 20, total: 20 };
    plan = SRS.planSession(state, items, T, { mode: 'more' });
  }
  assert.ok(seen.size >= 25);
  // Anche a livello 2 avanzato ci sono ancora novità.
  const cards2 = {};
  items.filter((i) => lv[i.u] === 1).forEach((i) => { cards2[i.id] = { box: 4, due: T + 5 }; });
  assert.ok(SRS.planSession({ cards: cards2, days: { [T]: { done: true } } }, items, T, { mode: 'more' }).fresh.every((id) => lv[byId[id].u] === 2));
});

test('forme contratte e senza apostrofo valgono come quelle intere', () => {
  assert.equal(SRS.checkTyped("I'm tired", 'I am tired'), 'exact');
  assert.equal(SRS.checkTyped('I am tired', "I'm tired"), 'exact');
  assert.equal(SRS.checkTyped('I dont have time', "I don't have time"), 'exact');
  assert.equal(SRS.checkTyped('I cant fly', "I can't fly"), 'exact');
  assert.equal(SRS.checkTyped("It's raining", 'It is raining'), 'exact');
  assert.equal(SRS.checkTyped("I'll call you back", 'I will call you back'), 'exact');
});

test('livello 3: dialoghi con battute tradotte e domande valide; risposte collegate a domande esistenti', () => {
  const dialogs = items.filter((i) => i.k === 's');
  assert.ok(dialogs.length >= 4);
  dialogs.forEach((d) => {
    assert.ok(d.lines.length >= 4 && d.lines.every(([who, en, it]) => who && en && it));
    assert.ok(d.qs.length >= 3);
    d.qs.forEach((q) => { assert.ok(q.q && q.it && q.opts.length === 3 && q.opts[q.a]); assert.equal(new Set(q.opts).size, 3); });
  });
  items.filter((i) => i.reply).forEach((i) => { assert.ok(byId[i.reply], 'risposta mancante per ' + i.id); assert.equal(byId[i.reply].k, 'p'); });
  assert.ok(items.filter((i) => i.reply).length >= 8);
});

test('le voci dei livelli 1 e 2 restano identiche e in testa: i progressi restano validi', () => {
  const lv = Object.fromEntries(units.map((u) => [u.id, u.lv]));
  const old = items.filter((i) => lv[i.u] <= 2).map((i) => i.id);
  assert.equal(old.length, 194);
  assert.deepEqual(items.slice(0, 194).map((i) => i.id), old);
});

test('i dialoghi non finiscono nel gioco delle coppie', () => {
  const dialogs = items.filter((i) => i.k === 's').map((i) => i.id);
  const state = { cards: {}, days: {} };
  const plan = { fresh: dialogs.slice(0, 2).concat(items.slice(0, 3).map((i) => i.id)), review: [] };
  const steps = SRS.buildSteps(plan, state, byId, seeded(3));
  steps.filter((s) => s.t === 'match').forEach((s) => s.ids.forEach((id) => assert.ok(!byId[id].k)));
  steps.filter((s) => s.id && byId[s.id].k === 's' && s.t !== 'intro').forEach((s) => assert.equal(s.t, 'storyQ'));
});
