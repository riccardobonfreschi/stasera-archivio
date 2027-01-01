// Cosa finisce nell'app: solo questi campi, e solo se compilati. Note, fonte e
// telefono restano nella gestione.
const CAMPI = ['nome', 'data', 'inizio', 'fine', 'locale', 'comune', 'indirizzo', 'prezzo', 'dettagli', 'link', 'genere', 'tipo'];

/** Il filtro dell'app: gli altri valori verrebbero rifiutati dalle regole. */
export const TIPI = {pub: 'Pub', disco: 'Disco', festival: 'Festival'};

export function pubblica(f) {
  const p = {};
  for (const c of CAMPI) if (f[c]) p[c] = f[c];
  if (f.locandina) p.locandina = f.locandina;
  if (f.daConfermare) p.daConfermare = true;
  return p;
}
