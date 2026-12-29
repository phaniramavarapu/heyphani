// Everything here is built with text nodes, so stored content can never run as code.
export function el(tag, attrs = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v === true) n.setAttribute(k, '');
    else if (v !== false && v != null) n.setAttribute(k, v);
  }
  n.append(...kids.flat(Infinity).filter(k => k != null && k !== false));
  return n;
}

const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const at = s => { const [y, m, d] = s.split('-'); return new Date(y, m - 1, d); };
const plus = (s, n) => { const d = at(s); d.setDate(d.getDate() + n); return iso(d); };
const nice = (s, o = { weekday: 'long', day: 'numeric', month: 'long' }) => at(s).toLocaleDateString('en-GB', o);
const short = s => nice(s, { weekday: 'short', day: 'numeric', month: 'short' });
const today = () => iso(new Date());
const empty = what => el('p', { class: 'soft' }, `No ${what} saved yet. Open Account, then Update content, to add it.`);

/* documents: blocks are ['h3',text] ['p',inline] ['ul',items] ['table',head,rows]; inline is text or ['strong',text] */
const inline = x => (Array.isArray(x) ? x : [x]).map(p => Array.isArray(p) ? el(p[0] === 'em' ? 'em' : 'strong', {}, p[1]) : p);
const size = x => (Array.isArray(x) ? x : [x]).reduce((n, p) => n + (Array.isArray(p) ? p[1] : p).length, 0);
function block(b) {
  if (b[0] === 'h3') return el('h3', {}, b[1]);
  if (b[0] === 'p') return el('p', {}, inline(b[1]));
  if (b[0] === 'ul') return el('ul', {}, b[1].map(i => el('li', {}, i.done == null ? inline(i.text) : [i.done ? '✅ ' : '⬜ ', inline(i.text)])));
  return el('div', { class: 'scroll', tabindex: 0, role: 'region', 'aria-label': 'Table' }, el('table', {}, el('thead', {}, el('tr', {}, b[1].map(c => el('th', {}, inline(c))))),
    el('tbody', {}, b[2].map(r => el('tr', {}, r.map(c => el('td', { class: size(c) > 90 && 'long' }, inline(c))))))));
}
const sections = list => el('div', { class: 'doc' }, list.map(s => el('details', {}, el('summary', {}, s.title), el('div', { class: 'body' }, s.blocks.map(block)))));

/* running */
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
function session(plan, date) {
  if (date === plan.first.date) return plan.first.text;
  const w = plan.weeks.find(w => date >= w.start && date <= plus(w.start, 6));
  return w ? w.sessions[Math.round((at(date) - at(w.start)) / 864e5)] : null;
}
function next(plan) {
  const now = today(), t = session(plan, now);
  if (t) return ['Today', t];
  if (now < plan.first.date) return [`The plan starts on ${nice(plan.first.date)}`, plan.first.text];
  if (now < plan.weeks[0].start) return [`Next on ${nice(plan.weeks[0].start)}`, plan.weeks[0].sessions[0]];
  return ['Plan complete', `${plan.weeks.length} weeks done`];
}
const banner = ([when, what]) => el('div', { class: 'now' }, el('span', {}, when), el('b', {}, what));

