// Verbindung zu Firebase. Wird erst geladen, wenn jemand online spielt.
import { config } from './firebase-config.js';
import { initializeApp } from './vendor/firebase-app.js';
import { getAuth, signInAnonymously, connectAuthEmulator } from './vendor/firebase-auth.js';
import { getFirestore, doc, collection, getDocFromServer, getDocs, setDoc, deleteDoc, onSnapshot, connectFirestoreEmulator } from './vendor/firebase-firestore.js';

const app = initializeApp(config), auth = getAuth(app), db = getFirestore(app);
if (config.emulator) { // nur für Tests
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
}
const game = code => doc(db, 'games', code), seat = (code, uid) => doc(db, 'games', code, 'seats', uid);
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export async function login() {
  await auth.authStateReady();
  return (auth.currentUser || (await signInAnonymously(auth)).user).uid;
}
export async function freeCode() {
  for (;;) {
    const code = [...crypto.getRandomValues(new Uint8Array(5))].map(n => ABC[n % 32]).join('');
    if (!(await getDocFromServer(game(code))).exists()) return code;
  }
}
export const saveGame = (code, data) => setDoc(game(code), data);
export async function endGame(code) {
  const seats = await getDocs(collection(game(code), 'seats'));
  await Promise.all(seats.docs.map(d => deleteDoc(d.ref)));
  await deleteDoc(game(code));
}
// cb bekommt die Daten oder null, wenn es das Spiel nicht (mehr) gibt.
const watch = (ref, cb, err) => onSnapshot(ref, s => { if (s.exists()) cb(s.data()); else if (!s.metadata.fromCache) cb(null); }, err);
export const watchGame = (code, cb, err) => watch(game(code), cb, err);
export const watchSeat = (code, uid, cb, err) => watch(seat(code, uid), cb, err);
export const watchSeats = (code, cb, err) => onSnapshot(collection(game(code), 'seats'),
  s => { if (!s.metadata.fromCache) cb(Object.fromEntries(s.docs.map(d => [d.id, d.data()]))); }, err);
export const saveSeat = (code, uid, data) => setDoc(seat(code, uid), data);
export const dropSeat = (code, uid) => deleteDoc(seat(code, uid));
