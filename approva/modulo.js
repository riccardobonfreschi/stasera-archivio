// Modulo a passi per aggiungere o correggere una serata.
import {figura, prepara, richiesta} from './locandina.js';
import {TIPI} from './serata.js';
import {$, btn, card, dt, el, eti, quando} from './vista.js';

const FINE = 7, FOTO = 6, CAMPI = ['nome', 'data', 'inizio', 'fine', 'locale', 'comune', 'indirizzo', 'prezzo', 'telefono', 'link', 'dettagli', 'genere', 'tipo', 'nota'];
const nuova = () => ({ed: '', passo: 0, visto: false, altra: false, piu: false, tp: '', daConfermare: false, locandina: 0, nuova: '', mia: false, gemini: '', ...Object.fromEntries(CAMPI.map(c => [c, ''])), comune: 'Modena'});
let d = nuova(), salvo = false, casa;

const originale = () => casa.feste().find(f => f.id === d.ed);
const piano = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const norma = s => piano(s).replace(/\b(club|discoteca|disco|bar|cafe|modena)\b/g, '').replace(/[^a-z0-9]/g, '') || piano(s).replace(/[^a-z0-9]/g, '');
const errore = t => { $('err').hidden = !t; $('err').textContent = t || ''; };
const bozza = () => { try { localStorage.setItem('stasera-bozza', JSON.stringify(d)); } catch (e) { /* memoria del browser spenta */ } };

function riempi() {
  for (const c of CAMPI) $(c).value = d[c];
  $('piu').checked = d.piu; $('altra').checked = d.altra; $('daConfermare').checked = d.daConfermare; $('mia').checked = d.mia;
  for (const t of 'gpn') $('tp-' + t).checked = d.tp === t;
}

export function modifica(f) {
  d = {...nuova(), ed: f.id, passo: FINE, visto: true, altra: f.stato === 'pubblicata', piu: !!f.fine, daConfermare: !!f.daConfermare, locandina: f.locandina || 0, tp: f.prezzo === 'Gratis' ? 'g' : f.prezzo ? 'p' : 'n'};
  for (const c of CAMPI) d[c] = f[c] || '';
  errore(); riempi(); bozza();
}

/** Apre una serata direttamente sul passo della locandina. */
export function cambiaFoto(f) { modifica(f); d.passo = FOTO; bozza(); }

