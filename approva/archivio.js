// Unico punto di contatto con Firebase: accesso, lettura e salvataggio.
import {initializeApp} from 'https://www.gstatic.com/firebasejs/12.7.0/firebase-app.js';
import {getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut} from 'https://www.gstatic.com/firebasejs/12.7.0/firebase-auth.js';
import {getDatabase, onValue, ref, update} from 'https://www.gstatic.com/firebasejs/12.7.0/firebase-database.js';
import {config} from './config.js';
import {pubblica} from './serata.js';

const app = initializeApp(config), auth = getAuth(app), db = getDatabase(app);
auth.languageCode = 'it';

export const accesso = fn => onAuthStateChanged(auth, u => fn(u && u.email));
export const entra = () => {
  const google = new GoogleAuthProvider();
  google.setCustomParameters({prompt: 'select_account'});
  return signInWithPopup(auth, google);
};
export const esci = () => signOut(auth);

/** Segue tutte le serate. Restituisce la funzione per smettere. */
export const segui = (fn, errore) => onValue(ref(db, 'gestione/serate'),
  s => fn(Object.entries(s.val() || {}).map(([id, f]) => ({...f, id}))), errore);

export const collegato = fn => onValue(ref(db, '.info/connected'), s => fn(s.val() === true));

/** Toglie dall'app le serate finite da tempo; nella gestione restano. */
export const pulisci = id => update(ref(db, 'pubblico/serate'), Object.fromEntries(id.map(x => [x, null])));

/** Salva la serata e, nello stesso istante, la mette o la toglie dall'app. */
export const salva = ({id, ...f}) => update(ref(db), {
  ['gestione/serate/' + id]: f,
  ['pubblico/serate/' + id]: f.stato === 'pubblicata' ? pubblica(f) : null,
});
