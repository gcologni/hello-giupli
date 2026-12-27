const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../mate/math.js');
const C = require('../mate/course.js');

const N = 400;
const seeds = (f) => { for (let s = 1; s <= N; s++) f(M.mulberry32(s)); };

test('colonna: riporto e prestito', () => {
  assert.deepEqual(
    (({ carry, ru, rt, result }) => ({ carry, ru, rt, result }))(M.column(24, '+', 18)),
    { carry: 1, ru: 2, rt: 4, result: 42 });
  const s = M.column(52, '-', 17);
  assert.equal(s.borrow, 1); assert.equal(s.uTop, 12); assert.equal(s.tTop, 4); assert.equal(s.ru, 5); assert.equal(s.rt, 3);
  assert.equal(M.column(36, '+', 44).ru, 0);
  assert.equal(M.column(60, '-', 30).borrow, 0);
});

test('gli errori veri delle schede di Babi sono riconosciuti', () => {
  assert.equal(M.diagnose(54, '-', 12, 66).code, 'sign'); // ha sommato
  assert.equal(M.diagnose(60, '-', 30, 90).code, 'sign');
  assert.equal(M.diagnose(36, '+', 44, 77).code, 'ten'); // 6 + 4 = 10
  assert.equal(M.diagnose(36, '+', 44, 70).code, 'ten');
  assert.equal(M.diagnose(24, '+', 18, 32).code, 'carry');
  assert.equal(M.diagnose(24, '+', 18, 312).code, 'carry');
  assert.equal(M.diagnose(52, '-', 17, 45).code, 'borrow'); // 7 − 2 al contrario
  assert.equal(M.diagnose(52, '-', 17, 45).msg.includes('prestito'), true);
  assert.equal(M.diagnose(52, '-', 17, 35).code, 'ok');
  assert.equal(M.diagnose(43, '-', 17, 36).code, 'borrowTens'); // prestito fatto, decine non abbassate
  assert.equal(M.diagnose(8, '+', 3, 12).code, 'one');
  assert.equal(M.diagnose(30, '+', 12, 24).code, 'swap');
});

test('fatti entro il 20: passaggio del 10 rispettato', () => {
  seeds((r) => {
    const a = M.fact(r, { op: '+', cross: true });
    assert.ok(a.a < 10 && a.b < 10 && a.ans > 10 && a.ans <= 20, a.text);
    const b = M.fact(r, { op: '-', cross: true });
    assert.ok(b.a > 10 && b.ans < 10 && b.ans >= 0, b.text);
    const c = M.fact(r, { op: 'mix', max: 20, cross: false });
    assert.equal(c.ans, M.calc(c.a, c.op, c.b));
    assert.ok(c.ans >= 0 && c.ans <= 20);
    if (c.op === '+') assert.ok(!(c.a < 10 && c.ans > 10), c.text);
    const d = M.fact(r, { op: '+', doubles: true });
    assert.equal(d.a, d.b);
  });
});

test('ponte del 10 e amici', () => {
  seeds((r) => {
    const p = M.bridge(r, { op: '+' });
    assert.equal(p.a + p.first, 10); assert.equal(10 + p.rest, p.ans); assert.ok(p.rest > 0);
    const m = M.bridge(r, { op: '-' });
    assert.equal(m.a - m.first, 10); assert.equal(10 - m.rest, m.ans); assert.ok(m.rest > 0);
    const f = M.friends(r);
    assert.equal(f.n + f.ans, 10);
  });
});

test('colonna: i generatori fanno proprio il tipo richiesto', () => {
  seeds((r) => {
    const no = M.colAdd(r, { carry: 'no' }), yes = M.colAdd(r, { carry: 'yes' }), ten = M.colAdd(r, { carry: 'ten' });
    for (const x of [no, yes, ten]) assert.ok(x.ans <= 99 && x.a >= 2 && x.b >= 2);
    assert.equal(M.column(no.a, '+', no.b).carry, 0);
    assert.equal(M.column(yes.a, '+', yes.b).carry, 1);
    assert.equal(M.column(ten.a, '+', ten.b).uSum, 10);
    const sn = M.colSub(r, { borrow: 'no' }), sy = M.colSub(r, { borrow: 'yes' });
    assert.equal(M.column(sn.a, '-', sn.b).borrow, 0);
    assert.equal(M.column(sy.a, '-', sy.b).borrow, 1);
    assert.ok(sy.ans > 0 && sn.ans > 0);
    const any = M.colAny(r, { round: true });
    assert.equal(any.ans, M.calc(any.a, any.op, any.b));
  });
});