/** "@profilo" o un indirizzo diventano un link sicuro; null se non è valido. */
function link(s) {
  s = s.trim(); if (!s) return '';
  if (/^@[\w.]+$/.test(s)) return 'https://www.instagram.com/' + s.slice(1) + '/';
  s = s.replace(/^http:\/\//i, 'https://'); if (!/^https:\/\//i.test(s)) s = 'https://' + s;
  try { const u = new URL(s); return u.hostname.includes('.') ? u.href : null; } catch (e) { return null; }
}

function festa() {
  const f = {};
  for (const c of CAMPI) f[c] = d[c].trim();
  f.fine = d.piu ? d.fine : ''; f.link = link(d.link) || '';
  f.prezzo = d.tp === 'g' ? 'Gratis' : d.tp === 'p' ? f.prezzo : '';
  f.daConfermare = d.daConfermare;
  f.locandina = d.nuova ? Date.now() : d.locandina;
  return f;
}

function controlla(p) {
  const oggi = new Date(); oggi.setHours(oggi.getHours() - 6); oggi.setHours(0, 0, 0, 0);
  if (p === 0 && !d.nome.trim()) return 'Scrivi il nome della serata.';
  if (p === 1) {
    if (!d.data) return 'Scegli il giorno.';
    if (d.piu && !d.fine) return 'Scegli l\'ultimo giorno.';
    if (d.piu && d.fine < d.data) return 'L\'ultimo giorno viene prima del primo.';
    if (d.piu && (dt(d.fine) - dt(d.data)) / 864e5 > 31) return 'Una serata può durare al massimo un mese.';
    if (dt(d.piu ? d.fine : d.data) < oggi) return 'Questa data è già passata.';
  }
  if (p === 2 && !d.locale.trim()) return 'Scrivi il locale o il posto.';
  if (p === 2 && !d.comune.trim()) return 'Scrivi la città o il paese.';
  if (p === 3 && !d.tp) return 'Scegli una delle tre risposte.';
  if (p === 3 && d.tp === 'p' && !d.prezzo.trim()) return 'Scrivi il prezzo, oppure scegli "Non lo so ancora".';
  if (p === 4 && link(d.link) === null) return 'Il link non è valido. Copialo di nuovo.';
  if (p === 4 && d.telefono && d.telefono.replace(/\D/g, '').length < 6) return 'Il numero di telefono sembra incompleto.';
  return '';
}

function doppi() {
  const n = norma(d.locale);
  return casa.feste().filter(f => {
    if (f.id === d.ed || f.data !== d.data) return false;
    const m = norma(f.locale);
    return m === n || (m.length > 2 && n.length > 2 && (m.includes(n) || n.includes(m)));
  });
}

/** Mostra il passo attuale e restituisce il titolo della pagina. */
export function mostraModulo() {
  document.querySelectorAll('[data-p]').forEach(e => e.hidden = +e.dataset.p !== d.passo);
  $('conta').textContent = d.passo < FINE ? 'Passo ' + (d.passo + 1) + ' di ' + (FINE + 1) : 'Ultimo passo';
  $('barra').firstElementChild.style.width = (d.passo + 1) / (FINE + 1) * 100 + '%';
  $('fbox').hidden = !d.piu; $('pbox').hidden = d.tp !== 'p';
  $('qh').textContent = d.inizio && d.inizio < '06:00' ? (d.data ? 'Comparirà come "Notte di ' + eti(d.data) + '": ' : '') + 'dopo mezzanotte si indica il giorno in cui si esce di casa.' : 'Se inizia dopo mezzanotte, scegli il giorno in cui si esce di casa.';
  $('ind').hidden = d.passo === 0 || d.passo === FINE || d.visto;
  $('av').textContent = d.passo < FINE ? (d.visto ? 'Fatto' : 'Avanti') : !d.ed ? 'Pubblica' : originale()?.stato === 'pubblicata' ? 'Salva' : 'Salva e approva';
  $('rt').textContent = d.ed ? 'Controlla e salva' : 'Controlla e pubblica';
  $('annulla').textContent = d.ed ? 'Lascia stare le modifiche' : 'Ricomincia da capo';
  $('av').disabled = false;
  $('locali').replaceChildren(...[...new Set(casa.feste().map(f => f.locale))].sort().map(x => { const o = el('option'); o.value = x; return o; }));
  if (d.passo === FOTO) mostraFoto();
  aggiornaRiepilogo();
  return d.ed ? 'Modifica serata' : 'Nuova serata';
}

const genere = () => d.genere ? $('genere').selectedOptions[0]?.textContent : '';

function mostraFoto() {
  const c = !!(d.nuova || d.locandina);
  figura($('foto'), {...festa(), id: d.ed, locandina: d.locandina, nuova: d.nuova}); $('foto').alt = 'Locandina attuale';
  $('fh').textContent = 'Così si vede nell\'app. Nell\'elenco compare solo il quadrato al centro.';
  $('dis').hidden = c;
  $('carica').textContent = c ? 'Cambia immagine' : 'Scegli immagine';
  $('carica').disabled = !d.mia; $('via').hidden = !c;
  $('gemini').value = d.gemini || richiesta(d, genere());
}

async function scegli() {
  const file = $('file').files[0], chi = d; $('file').value = '';
  if (!file) return;
  $('carica').disabled = true; $('carica').textContent = 'Preparo…'; errore();
  try { const s = await prepara(file); if (chi === d) { d.nuova = s; bozza(); } } catch (e) { if (chi === d) errore('Non riesco a usare questa immagine. Prova con un file JPG o PNG.'); }
  if (chi === d && d.passo === FOTO) mostraFoto();
}

export function aggiornaRiepilogo() {
  if (d.passo !== FINE) return;
  const f = festa(), x = doppi();
  $('ante').replaceChildren(card({...f, id: d.ed, locandina: d.locandina, nuova: d.nuova, daAutorizzare: originale()?.daAutorizzare}, {aperta: true}));
  $('doppio').hidden = !x.length;
  if (x.length) {
    $('dt').textContent = 'Quel giorno in quel locale c\'è già "' + x[0].nome + '" (' + {pubblicata: 'in programma', da_approvare: 'da approvare', scartata: 'scartata'}[x[0].stato] + ').';
    $('dapri').onclick = () => { modifica(x[0]); mostraModulo(); };
  }
  $('av').disabled = salvo || (x.length > 0 && !d.altra);
  const righe = [
    ['Nome', f.nome, 0], ['Tipo', TIPI[f.tipo] || 'Scelto dall\'app', 0],
    ['Quando', d.data && quando(f) + (f.fine ? ' fino a ' + eti(f.fine) : '') + (d.inizio ? '' : '\nManca l\'ora'), 1],
    ['Dove', f.locale && [f.locale, f.comune].filter(Boolean).join(', ') + '\n' + (f.indirizzo || 'Manca l\'indirizzo'), 2],
    ['Prezzo', f.prezzo, 3], ['Contatti', [f.link, f.telefono].filter(Boolean).join('\n'), 4],
    ['Dettagli', [f.dettagli, f.daConfermare && 'Da confermare'].filter(Boolean).join('\n'), 5],
    ['Locandina', d.nuova || d.locandina ? 'Immagine caricata' : 'Disegno: ' + (genere() || 'scelto dall\'app'), FOTO],
  ];
  $('righe').replaceChildren(...righe.map(([a, b, p]) => {
    const r = btn('', '', () => { d.visto = true; d.passo = p; errore(); mostraModulo(); scrollTo(0, 0); });
    r.append(el('b', '', a), el('span', '', b || 'Manca'), el('em', '', b ? 'Cambia' : 'Aggiungi'));
    return r;
  }));
}

function scrivi(e) {
  const i = e.target.id; if (i === 'file') return;
  if (CAMPI.includes(i)) d[i] = e.target.value;
  if (i === 'data' || i === 'locale') d.altra = $('altra').checked = false;
  if (i === 'gemini') d.gemini = e.target.value;
  if (i === 'mia') { d.mia = e.target.checked; mostraFoto(); }
  if (i === 'genere') mostraFoto();
  if (i === 'piu' || i === 'daConfermare' || i === 'altra') d[i] = e.target.checked;
  if (/^tp-/.test(i)) d.tp = i.slice(3);
  if (i === 'locale') {
    const y = casa.feste().filter(f => piano(f.locale) === piano(d.locale.trim())).sort((a, b) => (b.indirizzo || '').length - (a.indirizzo || '').length)[0];
    if (y) { d.comune = $('comune').value = y.comune || d.comune; if (y.indirizzo) d.indirizzo = $('indirizzo').value = y.indirizzo; }
  }
  if (['piu', 'inizio', 'data', 'altra'].includes(i) || /^tp-/.test(i)) mostraModulo();
  errore(); bozza();
}

function idNuovo(f) {
  const base = f.data + '-' + (piano(f.nome).replace(/[^a-z0-9]+/g, '-').slice(0, 40).replace(/^-|-$/g, '') || 'serata');
  let id = base;
  for (let i = 2; casa.feste().some(x => x.id === id); i++) id = base + '-' + i;
  return id;
}

async function invia(e) {
  e.preventDefault(); if (salvo) return;
  if (d.passo < FINE) {
    const x = controlla(d.passo); if (x) return errore(x);
    d.passo = d.visto ? FINE : d.passo + 1; if (d.passo === FINE) d.visto = true;
    errore(); bozza(); mostraModulo(); scrollTo(0, 0); return;
  }
  for (let p = 0; p < FINE; p++) { const x = controlla(p); if (x) { d.passo = p; mostraModulo(); return errore(x); } }
  if (doppi().length && !d.altra) return;
  salvo = true; $('av').disabled = true; $('av').textContent = 'Salvo…'; errore();
  try {
    const f = festa(), v = originale();
    const s = {...(v || {fonte: 'Aggiunta a mano dalla pagina'}), ...f, ...(d.nuova && {immagineOriginale: null}), stato: 'pubblicata', id: d.ed || idNuovo(f)};
    await casa.salva(s, d.nuova || (d.locandina || !v?.locandina ? undefined : null));
    d = nuova(); riempi(); bozza(); salvo = false; casa.salvata(s);
  } catch (x) { salvo = false; mostraModulo(); errore('Non sono riuscito a salvare. I dati sono ancora qui: riprova tra poco.'); }
}

export function avviaModulo(c) {
  casa = c;
  try { const b = JSON.parse(localStorage.getItem('stasera-bozza')); if (b && typeof b === 'object') d = {...nuova(), ...b}; } catch (e) { /* nessuna bozza */ }
  riempi();
  $('mod').addEventListener('input', scrivi); $('mod').onsubmit = invia;
  $('carica').onclick = () => $('file').click(); $('file').onchange = scegli;
  $('via').onclick = () => { d.nuova = ''; d.locandina = 0; bozza(); mostraFoto(); };
  $('copia').onclick = async () => {
    try { await navigator.clipboard.writeText($('gemini').value); casa.avviso('Richiesta copiata. Incollala in Gemini.'); }
    catch (e) { $('gemini').select(); casa.avviso('Tieni premuto sul testo selezionato e scegli Copia.'); }
  };
  $('ind').onclick = () => { d.passo--; errore(); bozza(); mostraModulo(); scrollTo(0, 0); };
  $('annulla').onclick = () => {
    const b = d; d = nuova(); riempi(); errore(); bozza(); casa.lascia(b.ed);
    if (!b.ed && b.nome) casa.avviso('Ho svuotato la serata.', () => { d = b; riempi(); bozza(); casa.lascia(''); });
  };
}
