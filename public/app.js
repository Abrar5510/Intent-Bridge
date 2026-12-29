// The page talks to /api/execute, /api/apis, /api/history and /api/stats.
const $ = (id) => document.getElementById(id);

// Text is always set as text, never as HTML: replies and history hold outside input.
function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  node.append(...children.filter((c) => c !== null && c !== undefined));
  return node;
}

async function api(path, body) {
  const res = await fetch(path, body && {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => null);
  if (!data) throw new Error('The server sent a reply this page could not read.');
  return data;
}

const API_NAMES = { weather: 'Weather (OpenWeatherMap)', news: 'News (NewsAPI)' };
const webLink = (url) => (/^https?:\/\//.test(url) ? url : null);

function weather(d) {
  return [
    el('p', { class: 'big' }, d.temperature),
    el('p', {}, `${d.location}: ${d.description}. Humidity ${d.humidity}, wind ${d.wind}.`),
  ];
}

function news(d) {
  return [
    el('h2', {}, d.articles.length ? 'Headlines' : 'No headlines found'),
    el('ul', { class: 'articles' }, ...d.articles.map((a) => el('li', {},
      webLink(a.url) ? el('a', { href: a.url, rel: 'noopener noreferrer' }, a.title) : a.title,
      a.source ? el('div', { class: 'muted' }, a.source) : null))),
  ];
}

const VIEWS = { weather, news };

function showReply(reply) {
  const { data } = reply;
  const parts = !reply.success
    ? [el('h2', {}, reply.error || reply.message || 'That request did not work'),
      reply.suggestion || reply.example ? el('p', {}, reply.suggestion || reply.example) : null]
    : [
      ...(VIEWS[data?.type]?.(data) ?? [el('h2', {}, reply.message || 'Done')]),
      reply.mock ? el('p', { class: 'note' }, 'Sample reply. The real service did not answer, usually because no API key is set.') : null,
      data ? el('details', {}, el('summary', {}, 'Full reply'), el('pre', { tabindex: '0' }, JSON.stringify(data, null, 2))) : null,
    ];
  $('result').replaceChildren(...parts.filter(Boolean));
  $('result').hidden = false;
}

async function ask(intent) {
  const text = intent.trim();
  $('intent').value = text;
  $('problem').hidden = Boolean(text);
  if (!text) { $('problem').textContent = 'Type a request first.'; $('intent').focus(); return; }
  $('send').disabled = true;
  $('send').textContent = 'Sending...';
  try {
    showReply(await api('/api/execute', { intent: text }));
  } catch (err) {
    showReply({ success: false, error: 'The request did not go through', suggestion: err.message });
  } finally {
    $('send').disabled = false;
    $('send').textContent = 'Send request';
  }
  refresh();
}

const again = (text) => {
  const button = el('button', { type: 'button', class: 'link' }, text);
  button.onclick = () => ask(text);
  return button;
};

async function refresh() {
  try {
    const [{ history }, stats] = await Promise.all([api('/api/history'), api('/api/stats')]);
    $('history').replaceChildren(...(history.length
      ? history.slice(0, 6).map((h) => el('li', {}, again(h.intent),
        el('time', { datetime: h.timestamp }, new Date(h.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }))))
      : [el('li', { class: 'muted' }, 'Nothing yet. Your requests appear here so you can run them again.')]));
    $('stats').replaceChildren(...[
      ['Requests answered', stats.totalExecutions],
      ['Average time', `${Math.round(stats.averageResponseTime)} ms`],
    ].map(([name, value]) => el('div', {}, el('dt', {}, name), el('dd', {}, String(value)))));
  } catch {
    $('history').replaceChildren(el('li', { class: 'muted' }, 'Could not load recent requests. Is the server running?'));
  }
}

$('ask').addEventListener('submit', (event) => { event.preventDefault(); ask($('intent').value); });
document.querySelectorAll('.examples .link').forEach((b) => { b.onclick = () => ask(b.textContent); });
api('/api/apis')
  .then(({ apis }) => $('apis').replaceChildren(...apis.map((id) => el('li', {}, API_NAMES[id] ?? id))))
  .catch(() => $('apis').replaceChildren(el('li', { class: 'muted' }, 'Could not load the list.')));
refresh();
