import { drawBody, loadHistory, make } from './historical-content.js';

const status = document.querySelector('#status');

async function initialize() {
  const events = await loadHistory();
  const positions = new Map(events.map((event, index) => [event.id, index]));
  const picker = document.querySelector('#event');
  const earlier = document.querySelector('#earlier');
  const later = document.querySelector('#later');
  for (const event of events) {
    const option = make('option', event.title);
    option.value = event.id;
    picker.append(option);
  }

  let position;
  function render() {
    position = positions.get(location.hash.slice(1)) ?? 0;
    const entry = events[position];
    if (!entry) throw new Error('Catálogo vazio.');
    picker.value = entry.id;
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
}

initialize().catch(() => {
  status.textContent = 'Não foi possível carregar os eventos.';
});
