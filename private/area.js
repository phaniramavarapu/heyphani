// Signing in, and the owner's tabs inside the main page.
import { blocked, onUser, signIn, signOut, load as fetchItem, save } from './backend.js';
import { el, screens } from './views.js?v=3';
import { readUpload } from './content.js';

// view: where a tab is drawn. title: its heading. panel: the sign-in box. page: what the main page does when something changes.
export function start({ view, title, panel, page }) {
  let state = 'wait', user = null, cache = new Map(), turn = 0, shown = 0, want = null;

  // Each stored item is read once per visit.
  const load = name => {
    if (!cache.has(name)) {
      const got = fetchItem(name);
      cache.set(name, got);
      got.catch(() => cache.delete(name));
    }
    return cache.get(name);
  };

  const set = next => {
    state = next;
    panel.replaceChildren(...boxes[state]());
    page.changed(state, user?.email || '');
    draw();
  };

  const heading = text => el('p', { class: 'ttl', id: 'panel-title' }, text);
  const out = () => el('button', { type: 'button', onclick: () => signOut() }, 'Sign out');
  const boxes = {
    wait: () => [heading('Sign in'), el('p', { role: 'status' }, 'One moment…')],
    off: () => [heading('Sign in'), el('p', {}, blocked)],
    in: () => [heading('Signed in'), el('p', {}, user.email)],
    error: () => [heading('Could not load your items'), el('p', {}, 'Check your connection, then try again.'),
      el('div', { class: 'row' }, el('button', { type: 'button', class: 'main', onclick: () => check() }, 'Try again'), out())],
    out() {
      const msg = el('p', { class: 'msg', role: 'status' });
      const go = el('button', { type: 'button', class: 'main', onclick: async () => {
        go.disabled = true; msg.textContent = '';
        try { await signIn(); }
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
      return [heading('Sign in'), el('p', {}, 'This is for the owner of the site. Everything else here is open to everyone.'), go, msg];
    },
    // Signed in with Google, but the rules in Firebase refuse this account.
    refused() {
      const box = el('pre'), said = el('span', { class: 'msg', role: 'status' });
      fetch(new URL('firestore.rules', import.meta.url)).then(r => r.text()).then(t => { box.textContent = t.replace('OWNER_ID', user.uid); });
      return [heading('This account has no access'), el('p', {}, `You are signed in as ${user.email}. Only the owner can open the private tabs.`), el('div', { class: 'row' }, out()),
        el('details', {}, el('summary', {}, 'I own this site and am setting it up'), el('div', { class: 'body' },
          el('p', {}, 'In Firebase, open Firestore Database, then Rules. Replace everything there with this text and press Publish. Then reload this page.'),
          box, el('div', { class: 'row' }, el('button', { type: 'button', onclick: async () => {
            try { await navigator.clipboard.writeText(box.textContent); said.textContent = 'Copied'; }
            catch { said.textContent = 'Select the text above and copy it.'; }
          } }, 'Copy rules'), said)))];
    },
  };

  // Firebase answers only the owner, so one read tells whether this account may come in.
  async function check() {
    const mine = ++turn;
    cache = new Map();
    if (!user) return set('out');
    set('wait');
    try {
      await load('running');
      if (mine === turn) set('in');
    } catch (e) {
      if (mine === turn) set(e.code === 'permission-denied' ? 'refused' : 'error');
    }
  }

  async function draw() {
    const mine = ++shown;
    if (!want) return view.replaceChildren();
    if (state !== 'in') {
      title.textContent = state === 'wait' ? 'Opening…' : 'Sign in to open this';
      return view.replaceChildren();
    }
    let kids;
    try { kids = want === 'update' ? update() : await screens[want](load); }
    catch (e) { console.error(e); kids = [el('h1', {}, 'This did not load'), el('p', {}, 'Check your connection, then open it again.')]; }
    if (mine !== shown) return;
    title.textContent = kids[0].textContent;
    view.replaceChildren(...kids.slice(1));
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
        await save(items);
        cache = new Map();
        msg.textContent = `Saved: ${Object.keys(items).join(', ')}.`;
      } catch (e) { console.error(e); msg.textContent = 'Saving did not work, and nothing was changed. Try again.'; }
      pick.value = '';
    } });
    return [el('h1', {}, 'Update content'), el('section', {},
      el('p', {}, 'Choose a content file from your project, or the data.json file of your Daily Brief. It replaces the items it contains and leaves the rest as they are.'),
      el('div', {}, el('label', { class: 'file' }, 'Choose file', pick)), msg)];
  }

  if (blocked) set('off');
  else {
    set('wait');
    onUser(u => { user = u; check(); });
  }
  return { show(name) { if (name !== want) { want = name; draw(); } }, signOut };
}