async function running(load) {
  const plan = await load('running');
  if (!plan) return [el('h1', {}, 'Running'), empty('training plan')];
  const now = today(), top = Math.max(...plan.weeks.map(w => w.long));
  let i = Math.max(0, plan.weeks.findIndex(w => now <= plus(w.start, 6)));
  if (now > plus(plan.weeks.at(-1).start, 6)) i = plan.weeks.length - 1;
  const title = el('h2', { 'aria-live': 'polite' }), dates = el('p', { class: 'soft' }), list = el('ul', { class: 'days' });
  const bars = plan.weeks.map((w, n) => {
    const fill = el('i'); fill.style.height = `${w.long / top * 100}%`;
    return el('button', { class: w.race && 'race', title: `Week ${w.n}: ${w.long} km`, 'aria-label': `Week ${w.n}, long run ${w.long} km${w.race ? ', race' : ''}`, onclick: () => pick(n) }, fill);
  });
  const back = el('button', { onclick: () => pick(i - 1) }, 'Previous week'), on = el('button', { onclick: () => pick(i + 1) }, 'Next week');
  function pick(n) {
    i = n;
    const w = plan.weeks[i];
    title.textContent = `Week ${w.n}${w.note ? `, ${w.note}` : ''}`;
    dates.textContent = `${nice(w.start, { day: 'numeric', month: 'long' })} to ${nice(plus(w.start, 6), { day: 'numeric', month: 'long' })}${w.total ? `, about ${w.total} of running` : ''}`;
    list.replaceChildren(...w.sessions.map((s, d) => el('li', { class: plus(w.start, d) === now && 'today' }, el('span', {}, DAYS[d]), el('span', {}, s))));
    bars.forEach((b, m) => b.setAttribute('aria-pressed', m === i));
    back.disabled = i === 0; on.disabled = i === plan.weeks.length - 1;
  }
  pick(i);
  return [el('h1', {}, 'Marathon plan'), banner(next(plan)),
    el('section', {}, el('p', { class: 'soft small' }, 'Long run each week. Races are in orange. Pick a bar to see that week.'), el('div', { class: 'bars' }, bars)),
    el('section', {}, title, dates, list, el('div', { class: 'row' }, back, on)),
    el('section', {}, el('h2', {}, 'The full plan'), sections(plan.doc))];
}

/* news */
const card = c => el('article', { class: 'card' }, el('span', { class: 'small' }, c.topicName), el('h3', {}, c.title), el('ul', {}, c.points.map(p => el('li', {}, p))),
  c.inference && el('p', {}, el('strong', {}, 'What it suggests: '), c.inference), c.watch && el('p', {}, el('strong', {}, 'Watch: '), c.watch), el('p', { class: 'soft small' }, c.paper));
const folded = (title, kids) => kids.length ? el('details', {}, el('summary', {}, title), el('div', { class: 'body' }, kids)) : null;

