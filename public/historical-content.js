import { timelineEvents } from './catalog-events.js';

export const make = (tag, value) => {
  const node = document.createElement(tag);
  if (value) node.textContent = value;
  return node;
};
export function drawBody(entry) {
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

export async function loadHistory() {
  const [response, illustrations, explanations] = await Promise.all([
    fetch('/events.json'),
    fetch('/illustrations.json').then(result => result.ok ? result.json() : {}).catch(() => ({})),
    fetch('/explanations.json').then(result => result.ok ? result.json() : {}).catch(() => ({})),
  ]);
  if (!response.ok) throw new Error('Falha ao carregar eventos.');
  const entries = await response.json();
  const dated = timelineEvents(entries);
  const numbered = entries.filter(entry => entry.level === 1 && /^\d+\./.test(entry.title));
  const studyIds = new Set(numbered.map(entry => entry.id));
  const byId = new Map([...entries, ...dated].map(entry => [entry.id, entry]));
  for (const entry of dated) {
    let ancestor = byId.get(entry.parent);
    while (ancestor && !studyIds.has(ancestor.id)) ancestor = byId.get(ancestor.parent);
    entry.studyChapterId = ancestor?.id;
    entry.lines = explanations[entry.id] ?? entry.lines;
    entry.media = illustrations[entry.id] ?? entry.media?.filter(media => !media.milestone || entry.inline);
  }
  const grouped = new Map(numbered.map(entry => [entry.id, { id: entry.id, label: entry.title.replace(/^\d+\.\s*/, ''), events: [] }]));
  for (const entry of dated) grouped.get(entry.studyChapterId)?.events.push(entry);
  for (const chapter of grouped.values()) {
    if (chapter.events.length) continue;
    const start = entries.findIndex(entry => entry.id === chapter.id);
    const end = entries.findIndex((entry, index) => index > start && entry.level === 1);
    chapter.events = entries.slice(start, end < 0 ? undefined : end)
      .filter(entry => entry.lines.some(line => line.trim()))
      .map(entry => ({ ...entry, title: entry.title.replace(/^\d+\.\s*/, '') }));
  }
  return { dated, studyChapters: [...grouped.values()] };
}
