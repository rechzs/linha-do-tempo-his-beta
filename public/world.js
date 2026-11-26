import { drawBody, loadHistory, make } from './historical-content.js';

const status = document.querySelector('#status');

async function initialize() {
  const events = await loadHistory();
  const positions = new Map(events.map((event, index) => [event.id, index]));
  const picker = document.querySelector('#event');
  const earlier = document.querySelector('#earlier');
  const later = document.querySelector('#later');
  const chapters = document.querySelector('#chapters');
  const chapterLinks = [];
  for (const [index, event] of events.entries()) {
    if (index % 8 === 0) {
      const link = make('a', 'Capítulo ' + (chapterLinks.length + 1));
      link.href = '#' + encodeURIComponent(event.id);
      chapters.append(link);
      chapterLinks.push(link);
    }
    const option = make('option', event.title);
    option.value = event.id;
    picker.append(option);
  }

  let position;
  let renderer;
  const mapStatus = document.querySelector('#map-status');
  function renderMap() {
    if (!renderer) return;
    mapStatus.textContent = renderer.select(events[position].id)
      ?? 'Este evento ainda não tem representação neste mapa.';
  }
  function render() {
    position = positions.get(location.hash.slice(1)) ?? 0;
    const entry = events[position];
    if (!entry) throw new Error('Catálogo vazio.');
    picker.value = entry.id;
    renderMap();
    for (const [index, link] of chapterLinks.entries()) {
      if (index === Math.floor(position / 8)) link.setAttribute('aria-current', 'step');
      else link.removeAttribute('aria-current');
    }
    earlier.disabled = position === 0;
    later.disabled = position === events.length - 1;
    document.querySelector('#classic').href = '/#' + encodeURIComponent(entry.id);
    document.querySelector('#entry-title').textContent = entry.title;
    document.querySelector('#editorial').replaceChildren(drawBody(entry));
  }
  picker.addEventListener('change', () => { location.hash = picker.value; });
  earlier.addEventListener('click', () => { location.hash = events[position - 1].id; });
  later.addEventListener('click', () => { location.hash = events[position + 1].id; });
  window.addEventListener('hashchange', render);
  render();
  document.querySelector('#experience').hidden = false;
  status.hidden = true;

  try {
    const [{ mountWorld }] = await Promise.all([
      import('./world-renderer.js'),
      new Promise((resolve, reject) => {
        const script = make('script');
        script.src = '/phaser.js';
        script.onload = resolve;
        script.onerror = reject;
        document.head.append(script);
      }),
    ]);
    renderer = mountWorld(window.Phaser, document.querySelector('#world-map'), id => {
      if (positions.has(id)) location.hash = id;
    });
    renderMap();
    for (const [id, delta] of [['#zoom-out', -0.25], ['#zoom-in', 0.25]]) {
      const button = document.querySelector(id);
      button.disabled = false;
      button.addEventListener('click', () => renderer.zoom(delta));
    }
    window.addEventListener('pagehide', event => {
      if (!event.persisted) renderer.destroy();
    });
  } catch {
    document.querySelector('#world-map').hidden = true;
    mapStatus.textContent = 'O mapa está indisponível nesta sessão.';
  }
}

initialize().catch(() => {
  status.textContent = 'Não foi possível carregar os eventos.';
});