async function news(load) {
  const meta = await load('news');
  if (!meta) return [el('h1', {}, 'News'), empty('news brief')];
  const topic = Object.fromEntries(meta.topics.map(t => [t[0], t[1]]));
  const box = el('div', { class: 'stack' });
  let turn = 0;
  const fill = async make => {
    const mine = ++turn;
    let kids;
    try { kids = await make(); } catch (e) { console.error(e); kids = [el('p', {}, 'This did not load. Check your connection, then pick it again.')]; }
    if (mine === turn) box.replaceChildren(...kids.filter(Boolean));
  };
  const day = date => fill(async () => {
    const m = await load(`news-${date.slice(0, 7)}`), d = m.days.find(x => x.date === date), reads = m.reads.filter(r => r.d === date);
    return [el('h2', {}, d.label), el('p', {}, d.big), el('div', { class: 'cards' }, d.cards.map(c => card({ ...c, topicName: topic[c.topic] || c.topic }))),
      el('div', {},
        folded('Longer reads', reads.map(r => el('details', {}, el('summary', {}, r.title), el('div', { class: 'body' }, el('p', {}, r.gist),
          r.secs.map(s => el('p', {}, el('strong', {}, `${s[0]}: `), s[1])), el('p', { class: 'soft small' }, [r.p, r.pg, r.conf].filter(Boolean).join(', ')))))),
        folded('Editorials and their weak points', d.editorials.map(e => el('div', { class: 'stack' }, el('h3', {}, `${e.piece} (${e.paper})`), el('p', {}, e.claim),
          el('p', {}, el('strong', {}, 'Weak point: '), e.weak), el('p', {}, el('strong', {}, 'Other side: '), e.counter)))),
        folded('How the papers differ', d.differences ? [el('p', {}, d.differences)] : []),
        folded('Questions to recall', d.recall.map(q => el('p', {}, q))),
        folded('Books', d.books.map(q => el('p', {}, q))),
        folded('What was read, and gaps', [...d.coverage.map(c => el('p', {}, c.filter(Boolean).join(', '))), ...(d.flags || []).map(f => el('p', { class: 'soft' }, f))]))];
  });
  const byTopic = id => fill(async () => {
    const all = (await Promise.all(meta.months.map(m => load(`news-${m}`)))).flatMap(m => m.entries).filter(e => e.t === id).sort((a, b) => b.d.localeCompare(a.d));
    return [el('h2', {}, topic[id]), el('ul', { class: 'plain' }, all.map(e => el('li', {}, el('div', { class: 'soft small' }, `${short(e.d)}, ${e.p}`), e.x)))];
  });
  const watching = () => fill(() => {
    const open = meta.watch.filter(w => w.s === 'open').sort((a, b) => a.d.localeCompare(b.d));
    return [el('h2', {}, 'Still open'), el('ul', { class: 'plain' }, open.map(w => el('li', {}, el('div', { class: 'soft small' }, `${short(w.d)}, ${topic[w.topic] || w.topic}`), w.x)))];
  });
  const choose = (label, options, go) => el('select', { 'aria-label': label, onchange: e => go(e.target.value) }, options.map(([v, t]) => el('option', { value: v }, t)));
  const picks = {
    Editions: [choose('Edition', meta.editions.map(e => [e[0], e[1]]), day), () => day(picks.Editions[0].value)],
    Topics: [choose('Topic', meta.topics.map(t => [t[0], t[1]]), byTopic), () => byTopic(picks.Topics[0].value)],
    'Watch list': [null, watching],
  };
  const slot = el('span'), modes = Object.keys(picks).map(k => el('button', { onclick: () => mode(k) }, k));
  function mode(k) {
    modes.forEach(b => { b.setAttribute('aria-pressed', b.textContent === k); b.className = b.textContent === k ? 'main' : ''; });
    slot.replaceChildren(...[picks[k][0]].filter(Boolean));
    return picks[k][1]();
  }
  await mode('Editions');
  return [el('h1', {}, 'The Daily Brief'), el('div', { class: 'row' }, modes, slot), box];
}

/* preparation */
async function preparation(load) {
  const p = await load('preparation');
  if (!p) return [el('h1', {}, 'Preparation'), empty('preparation plan')];
  return [el('h1', {}, p.title), progress(p), el('section', {}, el('h2', {}, 'The full roadmap'), sections(p.doc))];
}
const progress = (p, title = 'Progress') => el('section', { class: 'stack' }, el('h2', {}, title), el('p', { class: 'soft' }, p.asOf), el('ul', { class: 'days' }, p.layers.map(l => el('li', {}, el('span', {}, l[1]), el('span', {}, l[0], el('div', { class: 'soft small' }, l[2]))))));

/* today */
async function overview(load) {
  const [run, meta, prep] = await Promise.all([load('running'), load('news'), load('preparation')]);
  const latest = meta && (await load(`news-${meta.editions[0][0].slice(0, 7)}`)).days[0];
  const go = (hash, t) => el('div', {}, el('button', { onclick: () => { location.hash = hash; } }, t));
  return [el('h1', {}, nice(today())), run ? banner(next(run)) : empty('training plan'), el('div', { class: 'two' },
    el('section', { class: 'stack' }, el('h2', {}, 'News'), latest ? [el('p', { class: 'soft' }, `Latest edition: ${latest.label}`), el('p', {}, latest.big), el('ul', { class: 'plain' }, latest.cards.slice(0, 4).map(c => el('li', {}, c.title))), go('news', 'Read the brief')] : empty('news brief')),
    el('section', { class: 'stack' }, prep ? [progress(prep, 'Preparation'), go('my-prep', 'Open the roadmap')] : [el('h2', {}, 'Preparation'), empty('preparation plan')]))];
}

// Named by the address of each tab in the main page.
export const screens = { today: overview, news, 'my-prep': preparation, 'my-training': running };
