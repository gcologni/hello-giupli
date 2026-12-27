/* Hello Babi Mate: il percorso. Parte da dove è Babi adesso (seconda elementare, numeri fino a 99,
   casette da/u, abaco, prestito) e rinforza i punti deboli visti nelle sue schede:
   guardare il segno, il riporto (anche quando le unità fanno 10), il prestito,
   i problemi di confronto ("quanti in più") e i gruppi uguali.
   Ogni capitolo ha una regola spiegata da Fiocco (slide con disegno e voce) e alcune lezioni.
   Le voci di una lezione: [tipo, quante, parametri]. I tipi sono disegnati in app.js. */
(function (root) {
  'use strict';
  const levels = [
    { lv: 1, title: 'Il prato dei numeri', icon: '🌼', sub: 'Segni, decine e unità, amici del 10' },
    { lv: 2, title: 'La scuderia delle addizioni', icon: '🐴', sub: 'Salti di 10 e riporto' },
    { lv: 3, title: 'Il bosco delle sottrazioni', icon: '🍄', sub: 'Togliere e prestito' },
    { lv: 4, title: 'Il castello dei problemi', icon: '🏰', sub: 'Problemi, confronti, grafici' },
  ];

  const units = [
    /* ---------- Livello 1 ---------- */
    {
      id: 'segno', lv: 1, icon: '➕', title: 'Guarda il segno!',
      rule: [
        { say: 'Prima di fare un conto, guarda sempre il segno. È come un cartello stradale: ti dice da che parte andare.', demo: { w: 'signs' } },
        { say: 'Il PIÙ vuol dire mettere insieme. Hai 3 carote, te ne regalano 2: ora ne hai di più! Il numero diventa più grande.', demo: { w: 'frames', a: 3, b: 2, op: '+' } },
        { say: 'Il MENO vuol dire togliere. Hai 5 carote, Fiocco ne mangia 2: ora ne hai di meno! Il numero diventa più piccolo.', demo: { w: 'frames', a: 5, b: 2, op: '-' } },
        { say: 'Trucco: con il più il risultato è più grande del primo numero. Con il meno è più piccolo. Se non è così, guarda di nuovo il segno!', demo: { w: 'big', text: '54 − 12 → più piccolo di 54' } },
      ],
      lessons: [
        [['sign', 4, { mode: 'symbol' }], ['sign', 4, { mode: 'story' }]],
        [['sign', 3, { mode: 'story' }], ['fact', 3, { op: 'mix', max: 10 }], ['sign', 2, { mode: 'symbol', big: true }]],
        [['fact', 5, { op: 'mix', max: 20, cross: false }], ['sign', 3, { mode: 'symbol', big: true }]],
      ],
    },
    {
      id: 'decine', lv: 1, icon: '🧮', title: 'Decine e unità',
      rule: [
        { say: 'Le unità sono le palline blu: si contano una per una.', demo: { w: 'abaco', t: 0, u: 7 } },
        { say: 'Quando arrivi a 10 unità, le leghi insieme: diventano 1 decina, una pallina rossa. È il cambio!', demo: { w: 'abaco', t: 0, u: 10, swap: true } },
        { say: 'Il numero 34 vuol dire 3 decine e 4 unità. Le decine stanno a sinistra, in rosso. Le unità a destra, in blu.', demo: { w: 'abaco', t: 3, u: 4 } },
        { say: 'Nella casetta è uguale: da a sinistra, u a destra. Una cifra sola per casetta!', demo: { w: 'house', n: 34 } },
      ],
      lessons: [
        [['place', 4, { mode: 'read' }], ['place', 3, { mode: 'build' }]],
        [['place', 3, { mode: 'split' }], ['place', 3, { mode: 'build' }], ['place', 2, { mode: 'read' }]],
        [['place', 3, { mode: 'swap' }], ['place', 3, { mode: 'split' }], ['place', 2, { mode: 'build' }]],
      ],
    },
    {
      id: 'amici', lv: 1, icon: '🤝', title: 'Gli amici del 10',
      rule: [
        { say: 'Due numeri sono amici del 10 quando insieme fanno proprio 10. Guarda la cornice: 7 palline, e 3 caselle vuote. 7 e 3 sono amici!', demo: { w: 'frame10', n: 7 } },
        { say: 'Gli amici del 10 sono: 1 e 9, 2 e 8, 3 e 7, 4 e 6, 5 e 5. Se li sai a memoria, non ti servono più le dita!', demo: { w: 'pairs' } },
        { say: 'Funziona anche con le decine: 7 decine e 3 decine fanno 10 decine, cioè 100!', demo: { w: 'big', text: '70 + 30 = 100' } },
      ],
      lessons: [
        [['friends', 7, { frame: true }]],
        [['friends', 4, { frame: false }], ['friends', 3, { frame: true }]],
        [['friends', 6, { frame: false }], ['friends', 2, { to: 100 }]],
      ],
    },
    {
      id: 'ponte', lv: 1, icon: '🌉', title: 'Contare senza dita',
      rule: [
        { say: 'Primo trucco: parti dal numero più grande. 3 + 8? Parti da 8 e fai solo 3 salti: 9, 10, 11.', demo: { w: 'line', from: 0, to: 14, start: 8, jumps: [[8, 9], [9, 10], [10, 11]] } },
        { say: 'Attenzione: il numero da cui parti non si conta! Si conta dal primo salto.', demo: { w: 'line', from: 0, to: 14, start: 8, jumps: [[8, 9], [9, 10], [10, 11]], labels: true } },
        { say: 'Secondo trucco, il ponte del 10. 8 + 5: prima arrivo a 10 con il suo amico 2, poi aggiungo il resto, 3. Fa 13!', demo: { w: 'frames', a: 8, b: 5, op: '+', bridge: true } },
        { say: 'Terzo trucco, i doppi: 6 + 6 fa 12. Allora 6 + 7 è un doppio più uno: 13!', demo: { w: 'big', text: '6 + 7 = 6 + 6 + 1 = 13' } },
      ],
      lessons: [
        [['fact', 4, { op: '+', max: 20, cross: false, bigFirst: false }], ['fact', 3, { op: '+', doubles: true }]],
        [['bridge', 5, { op: '+' }], ['fact', 3, { op: '+', doubles: 'near' }]],
        [['bridge', 3, { op: '-' }], ['fact', 3, { op: '-', cross: true }], ['fact', 2, { op: '+', cross: true }]],
        [['fact', 4, { op: 'mix', cross: true }], ['bridge', 2, { op: 'mix' }], ['fact', 2, { op: 'mix', max: 20 }]],
      ],
    },

    {
      id: 'dati', lv: 1, icon: '✏️', title: 'Il problema: dati, operazione, risposta',
      rule: [
        { say: 'Prima leggi il problema con calma, anche due volte. Poi cerchia in rosso i numeri: sono i dati.', demo: { w: 'method', stage: 1 } },
        { say: 'Poi sottolinea la domanda: è la frase con il punto di domanda. Ti dice che cosa devi trovare.', demo: { w: 'method', stage: 2 } },
        { say: 'DATI: scrivi che cosa vuol dire ogni numero. 3 è il numero dei gattini che prendono il sole, 2 quello dei gattini che giocano a carte. Il punto di domanda è quello che cerchiamo: i gattini in tutto.', demo: { w: 'method', stage: 3 } },
        { say: 'OPERAZIONE: in tutto vuol dire mettere insieme, quindi è un più. 3 + 2 = 5.', demo: { w: 'method', stage: 4 } },
        { say: 'RISPOSTA: scrivi una frase intera che risponde alla domanda, con il numero e la parola giusta: In tutto ci sono 5 gattini.', demo: { w: 'method', stage: 5 } },
      ],
      lessons: [
        [['solve', 2, { types: ['add'], max: 20 }]],
        [['solve', 2, { types: ['add', 'sub'], max: 20 }]],
        [['solve', 3, { types: ['add', 'sub'], max: 20 }]],
      ],
    },

    /* ---------- Livello 2 ---------- */
    {
      id: 'salti', lv: 2, icon: '🚂', title: 'Il trenino dei salti',
      rule: [
        { say: 'Più 10 vuol dire una decina in più: cambiano solo le decine, le unità restano uguali. 34 + 10 = 44.', demo: { w: 'abaco', t: 4, u: 4, from: { t: 3, u: 4 } } },
        { say: 'Meno 10 vuol dire una decina in meno: 57 − 10 = 47. Le unità non si toccano!', demo: { w: 'abaco', t: 4, u: 7, from: { t: 5, u: 7 } } },
        { say: 'Con i numeri piccoli usa il ponte del 10: 43 + 8 = 43 + 7 per arrivare a 50, poi + 1. Fa 51!', demo: { w: 'line', from: 40, to: 54, start: 43, jumps: [[43, 50, '+7'], [50, 51, '+1']] } },
      ],
      lessons: [
        [['jump', 6, { steps: ['+10', '-10'] }], ['jump', 2, { steps: ['+20', '-20'] }]],
        [['jump', 4, { steps: ['+n'], cross: true }], ['jump', 3, { steps: ['-n'] }]],
        [['train', 2, { steps: ['+10', '-10', '+n', '-n'] }], ['jump', 2, { steps: ['+n', '-n'], cross: true }]],
        [['train', 3, {}]],
      ],
    },
    {
      id: 'colonna', lv: 2, icon: '🏠', title: 'La casetta delle addizioni',
      rule: [
        { say: 'Nella casetta si comincia sempre dalle unità, a destra. Poi si passa alle decine.', demo: { w: 'col', a: 42, op: '+', b: 35, stage: 1 } },
        { say: 'Unità con unità, decine con decine: ognuno nella sua colonna. 2 + 5 = 7, poi 4 + 3 = 7. Fa 77!', demo: { w: 'col', a: 42, op: '+', b: 35, stage: 3 } },
        { say: 'Se c\u2019è un numero piccolo, come 42 + 5, il 5 va sotto le unità! Le decine restano vuote.', demo: { w: 'col', a: 42, op: '+', b: 5, stage: 3 } },
      ],
      lessons: [
        [['col', 4, { op: '+', carry: 'no', guided: true }], ['sign', 2, { mode: 'symbol', big: true }]],
        [['col', 3, { op: '+', carry: 'no', guided: true }], ['col', 3, { op: '+', carry: 'no' }]],
      ],
    },
    {
      id: 'riporto', lv: 2, icon: '🎒', title: 'Il riporto',
      rule: [
        { say: 'A volte le unità fanno più di 9. 4 + 8 = 12. Ma nella casetta delle unità ci sta una cifra sola!', demo: { w: 'abaco', t: 0, u: 12 } },
        { say: '12 unità sono 1 decina e 2 unità. Leghiamo 10 palline blu: diventano 1 pallina rossa!', demo: { w: 'abaco', t: 1, u: 2, swap: true } },
        { say: 'Allora scrivo 2 nelle unità, e la decina la porto sul tetto, sopra le decine. Questo è il riporto!', demo: { w: 'col', a: 24, op: '+', b: 18, stage: 2 } },
        { say: 'Poi sommo le decine, e non dimentico quella sul tetto: 1 + 2 + 1 = 4. Fa 42!', demo: { w: 'col', a: 24, op: '+', b: 18, stage: 3 } },
        { say: 'Attenzione al 10! 6 + 4 fa 10, cioè 1 decina e 0 unità. Scrivo 0 e porto 1.', demo: { w: 'col', a: 36, op: '+', b: 44, stage: 3 } },
      ],
      lessons: [
        [['col', 4, { op: '+', carry: 'yes', guided: true }]],
        [['col', 2, { op: '+', carry: 'ten', guided: true }], ['col', 3, { op: '+', carry: 'yes', guided: true }]],
        [['col', 3, { op: '+', carry: 'mix', guided: true }], ['col', 3, { op: '+', carry: 'mix' }]],
        [['col', 5, { op: '+', carry: 'mix' }], ['jump', 2, { steps: ['+n'], cross: true }]],
      ],
    },

    /* ---------- Livello 3 ---------- */
    {
      id: 'togliere', lv: 3, icon: '🥕', title: 'Togliere e quanto manca',
      rule: [
        { say: 'Togliere vuol dire tornare indietro sulla linea dei numeri. 15 − 4: parto da 15 e faccio 4 salti all\u2019indietro. Arrivo a 11.', demo: { w: 'line', from: 8, to: 16, start: 15, jumps: [[15, 14], [14, 13], [13, 12], [12, 11]] } },
        { say: 'Il ponte del 10 funziona anche all\u2019indietro: 13 − 5 = 13 − 3, arrivo a 10, poi − 2. Fa 8!', demo: { w: 'line', from: 6, to: 14, start: 13, jumps: [[13, 10, '−3'], [10, 8, '−2']] } },
        { say: 'La sottrazione è l\u2019addizione al contrario. Se 8 + 5 = 13, allora 13 − 5 = 8. Puoi sempre fare la prova!', demo: { w: 'big', text: '8 + 5 = 13   →   13 − 5 = 8' } },
      ],
      lessons: [
        [['fact', 4, { op: '-', max: 20, cross: false }], ['bridge', 3, { op: '-' }]],
        [['fact', 4, { op: '-', cross: true }], ['jump', 3, { steps: ['-10', '-n'] }]],
        [['train', 2, { steps: ['-10', '-n', '+10', '-20'] }], ['fact', 3, { op: 'mix', cross: true }]],
      ],
    },
    {
      id: 'sottr', lv: 3, icon: '🏡', title: 'La casetta delle sottrazioni',
      rule: [
        { say: 'Prima di cominciare, guarda il segno! Se è un meno, in ogni casetta tolgo: il numero di sotto si toglie da quello di sopra.', demo: { w: 'col', a: 58, op: '-', b: 23, stage: 0 } },
        { say: 'Si comincia dalle unità: 8 − 3 = 5. Poi le decine: 5 − 2 = 3. Fa 35. È più piccolo di 58: giusto!', demo: { w: 'col', a: 58, op: '-', b: 23, stage: 3 } },
        { say: 'Nella sottrazione il tetto resta vuoto: il riporto c\u2019è solo nell\u2019addizione!', demo: { w: 'col', a: 60, op: '-', b: 30, stage: 3 } },
      ],
      lessons: [
        [['col', 4, { op: '-', borrow: 'no', guided: true }], ['sign', 2, { mode: 'symbol', big: true }]],
        [['col', 3, { op: '-', borrow: 'no' }], ['col', 3, { op: 'any', carry: 'no', borrow: 'no', round: true }]],
      ],
    },
    {
      id: 'prestito', lv: 3, icon: '🤲', title: 'Il prestito',
      rule: [
        { say: '52 − 17. Nelle unità: 2 − 7. Ma da 2 carote non posso toglierne 7! Non si può.', demo: { w: 'col', a: 52, op: '-', b: 17, stage: 0 } },
        { say: 'Allora chiedo in prestito una decina alla vicina. Rompo una pallina rossa: diventa 10 palline blu!', demo: { w: 'abaco', t: 4, u: 12, borrow: true } },
        { say: 'Il 5 delle decine diventa 4, e il 2 delle unità diventa 12. Ora 12 − 7 = 5.', demo: { w: 'col', a: 52, op: '-', b: 17, stage: 2 } },
        { say: 'Poi le decine, con il 4: 4 − 1 = 3. Fa 35!', demo: { w: 'col', a: 52, op: '-', b: 17, stage: 3 } },
        { say: 'Non fare mai la cifra di sotto meno quella di sopra! Si toglie sempre quella di sotto da quella di sopra.', demo: { w: 'big', text: 'sopra − sotto' } },
      ],
      lessons: [
        [['col', 4, { op: '-', borrow: 'yes', guided: true }]],
        [['col', 2, { op: '-', borrow: 'yes', guided: true }], ['col', 3, { op: '-', borrow: 'mix', guided: true }]],
        [['col', 5, { op: '-', borrow: 'mix' }]],
        [['col', 6, { op: 'any', carry: 'mix', borrow: 'mix', round: true }]],
      ],
    },

    /* ---------- Livello 4 ---------- */
    {
      id: 'freccia', lv: 4, icon: '🏹', title: 'Trova la freccia',
      rule: [
        { say: 'Nel trenino a volte manca la freccia. Da 38 a 40: il numero è diventato più grande, quindi è un più.', demo: { w: 'line', from: 36, to: 42, start: 38, jumps: [[38, 40, '?']] } },
        { say: 'Quanto? Conto i salti da 38 a 40: 39, 40. Sono 2 salti. La freccia è più 2!', demo: { w: 'line', from: 36, to: 42, start: 38, jumps: [[38, 39], [39, 40]] } },
        { say: 'Se il numero diventa più piccolo, la freccia è un meno. Da 50 a 45: meno 5!', demo: { w: 'big', text: '50 → 45   è   − 5' } },
      ],
      lessons: [
        [['arrow', 2, { steps: ['+10', '-10', '+n', '-n'] }]],
        [['arrow', 2, {}], ['jump', 2, { steps: ['+n', '-n'], cross: true }]],
        [['arrow', 3, {}]],
      ],
    },
    {
      id: 'problemi', lv: 4, icon: '📖', title: 'Più o meno?',
      rule: [
        { say: 'Un problema è una storia con dei numeri. Prima di tutto, ascoltala bene fino alla fine, anche due volte.', demo: { w: 'big', text: '📖 👂 🤔' } },
        { say: 'Poi chiediti: alla fine ce ne sono di più o di meno? Se arrivano, regalano a me, si aggiungono: di più, è un più.', demo: { w: 'frames', a: 4, b: 3, op: '+' } },
        { say: 'Se mangiano, regalo agli altri, spendo, rimangono: di meno, è un meno.', demo: { w: 'frames', a: 7, b: 3, op: '-' } },
        { say: 'Occhio a regalare! Se gliene regala, chi riceve ne ha di più. Se ne regala ai suoi amici, ne ha di meno.', demo: { w: 'big', text: 'gliene regala → +    ne regala → −' } },
      ],
      lessons: [
        [['prob', 5, { types: ['add', 'sub'], max: 20 }]],
        [['prob', 5, { types: ['add', 'sub'] }]],
        [['prob', 3, { types: ['add', 'sub'] }], ['col', 2, { op: 'any', carry: 'mix', borrow: 'mix' }]],
      ],
    },
    {
      id: 'dati2', lv: 4, icon: '📝', title: 'Problemi completi fino a 99',
      rule: [
        { say: 'Il metodo è sempre lo stesso: cerchia i numeri, sottolinea la domanda, poi dati, operazione e risposta.', demo: { w: 'method', stage: 5 } },
        { say: 'Le parole della domanda ti aiutano. In tutto: è un più. Restano, rimangono, in più, mancano: è un meno.', demo: { w: 'big', text: 'in tutto → +    restano, in più, mancano → −' } },
        { say: 'Nella sottrazione il numero più grande va sempre per primo: 25 − 18, mai 18 − 25!', demo: { w: 'big', text: '25 − 18 ✓    18 − 25 ✗' } },
      ],
      lessons: [
        [['solve', 2, { types: ['add', 'sub'], max: 99 }]],
        [['solve', 2, { types: ['add', 'sub', 'miss'], max: 99 }]],
        [['solve', 3, { types: ['add', 'sub', 'conf', 'miss'], max: 99 }]],
      ],
    },
    {
      id: 'confronto', lv: 4, icon: '⚖️', title: 'Quanti in più? Quanto manca?',
      rule: [
        { say: 'Stella ha fatto 12 punti, Fiocco 10. Quanti punti in più ha Stella? Mettiamoli in fila, uno sotto l\u2019altro.', demo: { w: 'bars', a: 12, b: 10 } },
        { say: 'Quelli in più sono quelli che avanzano: 2. Per trovarli faccio il più grande meno il più piccolo: 12 − 10 = 2. In più, in meno, differenza: è sempre un meno!', demo: { w: 'bars', a: 12, b: 10, diff: true } },
        { say: 'Anche quanto manca è un meno: voglio 25 figurine, ne ho 18. Mi mancano 25 − 18 = 7.', demo: { w: 'bars', a: 25, b: 18, diff: true, small: true } },
      ],
      lessons: [
        [['prob', 4, { types: ['conf'], max: 20 }]],
        [['prob', 4, { types: ['conf', 'miss'] }]],
        [['prob', 5, { types: ['add', 'sub', 'conf', 'miss'] }]],
      ],
    },
    {
      id: 'gruppi', lv: 4, icon: '🥚', title: 'Gruppi uguali',
      rule: [
        { say: '2 confezioni con 6 uova ciascuna. Ciascuna vuol dire: ogni confezione ne ha 6.', demo: { w: 'groups', k: 6, g: 2 } },
        { say: 'Allora sommo 6 per ogni confezione: 6 + 6 = 12. Non 6 + 2! Il 2 dice quante volte ripeto il 6.', demo: { w: 'big', text: '6 + 6 = 12' } },
        { say: '3 sacchetti con 4 carote ciascuno: 4 + 4 + 4 = 12. Si chiama anche moltiplicazione: la imparerai presto!', demo: { w: 'groups', k: 4, g: 3 } },
      ],
      lessons: [
        [['prob', 4, { types: ['group'] }]],
        [['prob', 5, { types: ['group', 'add', 'sub', 'conf'] }]],
      ],
    },
    {
      id: 'grafici', lv: 4, icon: '📊', title: 'Tabelle e grafici',
      rule: [
        { say: 'Nella tabella ogni X è un\u2019assenza. Per sapere quante ne ha fatte una persona, conto le X della sua colonna.', demo: { w: 'big', text: '✕ ✕ ✕ = 3' } },
        { say: 'Attenta alle parole: chi ha fatto PIÙ assenze ha più X. Chi ha fatto MENO assenze ha meno X, il numero più piccolo!', demo: { w: 'big', text: 'più = tanti   meno = pochi' } },
        { say: 'Nel grafico a barre, il numero si legge in fondo, dove finisce la barra. Più la barra è lunga, più è grande il numero.', demo: { w: 'chart', bars: [{ name: 'maschi', v: 9 }, { name: 'femmine', v: 13 }] } },
      ],
      lessons: [
        [['graph', 4, { kind: 'table' }]],
        [['graph', 4, { kind: 'chart' }]],
        [['graph', 2, { kind: 'table' }], ['graph', 2, { kind: 'chart' }], ['prob', 2, { types: ['conf'] }]],
      ],
    },
    {
      id: 'sfida', lv: 4, icon: '🏆', title: 'La grande sfida',
      rule: [
        { say: 'Ora sai tutto: il segno, il riporto, il prestito e i problemi. Facciamo una gara contro te stessa! Niente fretta: conta solo fare giusto.', demo: { w: 'big', text: '🏆' } },
      ],
      lessons: [
        [['col', 4, { op: 'any', carry: 'mix', borrow: 'mix', round: true }], ['train', 1, {}], ['prob', 2, { types: ['add', 'sub', 'conf', 'group'] }]],
        [['arrow', 1, {}], ['col', 4, { op: 'any', carry: 'mix', borrow: 'mix' }], ['prob', 2, { types: ['conf', 'miss', 'group'] }], ['graph', 1, { kind: 'chart' }]],
        [['col', 6, { op: 'any', carry: 'mix', borrow: 'mix', round: true }], ['prob', 3, { types: ['add', 'sub', 'conf', 'miss', 'group'] }]],
      ],
    },
  ];

  // Abilità a cui va ogni voce: servono al ripasso e alla pagina dei grandi.
  function skillOf(kind, p = {}) {
    if (kind === 'fact') return p.op === '-' ? 'fatti-' : p.op === '+' ? 'fatti+' : 'fatti';
    if (kind === 'col') {
      if (p.op === 'any') return 'col-misto';
      if (p.op === '+') return p.carry === 'no' ? 'col+' : 'riporto';
      return p.borrow === 'no' ? 'col-' : 'prestito';
    }
    if (kind === 'prob') {
      const t = p.types || [];
      if (t.length === 1 && t[0] === 'group') return 'gruppi';
      if (t.includes('conf') || t.includes('miss')) return 'confronto';
      return 'problemi';
    }
    if (kind === 'graph') return 'grafici';
    if (kind === 'solve') return 'metodo';
    if (kind === 'friends') return 'amici';
    if (kind === 'bridge') return 'ponte';
    if (kind === 'place') return 'decine';
    if (kind === 'jump') return 'salti';
    if (kind === 'train') return 'trenino';
    if (kind === 'arrow') return 'freccia';
    return 'segno';
  }
  const SKILL_LABEL = {
    segno: 'Guardare il segno', decine: 'Decine e unità', amici: 'Amici del 10', ponte: 'Ponte del 10',
    'fatti+': 'Addizioni entro il 20', 'fatti-': 'Sottrazioni entro il 20', fatti: 'Calcoli entro il 20',
    salti: 'Salti sulla linea', trenino: 'Trenino', 'col+': 'Addizioni in colonna', riporto: 'Riporto',
    'col-': 'Sottrazioni in colonna', prestito: 'Prestito', 'col-misto': 'Colonna mista',
    freccia: 'Trova la freccia', problemi: 'Problemi', confronto: 'Confronti e quanto manca',
    gruppi: 'Gruppi uguali', grafici: 'Tabelle e grafici', metodo: 'Problemi: dati, operazione, risposta',
  };
  // Una voce di ripasso per ogni abilità (la più rappresentativa).
  const REVIEW = {
    segno: ['sign', { mode: 'symbol', big: true }], decine: ['place', { mode: 'split' }], amici: ['friends', { frame: false }],
    ponte: ['bridge', { op: 'mix' }], 'fatti+': ['fact', { op: '+', cross: true }], 'fatti-': ['fact', { op: '-', cross: true }],
    fatti: ['fact', { op: 'mix', cross: true }], salti: ['jump', { steps: ['+10', '-10', '+n', '-n'] }], trenino: ['train', {}],
    'col+': ['col', { op: '+', carry: 'no' }], riporto: ['col', { op: '+', carry: 'mix' }], 'col-': ['col', { op: '-', borrow: 'no' }],
    prestito: ['col', { op: '-', borrow: 'mix' }], 'col-misto': ['col', { op: 'any', carry: 'mix', borrow: 'mix', round: true }],
    freccia: ['arrow', {}], problemi: ['prob', { types: ['add', 'sub'] }], confronto: ['prob', { types: ['conf', 'miss'] }],
    gruppi: ['prob', { types: ['group'] }], grafici: ['graph', { kind: 'chart' }],
    metodo: ['solve', { types: ['add', 'sub'], max: 99 }],
  };

  // Elenco piatto delle lezioni, numerate: è il percorso della mappa.
  const lessons = [];
  // id stabile (capitolo-indice): i progressi restano giusti anche se si aggiungono capitoli in mezzo.
  units.forEach((u) => u.lessons.forEach((items, i) => lessons.push({ n: lessons.length + 1, id: `${u.id}-${i}`, u: u.id, i, items })));
  // Ordine delle lezioni nella prima versione (salvataggi v1, che usavano il numero della lezione).
  const V1_UNITS = ['segno', 'decine', 'amici', 'ponte', 'salti', 'colonna', 'riporto', 'togliere', 'sottr', 'prestito', 'freccia', 'problemi', 'confronto', 'gruppi', 'grafici', 'sfida'];
  const v1Ids = [];
  V1_UNITS.forEach((id) => units.find((u) => u.id === id).lessons.forEach((_, i) => v1Ids.push(`${id}-${i}`)));

  root.MATE_COURSE = { levels, units, lessons, v1Ids, skillOf, SKILL_LABEL, REVIEW };
  if (typeof module === 'object' && module.exports) module.exports = root.MATE_COURSE;
})(typeof self !== 'undefined' ? self : this);
