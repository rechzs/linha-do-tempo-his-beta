import { timelineEvents } from './catalog-events.js';
import { startGame } from './campaign.js';

const status = document.querySelector('#status');
const rail = document.querySelector('#rail');
const chapters = document.querySelector('#chapters');
const caption = document.querySelector('#chapter-caption');
const game = startGame();
const journey = document.querySelector('#journey');
const exploration = document.querySelector('#exploration');
const explored = new Set();
const make = (tag, value) => {
  const node = document.createElement(tag);
  if (value) node.textContent = value;
  return node;
};
const marks = [
  [/\bnascimento\b/i, '★', 'Nascimento'],
  [/\b(morte|falecimento)\b/i, '†', 'Morte'],
  [/\b(guerras?|batalhas?)\b/i, '⚔︎', 'Guerra'],
  [/\b(tratados?|acordos?|pactos?|paz de)\b/i, '§', 'Tratado ou acordo'],
  [/\b(revolu[cç](?:[aã]o|[oõ]es)|revoltas?|rebeli(?:[aã]o|[oõ]es))\b/i, '◇', 'Revolução ou revolta'],
  [/(?:^|\s)(?:leis?\b|constitui[cç](?:[aã]o|[oõ]es)\b|[ée]ditos?\b|ato adicional\b|ai-5\b|magna carta\b|bill of rights\b|habeas corpus act\b|homestead act\b|clt\b)/i, '¶', 'Lei ou norma'],
];
function drawBody(entry) {
  const article = make('article');
  const appendText = (node, value) => {
    for (const part of value.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g)) {
      if (part.startsWith('**') && part.endsWith('**')) node.append(make('strong', part.slice(2, -2)));
      else if (part.startsWith('*') && part.endsWith('*') && part.length > 2) node.append(make('em', part.slice(1, -1)));
      else node.append(part);
    }
    return node;
  };
  let list;
  let table;
  for (const source of entry.lines) {
    const line = source.trim();
    const bullet = /^([-*]|\d+\.)\s+(.+)$/.exec(line);
    if (bullet) {
      table = null;
      const tag = /\d/.test(bullet[1]) ? 'ol' : 'ul';
      if (list?.localName !== tag) {
        list = make(tag);
        article.append(list);
      }
      list.append(appendText(make('li'), bullet[2]));
      continue;
    }
    list = null;
    if (line.startsWith('|') && line.endsWith('|')) {
      const cells = line.slice(1, -1).split('|').map(cell => cell.trim());
      if (cells.every(cell => /^:?-{3,}:?$/.test(cell))) continue;
      const header = !table;
      if (header) {
        const scroller = make('div');
        scroller.className = 'source-table';
        scroller.tabIndex = 0;
        scroller.setAttribute('role', 'region');
        scroller.setAttribute('aria-label', 'Tabela do material de História');
        table = make('table');
        scroller.append(table);
        article.append(scroller);
      }
      const row = header ? table.createTHead().insertRow() : (table.tBodies[0] ?? table.createTBody()).insertRow();
      for (const cell of cells) {
        const element = appendText(make(header ? 'th' : 'td'), cell);
        if (header) element.scope = 'col';
        row.append(element);
      }
      continue;
    }
    table = null;
    if (!line || /^---+$/.test(line)) continue;
    article.append(appendText(make('p'), line));
  }
  for (const media of entry.media ?? []) {
    if (!/^\/media\/[a-z0-9_-]+\.(avif|webp|png|jpe?g)$/.test(media.path)) continue;
    const figure = make('figure');
    const image = make('img');
    image.src = media.path;
    image.alt = media.alt;
    image.loading = 'lazy';
    image.width = media.width;
    image.height = media.height;
    figure.append(image);
    if (media.caption) {
      const caption = make('figcaption', media.caption);
      if (media.credit) caption.append(' · ' + media.credit);
      for (const [label, url] of [['Imagem original', media.sourceUrl], [media.license, media.licenseUrl]]) {
        if (!label || !/^https:\/\//i.test(url ?? '')) continue;
        const link = make('a', label);
        link.href = url;
        caption.append(' · ', link);
      }
      figure.append(caption);
    }
    article.append(figure);
  }
  if (entry.source) {
    const citation = make('a', entry.source.label);
    citation.href = entry.source.url;
    const reference = make('p', 'Fonte complementar · ');
    reference.className = 'meta';
    reference.append(citation);
    article.append(reference);
  }
  return article;
}