test('trenino e salti restano tra 0 e 99', () => {
  seeds((r) => {
    const t = M.train(r, {});
    let v = t.start;
    t.arrows.forEach((a, i) => { v = M.calc(v, a.op, a.n); assert.equal(v, t.values[i]); assert.ok(v >= 1 && v <= 99); });
    const j = M.jump(r, { steps: ['+n'], cross: true });
    assert.notEqual(M.T(j.a), M.T(j.ans), j.text);
  });
});

test('problemi: risposta coerente con l\u2019operazione giusta', () => {
  seeds((r) => {
    const p = M.problem(r, { types: ['add', 'sub', 'conf', 'miss', 'group'] });
    assert.ok(p.opts.includes(p.right));
    assert.equal(new Set(p.opts).size, 3, p.opts.join(' | '));
    assert.ok(p.ans > 0 && p.ans <= 99, p.text);
    if (p.type === 'group') assert.equal(p.ans, p.k * p.g);
    else assert.equal(p.ans, M.calc(p.a, p.op, p.b));
    if (p.type === 'conf' || p.type === 'miss') assert.equal(p.op, '-');
    assert.ok(!/undefined|NaN/.test(p.text), p.text);
  });
});

test('problema completo: dati in ordine, una sola risposta giusta', () => {
  seeds((r) => {
    for (const max of [20, 99]) {
      const p = M.solveProblem(r, { types: ['add', 'sub', 'conf', 'miss'], max });
      assert.equal(p.ans, M.calc(p.a, p.op, p.b));
      assert.ok(p.ans > 0 && p.ans <= max, `${p.a} ${p.op} ${p.b}`);
      assert.notEqual(p.a, p.b);
      if (p.op === '-') assert.ok(p.a > p.b);
      const text = p.sentences.join(' ');
      assert.ok(text.indexOf(String(p.a)) < text.lastIndexOf(String(p.b)), text); // il primo numero del testo è a
      assert.equal((text.match(/\d+/g) || []).length, 2, text);
      assert.ok(p.sentences[p.sentences.length - 1].endsWith('?'));
      assert.equal(new Set(p.answers).size, 3, p.answers.join(' | '));
      assert.ok(p.answers.includes(p.right) && p.right.includes(String(p.ans)));
      assert.equal(p.labels.length, 3);
    }
  });
});

test('i progressi della prima versione restano sulle stesse lezioni', () => {
  assert.equal(C.v1Ids.length, 49);
  assert.equal(C.v1Ids[0], 'segno-0');
  assert.equal(C.v1Ids[13], 'salti-0'); // la lezione 14 di prima
  assert.equal(C.v1Ids[48], 'sfida-2');
  const ids = new Set(C.lessons.map((l) => l.id));
  for (const id of C.v1Ids) assert.ok(ids.has(id), id);
});

test('tabelle e grafici hanno una risposta sola', () => {
  seeds((r) => {
    const t = M.table(r);
    assert.ok(t);
    if (t.num) assert.equal(typeof t.ans, 'number'); else assert.ok(t.opts.includes(t.ans));
    const c = M.chart(r);
    assert.notEqual(c.bars[0].v, c.bars[1].v);
  });
});

test('statistiche: il ripasso sceglie le abilità più deboli', () => {
  let s = {};
  for (let i = 0; i < 5; i++) s = M.record(s, 'riporto', i % 2 === 0);
  for (let i = 0; i < 5; i++) s = M.record(s, 'segno', true);
  s = M.record(s, 'prestito', false);
  assert.deepEqual(M.weakest(s, ['segno', 'riporto', 'prestito', 'amici'], 2), ['prestito', 'riporto']);
  for (let i = 0; i < 20; i++) s = M.record(s, 'segno', true);
  assert.equal(s.segno.length, 12);
  assert.equal(M.starsFor(0), 3); assert.equal(M.starsFor(3), 2); assert.equal(M.starsFor(6), 1);
});

test('percorso: ogni voce è di un tipo noto e ha il suo ripasso', () => {
  const KINDS = ['sign', 'fact', 'friends', 'bridge', 'place', 'jump', 'train', 'arrow', 'col', 'prob', 'graph', 'solve'];
  assert.ok(C.lessons.length >= 45);
  for (const l of C.lessons) {
    assert.ok(l.items.length > 0);
    for (const [k, n, p] of l.items) {
      assert.ok(KINDS.includes(k), k);
      assert.ok(n >= 1);
      const sk = C.skillOf(k, p);
      assert.ok(C.SKILL_LABEL[sk], sk);
      assert.ok(C.REVIEW[sk], sk);
    }
  }
  for (const u of C.units) assert.ok(u.rule.length && u.rule.every((r) => r.say && r.demo && r.demo.w));
});
