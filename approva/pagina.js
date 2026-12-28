import {accesso, collegato, entra, esci, pulisci, salva, segui} from './archivio.js';
import {accogli} from './arrivi.js';
import {aggiornaColori} from './disegno.js';
import {avviaModulo, cambiaFoto, modifica, mostraModulo, aggiornaRiepilogo} from './modulo.js';
import {$, btn, card, dt, el, eti, ordina, viva} from './vista.js';

let feste = [], giorno = '', aperta = '', vista = 'feste', pronta = false, smetti = null, timer = 0, proposte = [];

/* accesso */
function porta(testo, {accedi = false, cambia = false} = {}) {
  $('porta').hidden = false; $('pt').textContent = testo;
  $('entra').hidden = !accedi; $('esci').hidden = !cambia;
  $('tab').hidden = true; document.body.classList.remove('ed');
  for (const v of ['feste', 'coda', 'nuova']) $('v-' + v).hidden = true;
  $('giorni').hidden = true; $('tit').textContent = 'Stasera';
}
accesso(email => {
  smetti?.(); smetti = null; pronta = false; feste = []; proposte = [];
  if (!email) return porta('Da qui si approvano le serate dell\'app. Entra con l\'account Google autorizzato.', {accedi: true});
  porta('Carico le serate…');
  smetti = segui(elenco => {
    feste = elenco; aggiornaColori(feste.filter(f => f.stato === 'pubblicata' && !scaduta(f)));
    if (!pronta) {
      pronta = true; $('porta').hidden = true; $('tab').hidden = false; document.body.classList.add('ed');
      vai(coda().length ? 'coda' : 'feste');
      togliVecchie();
      accogli(feste).then(p => { proposte = p; if (p.length && vista === 'feste') vai('coda'); disegna(); }).catch(() => {});
    }
    disegna();
  }, () => porta('L\'account ' + email + ' non può approvare le serate. Chiedi a Riccardo di autorizzarlo.', {cambia: true}));
});
$('entra').onclick = async () => {
  try { await entra(); } catch (e) {
    if (!/popup-closed|cancelled-popup/.test(e?.code)) $('pt').textContent = 'Accesso non riuscito. Riprova, o apri la pagina in Chrome o Safari.';
  }
};
$('esci').onclick = $('fuori').onclick = () => esci();
let attesa = 0;
collegato(si => { clearTimeout(attesa); if (si) $('rete').hidden = true; else attesa = setTimeout(() => $('rete').hidden = !pronta, 4000); });

/* L'elenco che le app scaricano resta leggero: via le serate finite da un mese. */
const scaduta = f => { const l = new Date(); l.setDate(l.getDate() - 30); return dt(f.fine || f.data) < l; };
function togliVecchie() {
  const vecchie = feste.filter(f => (f.stato === 'pubblicata' || f.locandina) && scaduta(f)).map(f => f.id);
  if (vecchie.length) pulisci(vecchie).catch(() => {});
}

/* elenchi */
const conStato = s => feste.filter(f => viva(f) && f.stato === s).sort(ordina);
const coda = () => conStato('da_approvare');

function avviso(testo, undo) {
  const a = $('avviso'), b = a.lastElementChild;
  clearTimeout(timer); a.firstElementChild.textContent = testo; b.hidden = !undo;
  b.onclick = () => { a.hidden = true; undo(); };
  a.hidden = false; timer = setTimeout(() => a.hidden = true, 7000);
}

const ESITO = {pubblicata: ' è nell\'app.', scartata: ' è stata tolta.', da_approvare: ' è di nuovo da approvare.'};
async function stato(f, s, bottoni) {
  const prima = f.stato;
  bottoni?.querySelectorAll('button').forEach(b => b.disabled = true);
  try {
    await salva({...f, stato: s});
    avviso(f.nome + ESITO[s], () => stato(feste.find(x => x.id === f.id) || f, prima));
  } catch (e) { disegna(); avviso('Non sono riuscito a salvare. Riprova, oppure controlla i dati con Correggi.'); }
}

