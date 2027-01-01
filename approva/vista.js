// Pezzi di pagina comuni a elenchi e modulo.
import {figura} from './locandina.js';
import {TIPI} from './serata.js';

export const $ = i => document.getElementById(i);
export const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
export const btn = (t, c, fn) => { const b = el('button', c, t); b.type = 'button'; b.onclick = fn; return b; };

const G = ['Dom', 'Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab'], M = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
export const dt = s => { const [a, m, g] = String(s).split('-').map(Number); return new Date(a, m - 1, g); };
export const eti = s => { const d = dt(s); return G[d.getDay()] + ' ' + d.getDate() + ' ' + M[d.getMonth()]; };
/** Una serata resta visibile fino alle 6 del mattino dopo. */
export const viva = f => { const d = dt(f.fine || f.data); d.setDate(d.getDate() + 1); d.setHours(6); return d > new Date(); };
const ora = f => { const h = f.inizio || ''; return h && h < '06:00' ? '3' + h : h || '29'; };
export const ordina = (a, b) => (a.data + ora(a)).localeCompare(b.data + ora(b));
export const quando = f => !f.inizio ? eti(f.data) : (f.inizio < '06:00' ? 'Notte di ' : '') + eti(f.data) + ', ' + f.inizio;

export function card(f, {aperta, tocca, cambia}) {
  const a = el('article', 'f'), b = btn('', '', tocca), r = el('div', 'r');
  b.setAttribute('aria-expanded', aperta);
  r.append(el('b', '', f.nome), el('span', '', quando(f)), el('span', '', [TIPI[f.tipo], f.locale, f.comune, f.prezzo].filter(Boolean).join(' · ')));
  b.append(figura(el('img'), f), r); a.append(b);
  if (f.daAutorizzare) a.append(el('p', 'att', 'Presa da Modena Parvenza: approvala solo con il loro accordo o la conferma del locale.'));
  if (f.immagineOriginale) a.append(el('p', 'att', 'Immagine presa dalla locandina originale: usala solo se chi l\'ha fatta è d\'accordo.'));
  if (!aperta) return a;
  const d = el('div', 'd');
  const i = figura(el('img'), f); i.alt = 'Locandina di ' + f.nome; d.append(i);
  if (cambia) d.append(btn('Cambia locandina', 'b', cambia));
  d.append(el('h2', '', f.nome));
  for (const x of [f.indirizzo, f.dettagli]) if (x) d.append(el('p', '', x));
  if (/^https:\/\//.test(f.link || '')) { const p = el('p'), l = el('a', '', 'Vedi la pagina con la notizia'); l.href = f.link; l.target = '_blank'; l.rel = 'noopener'; p.append(l); d.append(p); }
  if (f.daConfermare) d.append(el('p', '', 'Informazioni provvisorie: chiedi conferma prima di andare.'));
  const interne = [f.nota, f.telefono && 'Telefono: ' + f.telefono, f.fonte && 'Trovata su: ' + f.fonte].filter(Boolean);
  if (interne.length) d.append(el('small', '', 'Solo per noi, non si vede nell\'app:'), ...interne.map(x => el('small', '', x)));
  a.append(d);
  return a;
}
