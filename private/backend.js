// Everything that talks to Google and Firebase. The screens never touch it directly.
import { initializeApp } from './vendor/firebase-app.js';
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut as leave } from './vendor/firebase-auth.js';
import { getFirestore, doc, getDoc, writeBatch } from './vendor/firebase-firestore-lite.js';
import { firebaseConfig } from './config.js';

export const blocked = window.top !== window.self ? 'Open this page in its own tab to sign in.' : !firebaseConfig ? 'Sign-in is not switched on yet.' : '';

let auth, db;
if (!blocked) {
  const fb = initializeApp(firebaseConfig);
  auth = getAuth(fb);
  db = getFirestore(fb);
}

export const onUser = f => onAuthStateChanged(auth, f);
export const signOut = () => leave(auth);
export const signIn = () => {
  const google = new GoogleAuthProvider();
  google.setCustomParameters({ prompt: 'select_account' });
  return signInWithPopup(auth, google);
};
// Resolves to null when nothing is stored under that name.
export const load = async name => {
  const s = await getDoc(doc(db, 'private', name));
  return s.exists() ? JSON.parse(s.data().body) : null;
};
export const save = items => {
  const batch = writeBatch(db);
  for (const [name, body] of Object.entries(items)) batch.set(doc(db, 'private', name), { body: JSON.stringify(body), saved: new Date().toISOString() });
  return batch.commit();
};
