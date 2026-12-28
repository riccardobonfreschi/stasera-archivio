// Locandina di una serata: prepara l'immagine per l'app e scrive la richiesta
// da dare a Gemini per crearne una.
import {leggiLocandina} from './archivio.js';
import {disegno} from './disegno.js';

const L = 1080, A = 860, MAX = 120000;

function apri(file) {
  return new Promise((ok, no) => {
    const i = new Image(), u = URL.createObjectURL(file);
    i.onload = () => { URL.revokeObjectURL(u); ok(i); };
    i.onerror = () => { URL.revokeObjectURL(u); no(new Error('immagine illeggibile')); };
    i.src = u;
  });
}

/** Porta un'immagine qualsiasi alle proporzioni 1080 x 860 e la alleggerisce. Dà il testo base64. */
export async function prepara(file) {
  const i = await apri(file), t = document.createElement('canvas'), c = t.getContext('2d');
  t.width = L; t.height = A;
  c.imageSmoothingQuality = 'high'; c.fillStyle = '#fff'; c.fillRect(0, 0, L, A);
  const w = i.naturalWidth, h = i.naturalHeight;
  const metti = (img, k) => c.drawImage(img, (L - w * k) / 2, (A - h * k) / 2, w * k, h * k);
  if (w / h < .95) {
    // Una locandina verticale resta intera, sopra una copia sfocata.
    const p = document.createElement('canvas'); p.width = 18; p.height = 14;
    const k = Math.max(18 / w, 14 / h);
    p.getContext('2d').drawImage(i, (18 - w * k) / 2, (14 - h * k) / 2, w * k, h * k);
    c.drawImage(p, 0, 0, L, A);
    metti(i, Math.min(L / w, A / h));
  } else metti(i, Math.max(L / w, A / h));
  // Prima si abbassa la qualità, poi la misura: anche una foto fitta ci sta.
  for (const k of [1, .75, .5, .35]) {
    const r = document.createElement('canvas'); r.width = L * k; r.height = A * k;
    const x = r.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(t, 0, 0, r.width, r.height);
    for (let q = .86; q > .45; q -= .08) {
      const s = r.toDataURL('image/jpeg', q).split(',')[1];
      if (s.length <= MAX) return s;
    }
  }
  throw new Error('immagine troppo pesante');
}

const viste = new Map();
/** Mostra la serata come nell'app: immagine appena scelta, locandina salvata o disegno. */
export function figura(img, f) {
  const k = f.id + ' ' + f.locandina;
  img.dataset.k = k; img.alt = '';
  if (f.nuova) { img.src = 'data:image/jpeg;base64,' + f.nuova; return img; }
  img.src = disegno(f);
  if (!f.locandina) return img;
  if (!viste.has(k)) viste.set(k, leggiLocandina(f.id).catch(() => { viste.delete(k); }));
  viste.get(k).then(s => { if (s && img.dataset.k === k) img.src = 'data:image/jpeg;base64,' + s; });
  return img;
}

/** Richiesta da incollare in Gemini. */
export function richiesta(f, genere) {
  const righe = [
    'Crea un\'immagine per una serata, da usare in un\'app.',
    '',
    'Serata: ' + (f.nome || 'serata a Modena'),
    !!f.locale && 'Posto: ' + [f.locale, f.comune].filter(Boolean).join(', '),
    !!genere && 'Tema: ' + genere,
    !!f.dettagli && 'Dettagli: ' + f.dettagli.replace(/\s+/g, ' ').slice(0, 300),
    '',
    'Formato: orizzontale 5:4, 1080 x 860 pixel.',
    'Composizione: un solo soggetto grande e riconoscibile, tutto dentro il quadrato centrale. Nell\'elenco l\'immagine si vede quadrata e molto piccola, quindi i lati devono contenere solo sfondo.',
    'Stile: illustrazione piatta da manifesto, forme semplici, tre o quattro colori pieni e vivaci, molto contrasto, niente sfumature.',
    'Non mettere: scritte, lettere, numeri, date, loghi, marchi, bordi, persone reali o riconoscibili, minorenni.',
  ];
  return righe.filter(r => r || r === '').join('\n').replace(/\n{3,}/g, '\n\n');
}
