// Turns an uploaded file into stored items. News is split by month to stay under Firebase's 1 MB limit per item.
const LIMIT = 1000000;

export function readUpload(file) {
  const out = {};
  const bad = () => { throw new Error('That file is not a content file. Nothing was changed.'); };
  if (!file || typeof file !== 'object') bad();
  const brief = Array.isArray(file.days) ? file : file.brief;
  if (file.running) { if (!Array.isArray(file.running.weeks) || !Array.isArray(file.running.doc)) bad(); out.running = file.running; }
  if (file.preparation) { if (!Array.isArray(file.preparation.doc)) bad(); out.preparation = file.preparation; }
  if (brief) Object.assign(out, splitBrief(brief, bad));
  if (!Object.keys(out).length) bad();
  for (const [name, body] of Object.entries(out))
    if (new Blob([JSON.stringify(body)]).size > LIMIT) throw new Error(`"${name}" is too large to save. Nothing was changed.`);
  return out;
}

function splitBrief(b, bad) {
  if (!Array.isArray(b.days) || !b.days.length || !b.days.every(d => /^\d{4}-\d\d-\d\d$/.test(d.date))) bad();
  const month = d => d.slice(0, 7), out = {};
  const part = m => out[`news-${m}`] ??= { days: [], reads: [], entries: [] };
  const days = [...b.days].sort((x, y) => y.date.localeCompare(x.date));
  days.forEach(d => part(month(d.date)).days.push(d));
  (b.reads || []).forEach(r => part(month(r.d)).reads.push(r));
  (b.entries || []).forEach(e => part(month(e.d)).entries.push(e));
  out.news = { updated: b.updated, topics: b.topics || [], ticker: b.ticker || [], tickerNote: b.tickerNote || '', watch: b.watch || [],
    editions: days.map(d => [d.date, d.label, d.edition]), months: Object.keys(out).map(k => k.slice(5)).sort().reverse() };
  return out;
}
