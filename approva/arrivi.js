// Feste arrivate dalla mail di ChatGPT: quelle nuove vanno in coda, le
// locandine delle serate già presenti diventano proposte da accettare.
import {leggiArrivi, salva, togliArrivi} from './archivio.js';
import {prepara} from './locandina.js';

const CAMPI = ['nome', 'data', 'inizio', 'fine', 'locale', 'comune', 'indirizzo', 'prezzo', 'dettagli', 'link', 'telefono', 'fonte', 'nota'];
const norma = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/\b(club|discoteca|disco|bar|cafe)\b/g, '').replace(/[^a-z0-9]/g, '');

/** La stessa serata, anche se nome e locale sono scritti in un altro modo. */
export function gemella(f, feste) {
  const l = norma(f.locale), c = norma(f.comune);
  return feste.find(x => {
    if (x.data !== f.data || norma(x.comune) !== c) return false;
    const m = norma(x.locale);
    return m === l || (m.length > 2 && l.length > 2 && (m.includes(l) || l.includes(m)));
  });
}

// ChatGPT scrive il tipo nella nota, che arriva fin qui senza cambiare lo script.
const TIPO = /\btipo: (pub|disco|festival)\b\.?\s*/i;

/** Legge un arrivo; null se non è usabile. */
export function leggi(id, a) {
  try {
    const j = JSON.parse(a.festa), f = {id};
    for (const c of CAMPI) if (typeof j[c] === 'string' && j[c]) f[c] = j[c];
    const tipo = TIPO.exec(f.nota || '');
    if (tipo) {
      f.tipo = tipo[1].toLowerCase(); f.nota = f.nota.replace(TIPO, '').trim();
      if (!f.nota) delete f.nota;
    }
    if (j.daAutorizzare === true) f.daAutorizzare = true;
    if (j.immagineOriginale === true) f.immagineOriginale = true;
    return /^[a-z0-9-]{1,80}$/.test(id) && f.nome && /^20\d\d-\d\d-\d\d$/.test(f.data) && f.locale && f.comune ? f : null;
  } catch (e) { return null; }
}

const alFormato = async b64 => {
  if (!b64) return null;
  try { return await prepara(await (await fetch('data:image/jpeg;base64,' + b64)).blob()); } catch (e) { return null; }
};

/** Sistema gli arrivi e restituisce le locandine da proporre: [{festa, immagine, via}]. */
export async function accogli(feste) {
  const presenti = [...feste], proposte = new Map();
  for (const {chiave, id, ...a} of await leggiArrivi()) {
    const via = () => togliArrivi(chiave, id), f = leggi(id, a);
    if (!f) { await via(); continue; }
    const g = gemella(f, presenti) || presenti.find(x => x.id === id);
    // In coda vale sempre l'ultima immagine; nell'app solo se ne manca una.
    const foto = !g || g.stato === 'da_approvare' || (!g.locandina && !g.locandinaRifiutata && g.stato !== 'scartata') ? await alFormato(a.immagine) : null;
    if (g?.stato === 'pubblicata' && foto) { proposte.set(g.id, {festa: g, immagine: foto, originale: f.immagineOriginale, via}); continue; }
    const tipo = g?.stato === 'da_approvare' && !g.tipo && f.tipo;
    if (!g || foto || tipo) {
      const s = {...(g || {...f, stato: 'da_approvare'}), ...(tipo && {tipo}), ...(foto && {locandina: Date.now(), immagineOriginale: f.immagineOriginale || null})};
      await salva(s, foto || undefined);
      if (g) presenti[presenti.indexOf(g)] = s; else presenti.push(s);
    }
    await via();
  }
  return [...proposte.values()];
}
