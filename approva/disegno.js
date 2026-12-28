// Quale disegno mostra l'app per una serata senza locandina. Copia le regole di
// lib/features/events: genre.dart, event_calendar.dart ed event_image.dart. Se
// cambiano lì, vanno cambiate qui. I disegni li crea
// tool/genera_copertine_pagina_test.dart.
const TEMI = {
  latino: /reggaeton|perreo|\blatin|dembow|brazil|brasil|salsa|bachata/,
  house: /\bhouse\b|techno|elettronica/,
  rap: /\brap\b|\btrap\b|hip.?hop|\burban\b/,
  live: /\blive\b|concerto|\bband\b|\brock\b|\bpunk\b/,
  revival: /\banni [6-9]0\b|\banni 2000\b|revival|remember/,
  karaoke: /karaoke/,
  montagna: /apr[eè]s.?ski|\bneve\b|\bcimone\b/,
};
const NEL_NOME = {...TEMI, revival: /\b[6-9]0\b|\banni 2000\b|revival|remember/, piazza: /\bpiazza\b/};
const RICORRENZE = {capodanno: /capodanno|new year/, natale: /natale|vigilia|xmas|christmas/, aperitivo: /aperitivo/};
const SU_MISURA = {
  '2026-12-24-keepers-eve': 'keepers', '2026-12-24-safadinha': 'safadinha', '2026-12-25-787': '787',
  '2026-12-25-christmas-classic': 'classic', '2026-12-25-kokochristmas': 'koko', '2026-12-30-capodanno-more-party': 'capodanno',
};

function primo(testo, parole) {
  let nome, dove = testo.length;
  for (const [g, r] of Object.entries(parole)) { const i = testo.search(r); if (i >= 0 && i < dove) { nome = g; dove = i; } }
  return nome;
}

export function genere(f) {
  if (f.genere) return f.genere;
  const n = (f.nome || '').toLowerCase(), d = (f.dettagli || '').toLowerCase();
  return primo(n, NEL_NOME) || primo(d, TEMI) || primo(n + '\n' + d, RICORRENZE) || ((f.data || '').endsWith('-12-31') ? 'capodanno' : 'disco');
}

const ora = f => !f.inizio ? '9' : f.inizio < '06:00' ? '3' + f.inizio : f.inizio;
const cfr = (a, b) => a < b ? -1 : a > b ? 1 : 0;
const ordine = (a, b) => cfr(a.data, b.data) || cfr(ora(a), ora(b)) || cfr(a.nome, b.nome);

/** Colore di ogni serata, da 0 a 7: a rotazione, diverso da quelli degli stessi giorni. */
export function colori(feste) {
  const c = new Map(), l = [...feste].sort(ordine), fine = f => f.fine || f.data;
  l.forEach((f, i) => {
    const presi = new Set(l.filter(x => c.has(x.id) && x.data <= fine(f) && fine(x) >= f.data).map(x => c.get(x.id)));
    let n = i % 8;
    for (let k = 0; k < 8; k++) if (!presi.has((i + k) % 8)) { n = (i + k) % 8; break; }
    c.set(f.id, n);
  });
  return c;
}

let online = [], fatti = new Map();
/** Le serate che sono nell'app: da loro dipendono i colori. */
export function aggiornaColori(feste) { online = feste; fatti = colori(feste); }

/** Indirizzo del disegno. Per una serata non ancora nell'app è come sarà dopo l'approvazione. */
export function disegno(f) {
  if (!f.genere && SU_MISURA[f.id]) return 'copertine/' + SU_MISURA[f.id] + '.png';
  const n = fatti.get(f.id) ?? colori([...online, {...f, data: f.data || '2000-01-01', nome: f.nome || ''}]).get(f.id);
  return 'copertine/' + genere(f) + '-' + n + '.png';
}
