import { initializeApp } from './vendor/firebase-app.js';
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut } from './vendor/firebase-auth.js';
import { getFirestore, doc, getDoc, writeBatch } from './vendor/firebase-firestore-lite.js';
import { firebaseConfig } from './config.js';
import { el, screens } from './views.js';
import { readUpload } from './content.js';

const app = document.getElementById('app');
const gate = (...kids) => app.replaceChildren(el('main', { class: 'gate' }, kids));
const home = () => el('a', { href: '../' }, 'Back to heyphani.com');

if (window.top !== window.self) gate(el('p', {}, 'Open this page in its own tab.'));
else if (!firebaseConfig) gate(el('h1', {}, 'Private area'), el('p', {}, 'Sign-in is not switched on yet.'), home());
else start();

// Tells the public page's menu, in this browser only, which links to show. It grants no access.
const note = own => { try { own ? localStorage.setItem('signed-in', '1') : localStorage.removeItem('signed-in'); } catch {} };

function start() {
  const fb = initializeApp(firebaseConfig);
  const auth = getAuth(fb), db = getFirestore(fb);
  let cache = new Map(), turn = 0;

  // One stored item, read once per visit. Resolves to null when nothing is stored there.
  const load = name => {
    if (!cache.has(name)) {
      const got = getDoc(doc(db, 'private', name)).then(s => s.exists() ? JSON.parse(s.data().body) : null);
      cache.set(name, got);
      got.catch(() => cache.delete(name));
    }
    return cache.get(name);
  };

  onAuthStateChanged(auth, async user => {
    const mine = ++turn;
    cache = new Map();
    if (!user) { note(false); return signedOut(); }
    gate(el('p', {}, 'Opening your private area…'));
    try {
      await load('running');
      if (mine === turn) { note(true); signedIn(); }
    } catch (e) {
      if (mine !== turn) return;
      if (e.code === 'permission-denied') { note(false); refused(user); }
      else gate(el('h1', {}, 'Could not load your items'), el('p', {}, 'Check your connection, then try again.'),
        el('button', { class: 'main', onclick: () => location.reload() }, 'Try again'), leave());
    }
  });

  const leave = () => el('button', { onclick: () => signOut(auth) }, 'Sign out');

  function signedOut() {
    const msg = el('p', { class: 'msg', role: 'status' });
    const go = el('button', { class: 'main', onclick: async () => {
      const google = new GoogleAuthProvider();
      google.setCustomParameters({ prompt: 'select_account' });
      go.disabled = true; msg.textContent = '';
      try { await signInWithPopup(auth, google); }
      catch (e) {
        msg.textContent = {
          'auth/popup-blocked': 'Your browser blocked the Google window. Allow pop-ups for this site, then try again.',
          'auth/popup-closed-by-user': 'The Google window was closed before you signed in.',
          'auth/cancelled-popup-request': '',
          'auth/network-request-failed': 'Google could not be reached. Check your connection, then try again.',
          'auth/unauthorized-domain': 'This web address is not on the list of allowed domains in Firebase.',
          'auth/admin-restricted-operation': 'New accounts are switched off for this site.',
        }[e.code] ?? `Sign-in did not work (${e.code || 'unknown error'}).`;
      }
      go.disabled = false;
    } }, 'Sign in with Google');
    gate(el('h1', {}, 'Private area'), el('p', {}, 'Only the owner of this site can open it.'), go, msg, home());
  }

  // Signed in with Google, but the rules in Firebase refuse this account.
  function refused(user) {
    const box = el('pre'), said = el('span', { class: 'msg', role: 'status' });
    fetch('firestore.rules').then(r => r.text()).then(t => { box.textContent = t.replace('OWNER_ID', user.uid); });
    gate(el('h1', {}, 'This account has no access'), el('p', {}, `You are signed in as ${user.email}. Only the owner can open this area.`),
      el('div', { class: 'row' }, leave(), home()),
      el('details', {}, el('summary', {}, 'I own this site and am setting it up'), el('div', { class: 'body' },
        el('p', {}, 'In Firebase, open Firestore Database, then Rules. Replace everything there with this text and press Publish. Then reload this page.'),
        box, el('div', { class: 'row' }, el('button', { onclick: async () => {
          try { await navigator.clipboard.writeText(box.textContent); said.textContent = 'Copied'; }
          catch { said.textContent = 'Select the text above and copy it.'; }
        } }, 'Copy rules'), said))));
  }

  function signedIn() {
    const view = el('main', { class: 'view' });
    const names = Object.keys(screens);
    const tabs = [...names, 'Update'].map(n => el('button', { onclick: () => { location.hash = n.toLowerCase(); } }, n));
    app.replaceChildren(el('header', {}, el('div', {}, el('span', { class: 'who soft small' }, 'Private area'),
      el('nav', { 'aria-label': 'Private area' }, tabs), leave())), view);
    let shown = 0;
    const show = async () => {
      if (!view.isConnected) return removeEventListener('hashchange', show);
      const mine = ++shown;
      const tab = tabs.find(t => t.textContent.toLowerCase() === location.hash.slice(1)) || tabs[0];
      tabs.forEach(t => t === tab ? t.setAttribute('aria-current', 'page') : t.removeAttribute('aria-current'));
      const name = tab.textContent;
      let kids;
      try { kids = name === 'Update' ? update() : await screens[name](load); }
      catch (e) { console.error(e); kids = [el('h1', {}, name), el('p', {}, 'This did not load. Check your connection, then open it again.')]; }
      if (mine === shown) { view.replaceChildren(...kids); scrollTo(0, 0); }
    };
    addEventListener('hashchange', show);
    show();
  }

  function update() {
    const msg = el('p', { class: 'msg', role: 'status' });
    const pick = el('input', { type: 'file', accept: '.json,application/json', onchange: async () => {
      const file = pick.files[0];
      if (!file) return;
      msg.textContent = 'Saving…';
      let items;
      try { items = readUpload(JSON.parse(await file.text())); }
      catch (e) { msg.textContent = e instanceof SyntaxError ? 'That file is not a content file. Nothing was changed.' : e.message; pick.value = ''; return; }
      try {
        const batch = writeBatch(db);
        for (const [name, body] of Object.entries(items)) batch.set(doc(db, 'private', name), { body: JSON.stringify(body), saved: new Date().toISOString() });
        await batch.commit();
        cache = new Map();
        msg.textContent = `Saved: ${Object.keys(items).join(', ')}.`;
      } catch (e) { console.error(e); msg.textContent = 'Saving did not work, and nothing was changed. Try again.'; }
      pick.value = '';
    } });
    return [el('h1', {}, 'Update'), el('section', {},
      el('p', {}, 'Choose a content file from your project, or the data.json file of your Daily Brief. It replaces the items it contains and leaves the rest as they are.'),
      el('div', {}, el('label', { class: 'file' }, 'Choose file', pick)), msg)];
  }
}