async function initialize() {
  const [response, illustrations, explanations] = await Promise.all([
    fetch('/events.json'),
    fetch('/illustrations.json').then(result => result.ok ? result.json() : {}).catch(() => ({})),
    fetch('/explanations.json').then(result => result.ok ? result.json() : {}).catch(() => ({})),
  ]);
  if (!response.ok) throw new Error('Falha ao carregar eventos.');
  const entries = await response.json();
  const dated = timelineEvents(entries);
  for (const entry of dated) {
    entry.lines = explanations[entry.id] ?? entry.lines;
    entry.markIndex = marks.findIndex(([pattern]) => pattern.test(entry.title));
    entry.media = illustrations[entry.id] ?? entry.media?.filter(media => !media.milestone || entry.inline);
  }
  const chapterSize = 8;
  const displayYear = year => {
    const magnitude = Math.abs(year);
    const label = magnitude >= 1000000 ? (magnitude / 1000000).toLocaleString('pt-BR') + ' mi'
      : magnitude.toLocaleString('pt-BR');
    return label + (year < 0 ? ' a.C.' : '');
  };
  const campaign = [];
  for (let start = 0; start < dated.length; start += chapterSize) {
    const events = dated.slice(start, start + chapterSize);
    const first = displayYear(events[0].date.year);
    const last = displayYear(events.at(-1).date.year);
    campaign.push({ events, label: first === last ? first : first + ' → ' + last });
  }
  const challenge = document.querySelector('#challenge');
  const options = document.querySelector('#challenge-options');
  const feedback = document.querySelector('#challenge-feedback');
  const newRound = document.querySelector('#challenge-next');
  const mastered = new Set();
  const wins = new Map();
  let chapterIndex = -1;
  let roundScope = '';
  function deal() {
    const pairs = steps.flatMap((first, index) => steps.slice(index + 1)
      .filter(second => second.date.year !== first.date.year)
      .map(second => ({ first, second, key: first.id + '|' + second.id })));
    const chapterWins = wins.get(chapterIndex) ?? new Set();
    const remaining = pairs.filter(pair => !chapterWins.has(pair.key));
    const target = Math.min(3, pairs.length);
    feedback.textContent = '';
    newRound.hidden = true;
    options.replaceChildren();
    if (!target || !remaining.length) {
      feedback.textContent = target ? 'Todos os pares desta seleção foram resolvidos.' : 'O desafio precisa de dois marcos com anos diferentes.';
      return;
    }
    const { first, second, key } = remaining[Math.floor(Math.random() * remaining.length)];
    const pair = Math.random() < .5 ? [first, second] : [second, first];
    const label = entry => entry.title.slice(entry.date.label.length + 3);
    options.replaceChildren(...pair.map(entry => {
      const answer = make('button', label(entry));
      answer.type = 'button';
      answer.addEventListener('click', () => {
        const correct = entry === first;
        const hadSeal = mastered.has(chapterIndex);
        if (correct) {
          chapterWins.add(key);
          wins.set(chapterIndex, chapterWins);
          const chapterYears = campaign[chapterIndex].events.map(event => event.date.year);
          const chapterPairs = chapterYears.flatMap((year, index) => chapterYears.slice(index + 1).filter(next => next !== year));
          if (chapterWins.size >= Math.min(3, chapterPairs.length)) mastered.add(chapterIndex);
        }
        const earnedSeal = !hadSeal && mastered.has(chapterIndex);
        if (earnedSeal) {
          const current = chapters.querySelector('[aria-current] small');
          if (current) current.textContent += ' · Selo obtido';
        }
        game.signal(earnedSeal ? 'seal' : correct ? 'victory' : 'miss');
        const score = pairs.filter(item => chapterWins.has(item.key)).length;
        feedback.textContent = (correct ? 'Correto. ' : 'O primeiro foi ' + label(first) + '. ') +
          label(first) + ' · ' + first.date.label + ' / ' + label(second) + ' · ' + second.date.label +
          (earnedSeal ? '. Selo do capítulo obtido!' : '. Acertos nesta seleção: ' + score + '.');
        for (const button of options.children) button.disabled = true;
        newRound.hidden = false;
        newRound.focus();
      });
      return answer;
    }));
  }
  challenge.addEventListener('toggle', () => {
    if (challenge.open) {
      if (!options.childElementCount) deal();
      game.signal('start');
    }
  });
  newRound.addEventListener('click', () => {
    deal();
    options.firstElementChild?.focus();
  });
  let steps = [];
  let active = -1;
  const selectedMilestone = document.querySelector('#selected-milestone');
  function selectMilestone(id, sound = 'turn') {
    game.signal(sound);
    const url = new URL(location.href);
    url.hash = id;
    if (url.href !== location.href) history.pushState(null, '', url);
    render();
  }
  chapters.addEventListener('keydown', event => {
    const links = [...chapters.querySelectorAll('a')];
    const index = links.indexOf(event.target);
    if (index < 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const destination = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: links.length - 1 }[event.key];
    if (!Number.isInteger(destination)) return;
    event.preventDefault();
    links[Math.max(0, Math.min(links.length - 1, destination))].focus();
  });
  rail.addEventListener('keydown', event => {
    const index = Number(event.target.closest('a[data-step]')?.dataset.step);
    if (!Number.isInteger(index) || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const target = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: steps.length - 1 }[event.key];
    if (!Number.isInteger(target)) return;
    event.preventDefault();
    const entry = steps[Math.max(0, Math.min(steps.length - 1, target))];
    if (!entry) return;
    selectMilestone(entry.id);
    rail.querySelector('[aria-current]')?.focus({ preventScroll: true });
  });

  function drawRail(id) {
    const requested = campaign.findIndex(chapter => chapter.events.some(entry => entry.id === id));
    chapterIndex = Math.max(0, requested);
    steps = campaign[chapterIndex]?.events ?? [];
    active = Math.max(0, steps.findIndex(entry => entry.id === id));
    const scope = steps.map(entry => entry.id).join('|');
    if (scope !== roundScope) {
      roundScope = scope;
      options.replaceChildren();
      feedback.textContent = '';
      newRound.hidden = true;
      if (challenge.open) deal();
    }
    caption.textContent = 'Capítulo ' + (chapterIndex + 1);
    chapters.replaceChildren(...campaign.map(({ events, label }, index) => {
      const item = make('li');
      const link = make('a');
      link.href = '#' + events[0].id;
      link.append(make('small', 'Capítulo ' + (index + 1) + (mastered.has(index) ? ' · Selo obtido' : '')), make('span', label));
      if (index === chapterIndex) link.setAttribute('aria-current', 'step');
      link.addEventListener('click', event => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        selectMilestone(events[0].id, 'chapter');
        chapters.querySelector('[aria-current]')?.focus({ preventScroll: true });
        window.scrollTo(0, 0);
      });
      item.append(link);
      return item;
    }));
    const currentChapter = chapters.querySelector('[aria-current]');
    if (currentChapter) chapters.scrollLeft += currentChapter.getBoundingClientRect().left - chapters.getBoundingClientRect().left - (chapters.clientWidth - currentChapter.clientWidth) / 2;
    selectedMilestone.replaceChildren();
    const selectedEntry = steps[active];
    if (selectedEntry) {
      const stamp = make('p', selectedEntry.date.label);
      stamp.className = 'event-stamp';
      const title = make('h2', selectedEntry.title.slice(selectedEntry.date.label.length + 3));
      title.tabIndex = -1;
      selectedMilestone.append(stamp, title, drawBody(selectedEntry));
      explored.add(selectedEntry.id);
    }
    journey.hidden = !steps.length;
    const visited = steps.filter(entry => explored.has(entry.id)).length;
    exploration.textContent = visited === steps.length ? 'Percurso concluído · ' + visited + ' marcos explorados' : visited + ' de ' + steps.length + ' marcos explorados';
    rail.replaceChildren(...steps.map((entry, index) => {
      const item = make('li');
      const link = make('a');
      link.href = '#' + entry.id;
      link.dataset.step = index;
      link.addEventListener('click', event => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        selectMilestone(entry.id);
        if (matchMedia('(max-width: 44rem)').matches) {
          selectedMilestone.querySelector('h2')?.focus({ preventScroll: true });
          selectedMilestone.scrollIntoView({ block: 'start' });
        } else {
          rail.querySelector('[aria-current]')?.focus({ preventScroll: true });
        }
      });
      const icon = marks[entry.markIndex]?.[1] ?? '●';
      link.append(make('small', icon + '  ' + entry.date.label), make('span', entry.title.slice(entry.date.label.length + 3)));
      if (explored.has(entry.id)) link.append(make('small', 'Explorado'));
      if (index === active) link.setAttribute('aria-current', 'step');
      item.append(link);
      return item;
    }));

  }

  function render() {
    drawRail(location.hash.slice(1));
  }
  window.addEventListener('hashchange', render);
  window.addEventListener('popstate', render);
  render();
}

initialize().catch(() => {
  status.hidden = false;
  status.textContent = 'Não foi possível carregar a cronologia. Recarregue a página para tentar novamente.';
});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