function voce(f, inCoda) {
  const k = (inCoda ? 'c-' : '') + f.id, su = aperta === k;
  const a = card(f, {aperta: su, tocca: () => { aperta = su ? '' : k; disegna(); }, cambia: () => { cambiaFoto(f); vai('nuova'); }});
  if (!inCoda && !su) return a;
  const z = el('div', 'az');
  if (inCoda) z.append(btn('Approva', 'si', () => stato(f, 'pubblicata', z)), btn('Correggi', '', () => apri(f)), btn('Scarta', '', () => stato(f, 'scartata', z)));
  else z.append(btn('Modifica', '', () => apri(f)), btn('Togli', '', () => stato(f, 'scartata', z)));
  a.append(z);
  return a;
}
/** Locandina arrivata per una serata che è già nell'app: Brian la accetta o no. */
function proposta(p) {
  const f = feste.find(x => x.id === p.festa.id), z = el('div', 'az');
  const a = card({...f, nuova: p.immagine, immagineOriginale: p.originale}, {aperta: true, tocca: () => {}});
  const chiudi = async (s, immagine, testo) => {
    z.querySelectorAll('button').forEach(b => b.disabled = true);
    try { await salva(s, immagine); await p.via(); proposte = proposte.filter(x => x !== p); avviso(testo); } catch (e) { avviso('Non sono riuscito a salvare. Riprova.'); }
    disegna();
  };
  z.append(btn('Usa locandina', 'si', () => chiudi({...f, locandina: Date.now(), immagineOriginale: p.originale || null}, p.immagine, 'La nuova locandina è nell\'app.')),
    btn('Lascia com\'è', '', () => chiudi({...f, locandinaRifiutata: true}, undefined, 'La locandina resta quella di prima.')));
  a.prepend(el('p', 'att', 'La serata è già nell\'app: qui scegli solo la locandina.')); a.append(z);
  return a;
}
const apri = f => { modifica(f); vai('nuova'); };

function disegna() {
  const p = conStato('pubblicata'), c = coda(), s = conStato('scartata'), giorni = [...new Set(p.map(f => f.data))];
  if (!giorni.includes(giorno)) giorno = '';
  $('giorni').replaceChildren(...['', ...giorni].map(x => {
    const b = btn(x ? eti(x) : 'Tutte', '', () => { giorno = x; disegna(); });
    b.setAttribute('aria-pressed', x === giorno); return b;
  }));
  $('lista').replaceChildren(...p.filter(f => !giorno || f.data === giorno).map(f => voce(f, false)));
  $('msg').hidden = p.length > 0; $('msg').textContent = 'Nessuna festa in programma.';
  proposte = proposte.filter(x => { const f = feste.find(y => y.id === x.festa.id); return f?.stato === 'pubblicata' && viva(f) && !f.locandina; });
  const n = c.length + proposte.length;
  $('coda').replaceChildren(...c.map(f => voce(f, true)), ...proposte.map(proposta)); $('nocoda').hidden = n > 0;
  $('n').textContent = n; $('n').hidden = !n;
  $('sca').hidden = !s.length; $('scn').textContent = 'Scartate (' + s.length + ')';
  $('scl').replaceChildren(...s.map(f => {
    const r = el('div', 'sc');
    r.append(el('p', '', f.nome + ', ' + eti(f.data)), btn('Ripristina', 'b', () => stato(f, 'da_approvare')));
    return r;
  }));
  if (vista === 'nuova') aggiornaRiepilogo();
}

function vai(v) {
  vista = v;
  for (const x of ['feste', 'coda', 'nuova']) $('v-' + x).hidden = x !== v;
  $('giorni').hidden = v !== 'feste';
  document.querySelectorAll('#tab button').forEach(b => b.dataset.v === v ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  $('tit').textContent = v === 'feste' ? 'Stasera' : v === 'coda' ? 'Da approvare' : mostraModulo();
  scrollTo(0, 0);
}
document.querySelectorAll('#tab button').forEach(b => b.onclick = () => vai(b.dataset.v));

avviaModulo({
  feste: () => feste, salva, avviso,
  lascia: era => vai(era ? (feste.find(f => f.id === era)?.stato === 'pubblicata' ? 'feste' : 'coda') : 'nuova'),
  salvata: f => { giorno = f.data; aperta = f.id; vai('feste'); disegna(); avviso(f.nome + ' è nell\'app.'); },
});
