// OPTCG card search. Vanilla, no build step, no deps.
// ponytail: linear includes-scan over ~2.7k cards -- ~1ms on a phone.
// Swap in an inverted index only if the corpus grows an order of magnitude.
'use strict';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const setOf = (id) => id.split('-')[0];
const LIMIT = 200;

let CARDS = [];
const state = { q: '', color: '', cat: '', cost: '', set: '' };

function matches(c) {
  if (state.color && !(c.colors || []).includes(state.color)) return false;
  if (state.cat && c.category !== state.cat) return false;
  if (state.cost !== '' && String(c.cost ?? '') !== state.cost) return false;
  if (state.set && setOf(c.id) !== state.set) return false;
  return !state.q || c._s.includes(state.q);
}

function stats(c) {
  const bits = [c.category, (c.colors || []).join('/')];
  if (c.cost != null) bits.push(`${c.cost} cost`);
  if (c.life != null) bits.push(`${c.life} life`);
  if (c.power != null) bits.push(`${c.power} power`);
  if (c.counter != null) bits.push(`+${c.counter} counter`);
  if (c.attribute) bits.push(c.attribute);
  return bits.filter(Boolean).join(' · ');
}

function renderList() {
  const hits = CARDS.filter(matches);
  $('count').textContent = hits.length
    ? `${hits.length} card${hits.length === 1 ? '' : 's'}` + (hits.length > LIMIT ? ` — showing first ${LIMIT}` : '')
    : 'No cards match.';
  $('main').innerHTML = hits.slice(0, LIMIT).map((c) => `
    <a class="row" href="#card/${encodeURIComponent(c.id)}">
      <span class="rid">${esc(c.id)}</span>
      <span class="rname">${esc(c.name)}</span>
      <span class="rstats">${esc(stats(c))}</span>
    </a>`).join('');
}

function renderCard(id) {
  const c = CARDS.find((x) => x.id === id);
  if (!c) { $('main').innerHTML = `<p class="miss">No card <code>${esc(id)}</code> in this database.</p>`; return; }
  const rows = [
    ['Card ID', c.id], ['Set', setOf(c.id)], ['Category', c.category],
    ['Color', (c.colors || []).join(' / ')], ['Cost', c.cost], ['Power', c.power],
    ['Counter', c.counter], ['Life', c.life], ['Attribute', c.attribute],
    ['Traits', (c.traits || []).join(' / ')],
  ].filter(([, v]) => v != null && v !== '');
  $('count').textContent = '';
  $('main').innerHTML = `
    <article class="card">
      <a class="back" href="#">&larr; back to search</a>
      <h2>${esc(c.name)}</h2>
      <dl>${rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
      ${c.effect ? `<h3>Effect</h3><pre class="effect">${esc(c.effect)}</pre>` : '<p class="miss">No effect text.</p>'}
    </article>`;
}

function route() {
  const m = location.hash.match(/^#card\/(.+)$/);
  const inCard = Boolean(m);
  document.body.classList.toggle('detail', inCard);
  if (inCard) { renderCard(decodeURIComponent(m[1])); document.title = decodeURIComponent(m[1]) + ' — OPTCG Card Search'; }
  else { renderList(); document.title = 'OPTCG Card Search'; }
  window.scrollTo(0, 0);
}

function fillSelect(sel, values, label) {
  sel.innerHTML = `<option value="">${label}</option>` +
    values.map((v) => `<option value="${esc(v)}">${esc(v)}</option>`).join('');
}

function bind() {
  $('q').addEventListener('input', (e) => {
    state.q = e.target.value.trim().toLowerCase();
    if (location.hash) location.hash = ''; else renderList();
  });
  for (const [id, key] of [['f-color', 'color'], ['f-cat', 'cat'], ['f-cost', 'cost'], ['f-set', 'set']]) {
    $(id).addEventListener('change', (e) => {
      state[key] = e.target.value;
      if (location.hash) location.hash = ''; else renderList();
    });
  }
  $('reset').addEventListener('click', () => {
    Object.keys(state).forEach((k) => (state[k] = ''));
    $('q').value = '';
    ['f-color', 'f-cat', 'f-cost', 'f-set'].forEach((id) => ($(id).value = ''));
    if (location.hash) location.hash = ''; else renderList();
  });
  window.addEventListener('hashchange', route);
}

fetch('cards.json').then((r) => r.json()).then((data) => {
  CARDS = data;
  for (const c of CARDS) c._s = (c.name + ' ' + (c.effect || '')).toLowerCase();
  const uniq = (f) => [...new Set(CARDS.flatMap(f))].filter((v) => v != null && v !== '');
  fillSelect($('f-color'), uniq((c) => c.colors || []).sort(), 'Any color');
  fillSelect($('f-cat'), uniq((c) => [c.category]).sort(), 'Any type');
  fillSelect($('f-cost'), uniq((c) => (c.cost == null ? [] : [c.cost])).sort((a, b) => a - b), 'Any cost');
  fillSelect($('f-set'), uniq((c) => [setOf(c.id)]).sort(), 'Any set');
  $('meta').textContent = `${CARDS.length} cards.`;
  bind();
  route();
}).catch((e) => { $('main').innerHTML = `<p class="miss">Could not load card data: ${esc(e.message)}</p>`; });
