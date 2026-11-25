import { startGame } from './campaign.js';

const timeline = document.querySelector('#timeline');
const query = document.querySelector('#query');
const period = document.querySelector('#period');
const kind = document.querySelector('#kind');
const status = document.querySelector('#status');
const rail = document.querySelector('#rail');
const chapters = document.querySelector('#chapters');
const caption = document.querySelector('#chapter-caption');
const game = startGame();
const journey = document.querySelector('#journey');
const position = document.querySelector('#position');
const previous = document.querySelector('#previous');
const next = document.querySelector('#next');
const exploration = document.querySelector('#exploration');
const explored = new Set();
const normalize = value => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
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
const categories = ['nascimento', 'morte', 'guerra', 'tratado', 'revolucao', 'lei'];
for (const [index, [, icon, label]] of marks.entries()) {
  const option = make('option', icon + ' ' + label);
  option.value = categories[index];
  kind.append(option);
}

function dateOf(title) {
  // Numbered chapter headings remain in the study index, not on the timeline.
  if (/^\d+\.\s/.test(title)) return null;
  const label = title.split(' - ', 1)[0];
  if (label === title) return null;
  const text = normalize(label);
  const century = /^seculos? ([ivxlcdm]+)\b/.exec(text);
  if (century) {
    const values = { i: 1, v: 5, x: 10, l: 50, c: 100, d: 500, m: 1000 };
    const ordinal = numeral => {
      const digits = [...numeral].map(symbol => values[symbol]);
      return digits.reduce((total, value, index) => total + (value < digits[index + 1] ? -value : value), 0);
    };
    const first = ordinal(century[1]);
    const last = ordinal(/^seculos? [ivxlcdm]+\s*[-–—]\s*([ivxlcdm]+)\b/.exec(text)?.[1] ?? century[1]);
    const ancient = /a\.c\./.test(text);
    const year = ancient ? -first * 100 : (first - 1) * 100 + 1;
    const endYear = ancient ? -(last - 1) * 100 - 1 : last * 100;
    return { label, year, endYear: Math.max(year, endYear) };
  }
  const parts = text.split(/[-–—]/, 2);
  const read = (part, sharedEra) => {
    const number = /^(?:c\.\s*)?(\d+(?:[.,]\d+)*)\s*(milhoes|mil)?/.exec(part?.trim() ?? '');
    if (!number) return null;
    const magnitude = number[2]
      ? Number(number[1].replace(',', '.')) * (number[2] === 'mil' ? 1000 : 1000000)
      : Number(number[1].replaceAll('.', ''));
    const ancient = /a\.c\./.test(part) || (!/d\.c\./.test(part) && sharedEra);
    return ancient ? -magnitude : magnitude;
  };
  const ancient = /a\.c\./.test(text) && !/d\.c\./.test(text);
  const year = read(parts[0], ancient);
  if (year === null || !Number.isFinite(year)) return null;
  const end = read(parts[1], ancient);
  return { label, year, endYear: Number.isFinite(end) && end >= year ? end : year };
}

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
    if (media.caption) figure.append(make('figcaption', media.caption));
    article.append(figure);
  }
  const link = make('a', 'Link direto');
  link.href = '#' + entry.id;
  const reference = make('p', entry.source ? 'Fonte complementar · ' : 'Markdown original · linha ' + entry.sourceLine + ' · ');
  reference.className = 'meta';
  if (entry.source) {
    const citation = make('a', entry.source.label);
    citation.href = entry.source.url;
    reference.append(citation, ' · ');
  }
  reference.append(link);
  article.append(reference);
  return article;
}

async function initialize() {
  const response = await fetch('/events.json');
  if (!response.ok) throw new Error('Falha ao carregar eventos.');
  const entries = await response.json();
  const reviewed = [
    ['1820: revoluções liberais', '1820', 'Revoluções liberais na Espanha, em Portugal e em Nápoles'],
    ['independência grega iniciou-se em 1821', '1821', 'Início da luta pela independência grega'],
    ['1830: Revolução de Julho', '1830', 'Revolução de Julho na França'],
    ['18 do Forte (1922)', '1922', 'Revolta dos 18 do Forte'],
    ['Revolta Paulista (1924)', '1924', 'Revolta Paulista'],
    ['**Muro de Berlim** foi erguido em 1961', '1961', 'Construção do Muro de Berlim'],
    ['Sputnik soviético (1957)', '1957', 'Lançamento do Sputnik'],
    ['voo de Yuri Gagarin (1961)', '1961', 'Voo espacial de Yuri Gagarin'],
    ['chegada norte-americana à Lua (1969)', '1969', 'Chegada norte-americana à Lua'],
    ['Revoltas na Hungria (1956)', '1956', 'Revolta na Hungria'],
    ['Primavera de Praga (1968)', '1968', 'Primavera de Praga'],
    ['invasão soviética do Afeganistão (1979)', '1979', 'Invasão soviética do Afeganistão'],
    ['Crises do petróleo de 1973 e 1979', '1973', 'Primeira crise do petróleo'],
    ['Crises do petróleo de 1973 e 1979', '1979', 'Segunda crise do petróleo'],
    ['tomou Constantinopla em 1453', '1453', 'Tomada de Constantinopla pelos otomanos'],
    ['Colombo chegou às Antilhas em 1492', '1492', 'Chegada de Colombo às Antilhas'],
    ['primeira circum-navegação (1519-1522)', '1519-1522', 'Primeira circum-navegação'],
    ['**Revolta da Vacina** (Rio, 1904)', '1904', 'Revolta da Vacina'],
    ['Estados Unidos entraram em 1917', '1917', 'Entrada dos Estados Unidos na Primeira Guerra Mundial'],
    ['Brasil declarou guerra à Alemanha em 1917', '1917', 'Entrada do Brasil na Primeira Guerra Mundial'],
    ['Vargas foi deposto em 1945', '1945', 'Deposição de Getúlio Vargas no fim do Estado Novo'],
    ['**PCB:** legalizado em 1945', '1945', 'Legalização do Partido Comunista Brasileiro'],
    ['A morte de D. Sebastião em Alcácer-Quibir (1578)', '1578', 'Morte de D. Sebastião em Alcácer-Quibir'],
    ['Zumbi morreu em 1695', '1695', 'Morte de Zumbi dos Palmares'],
    ['Carlos I, executado em 1649', '1649', 'Morte de Carlos I após a Guerra Civil Inglesa'],
    ['Luís XVI foi executado em 1793', '1793', 'Morte de Luís XVI durante a Revolução Francesa'],
    ['Tiradentes foi executado em 1792', '1792', 'Morte de Tiradentes'],
    ['morte de Lenin (1924)', '1924', 'Morte de Lenin'],
    ['Vargas suicidou-se em 24 de agosto de 1954', '1954', 'Morte de Getúlio Vargas'],
    ['Tancredo Neves foi eleito indiretamente em 1985, mas morreu antes da posse', '1985', 'Morte de Tancredo Neves antes da posse'],
    ['**Guerra do Peloponeso** (431-404 a.C.)', '431-404 a.C.', 'Guerra do Peloponeso'],
    ['fundação de Roma em 753 a.C.', 'c. 753 a.C.', 'Fundação tradicional de Roma'],
    ['Cartago (264-146 a.C.)', '264-146 a.C.', 'Guerras Púnicas'],
    ['**Édito de Milão** (313, Constantino)', '313', 'Édito de Milão'],
    ['**Édito de Tessalônica** (380, Teodósio)', '380', 'Édito de Tessalônica'],
    ['Em 395, o império foi dividido administrativamente', '395', 'Divisão administrativa do Império Romano'],
    ['Em 476, Odoacro depôs', '476', 'Deposição do último imperador romano do Ocidente'],
    ['Batalha de Poitiers/Tours (732)', '732', 'Batalha de Poitiers'],
    ['Carlos Magno foi coroado imperador em 800', '800', 'Coroação imperial de Carlos Magno'],
    ['Tratado de Verdun (843)', '843', 'Tratado de Verdun'],
    ['Concordata de Worms (1122)', '1122', 'Concordata de Worms'],
    ['A Quarta Cruzada saqueou Constantinopla em 1204', '1204', 'Saque de Constantinopla pela Quarta Cruzada'],
    ['**Peste Negra** (a partir de 1347)', '1347 em diante', 'Peste Negra na Europa'],
    ['Em 1492, os Reis Católicos conquistaram Granada', '1492', 'Conquista de Granada'],
    ['Pernambuco e áreas vizinhas ficaram sob domínio neerlandês de 1630 a 1654', '1630-1654', 'Domínio neerlandês em Pernambuco'],
    ['A **Restauração** de 1640 levou a dinastia de Bragança', '1640', 'Restauração da independência portuguesa sob os Bragança'],
    ['Luís XIV revogou-o em 1685', '1685', 'Revogação do Édito de Nantes'],
    ['Palmares foi destruído em 1694', '1694', 'Destruição de Palmares'],
    ['Expulsou jesuítas em 1759', '1759', 'Expulsão dos jesuítas sob Pombal'],
    ['A capital colonial foi transferida de Salvador para o Rio de Janeiro em 1763', '1763', 'Transferência da capital colonial para o Rio de Janeiro'],
    ['Constituição de 1787 instituiu federação', '1787', 'Constituição dos Estados Unidos'],
    ['**Queda da Bastilha** (14 de julho de 1789)', '1789', 'Queda da Bastilha'],
    ['Constituição de 1791 criou monarquia constitucional', '1791', 'Constituição francesa de 1791'],
    ['Em 1792, a República foi proclamada', '1792', 'Proclamação da Primeira República Francesa'],
    ['Jean-Jacques Dessalines proclamou independência do Haiti em 1804', '1804', 'Proclamação da independência do Haiti'],
    ['A França reconheceu a independência em 1825 mediante indenização ruinosa', '1825', 'Reconhecimento francês da independência haitiana'],
    ['Hidalgo lançou o Grito de Dolores (1810)', '1810', 'Grito de Dolores'],
    ['foi dissolvida na **Noite da Agonia**', '1823', 'Noite da Agonia'],
    ['Portugal reconheceu a independência em 1825', '1825', 'Reconhecimento português da independência do Brasil'],
    ['Em 15 de novembro de 1889, militares liderados por Deodoro', '1889', 'Proclamação da República no Brasil'],
    ['Em 1921, a **NEP** reintroduziu', '1921', 'Adoção da Nova Política Econômica'],
    ['A **URSS** foi criada em 1922', '1922', 'Criação da União Soviética'],
    ['**New Deal** de Franklin Roosevelt (a partir de 1933)', '1933 em diante', 'New Deal de Franklin Roosevelt'],
    ['Código Eleitoral de 1932 criou voto secreto', '1932', 'Código Eleitoral e reconhecimento do voto feminino no Brasil'],
    ['Levantes comunistas de 1935', '1935', 'Levantes comunistas de 1935 no Brasil'],
    ['Alemanha invadiu Polônia em 1º de setembro de 1939', '1939', 'Invasão alemã da Polônia'],
    ['Em 1941, Alemanha atacou URSS na **Operação Barbarossa**', '1941', 'Operação Barbarossa'],
    ['Japão atacou Pearl Harbor e EUA entraram', '1941', 'Ataque a Pearl Harbor e entrada dos EUA na Segunda Guerra'],
    ['Alemanha rendeu-se em maio de 1945', '1945', 'Rendição alemã na Segunda Guerra Mundial'],
    ['EUA lançaram bombas atômicas sobre Hiroshima e Nagasaki', '1945', 'Bombardeios atômicos de Hiroshima e Nagasaki'],
    ['navios brasileiros levaram à declaração de guerra em 1942', '1942', 'Entrada do Brasil na Segunda Guerra Mundial'],
    ['Índia tornou-se independente em 1947', '1947', 'Independência da Índia e Partição'],
    ['Israel declarou independência em 1948', '1948', 'Declaração de independência de Israel e Nakba'],
    ['invasão da Baía dos Porcos fracassou em 1961', '1961', 'Invasão da Baía dos Porcos'],
    ['foi derrubado em 11 de setembro de 1973', '1973', 'Golpe de Estado contra Salvador Allende no Chile'],
    ['Acordos de Paris (1973) retiraram tropas', '1973', 'Acordos de Paris sobre o Vietnã'],
    ['Saigon caiu em 1975', '1975', 'Queda de Saigon'],
    ['Frente Sandinista derrubou Somoza em 1979', '1979', 'Vitória da Revolução Sandinista'],
  ];
  const inline = [];
  const movements = new Map([
    ['Confederação dos Tamoios', 'Confederação dos Tamoios'],
    ['Cabanagem', 'Revolta da Cabanagem'],
    ['Malês', 'Revolta dos Malês'],
    ['Farroupilha', 'Revolução Farroupilha'],
    ['Sabinada', 'Revolta da Sabinada'],
    ['Balaiada', 'Revolta da Balaiada'],
    ['Praieira', 'Revolução Praieira'],
    ['Canudos', 'Guerra de Canudos'],
    ['Contestado', 'Guerra do Contestado'],
    ['Constitucionalista', 'Revolução Constitucionalista'],
  ]);
  for (const entry of entries) {
    for (const [index, line] of entry.lines.entries()) {
      if (entry.id.startsWith('15-revoltas-guerras-') && line.startsWith('|')) {
        const [, name, datePlace, cause, outcome] = line.split('|').map(cell => cell.trim());
        const date = /^\d{4}(?:-\d{4})?/.exec(datePlace)?.[0];
        const title = movements.get(name);
        if (date && title) {
          inline.push({
            id: entry.id + '-quadro-' + (index + 1), parent: entry.id,
            title: date + ' - ' + title, sourceLine: entry.sourceLine + index + 1, inline: true,
            lines: ['**Data e local:** ' + datePlace, '**Base e motivo:** ' + cause, '**Projeto ou resultado:** ' + outcome],
          });
        }
      }
      if (!/^\s*[-*] /.test(line)) continue;
      const pattern = /\*\*([^*]+?)\s*\((\d{3,4}(?:[-–]\d{3,4})?)\):?\*\*|\*\*([^*]+?)\*\*\s*\((\d{3,4}(?:[-–]\d{3,4})?)\)/g;
      for (const [ordinal, match] of [...line.matchAll(pattern)].entries()) {
        inline.push({
          id: entry.id + '-marco-' + (index + 1) + '-' + (ordinal + 1),
          parent: entry.id,
          title: (match[2] ?? match[4]) + ' - ' + (match[1] ?? match[3]).trim(),
          sourceLine: entry.sourceLine + index + 1,
          lines: [line],
          inline: true,
        });
      }
      for (const [ordinal, [needle, date, title]] of reviewed.entries()) {
        if (!line.includes(needle)) continue;
        inline.push({
          id: entry.id + '-referencia-' + (index + 1) + '-' + (ordinal + 1),
          parent: entry.id, title: date + ' - ' + title,
          sourceLine: entry.sourceLine + index + 1, lines: [line], inline: true,
          media: entry.media?.filter(item => item.milestone === title),
        });
      }
    }
  }
  entries.push(...inline);
  const supplements = [
    {
      id: 'nascimento-getulio-vargas', parent: '12-1951-1954-segundo-governo-vargas',
      title: '1882 - Nascimento de Getúlio Vargas',
      lines: ['Getúlio Vargas nasceu em São Borja, no Rio Grande do Sul, em 19 de abril de 1882.'],
      source: { label: 'FGV CPDOC', url: 'https://cpdoc.fgv.br/biografias/getulio-vargas' },
    },
    {
      id: 'nascimento-neil-armstrong', parent: '11-1945-1991-guerra-fria',
      title: '1930 - Nascimento de Neil Armstrong',
      lines: ['Neil Armstrong nasceu em Wapakoneta, Ohio, em 5 de agosto de 1930. Ele comandou a missão Apollo 11.'],
      source: { label: 'NASA · material de imprensa da Apollo 11', url: 'https://www.nasa.gov/wp-content/uploads/static/history/afj/ap11fj/pdf/a11-press-kit2.pdf' },
    },
    {
      id: 'marcha-sufragio-washington-1913', parent: '9-1930-1934-governo-provisorio',
      title: '1913 - Marcha pelo sufrágio feminino em Washington',
      lines: ['Em 1913, uma marcha pelo direito de voto das mulheres percorreu a Avenida Pensilvânia, em Washington, D.C. O registro permite comparar a mobilização sufragista nos Estados Unidos com a trajetória brasileira, abordada na seção sobre o Código Eleitoral de 1932.'],
      source: { label: 'Library of Congress · LCCN 2013648100', url: 'https://www.loc.gov/item/2013648100/' },
    },
  ];
  for (const supplement of supplements) {
    const parent = entries.find(entry => entry.id === supplement.parent);
    if (!parent) continue;
    const title = supplement.title.split(' - ')[1];
    entries.push({ ...supplement, inline: true, media: parent.media?.filter(item => item.milestone === title) });
  }
  const roots = [];
  const byId = new Map();
  for (const entry of entries) {
    const parent = byId.get(entry.parent);
    entry.root = parent?.root ?? entry.id;
    entry.children = [];
    entry.date = dateOf(entry.title);
    entry.markIndex = entry.date ? marks.findIndex(([pattern]) => pattern.test(entry.title)) : -1;
    entry.kind = categories[entry.markIndex];
    entry.matchText = normalize(entry.title + ' ' + entry.lines.join(' '));
    byId.set(entry.id, entry);
    if (parent) parent.children.push(entry);
    else {
      roots.push(entry);
      const option = make('option', entry.title);
      option.value = entry.id;
      period.append(option);
    }
  }
  const dated = entries.filter(entry => entry.date).sort((a, b) => a.date.year - b.date.year || a.sourceLine - b.sourceLine);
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
  let available = [];
  let active = -1;
  const selectedMilestone = document.querySelector('#selected-milestone');
  function selectMilestone(id, sound = 'turn') {
    game.signal(sound);
    const url = new URL(location.href);
    url.hash = id;
    if (url.href !== location.href) history.pushState(null, '', url);
    render();
  }
  const go = offset => {
    const target = steps[active < 0 ? 0 : active + offset];
    if (target) selectMilestone(target.id);
  };
  const jumpYear = document.querySelector('#jump-year');
  const jumpResult = document.querySelector('#jump-result');
  jumpYear.addEventListener('input', () => { jumpResult.textContent = ''; });
  document.querySelector('#year-jump').addEventListener('submit', event => {
    event.preventDefault();
    const year = Number(jumpYear.value);
    if (!Number.isSafeInteger(year) || year === 0 || !available.length) return;
    const distance = date => Math.max(date.year - year, year - date.endYear, 0);
    const span = date => date.endYear - date.year;
    const match = available.reduce((closest, candidate) => {
      const delta = distance(candidate.date) - distance(closest.date);
      if (delta === 0 && distance(candidate.date) === 0) {
        return span(candidate.date) < span(closest.date) ? candidate : closest;
      }
      return delta < 0 ? candidate : closest;
    });
    selectMilestone(match.id);
    jumpResult.textContent = (distance(match.date) === 0 ? 'Marco selecionado' : 'Marco visível mais próximo') + ' · ' + match.title;
  });
  previous.addEventListener('click', () => go(-1));
  next.addEventListener('click', () => go(1));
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

  function drawRail(visible, id) {
    available = dated.filter(entry => visible.has(entry.id) && (!kind.value || entry.kind === kind.value || entry.id === id));
    const allowed = new Set(available);
    const candidates = campaign.map(chapter => chapter.events.filter(entry => allowed.has(entry)));
    const requested = candidates.findIndex(events => events.some(entry => entry.id === id));
    chapterIndex = requested < 0 ? candidates.findIndex(events => events.length) : requested;
    steps = candidates[chapterIndex] ?? [];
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
    chapters.replaceChildren(...candidates.flatMap((events, index) => {
      if (!events.length) return [];
      const item = make('li');
      const link = make('a');
      link.href = '#' + events[0].id;
      link.append(make('small', 'Capítulo ' + (index + 1) + (mastered.has(index) ? ' · Selo obtido' : '')), make('span', campaign[index].label));
      if (index === chapterIndex) link.setAttribute('aria-current', 'step');
      link.addEventListener('click', event => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        selectMilestone(events[0].id, 'chapter');
        chapters.querySelector('[aria-current]')?.focus({ preventScroll: true });
        window.scrollTo(0, 0);
      });
      item.append(link);
      return [item];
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
    previous.disabled = active <= 0;
    next.disabled = active === steps.length - 1;
    position.textContent = active < 0 ? steps.length + ' marcos datados' : (active + 1) + ' de ' + steps.length;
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

  function entryView(entry, visible, expanded) {
    const node = make('details');
    node.id = entry.id;
    const match = marks[entry.markIndex];
    const summary = make('summary', (match ? match[1] + ' ' : '') + entry.title);
    if (match) summary.setAttribute('aria-label', match[2] + ' · ' + entry.title);
    node.append(summary);
    const branch = make('div');
    node.append(branch);
    const mount = () => {
      if (!node.open || branch.hasChildNodes()) return;
      branch.append(drawBody(entry));
      for (const child of entry.children.filter(item => visible.has(item.id))) {
        branch.append(entryView(child, visible, expanded));
      }
    };
    node.addEventListener('toggle', mount);
    node.open = expanded.has(entry.id);
    mount();
    return node;
  }

  function render() {
    jumpResult.textContent = '';
    const words = normalize(query.value.trim()).split(/\s+/).filter(Boolean);
    const id = location.hash.slice(1);
    const visible = new Set();
    const expanded = new Set();
    let count = 0;
    for (const entry of entries) {
      if (period.value && period.value !== entry.root) continue;
      if (kind.value && (!entry.date || entry.kind !== kind.value)) continue;
      if (!words.every(word => entry.matchText.includes(word))) continue;
      if (!entry.inline) count++;
      visible.add(entry.id);
      for (let parent = byId.get(entry.parent); parent; parent = byId.get(parent.parent)) {
        visible.add(parent.id);
        if (words.length) expanded.add(parent.id);
      }
    }
    for (let linked = byId.get(id); linked; linked = byId.get(linked.parent)) {
      visible.add(linked.id);
      expanded.add(linked.id);
    }
    timeline.replaceChildren(...roots.filter(entry => visible.has(entry.id)).map(entry => entryView(entry, visible, expanded)));
    drawRail(visible, id);
    status.textContent = kind.value && visible.size ? 'Confira os marcos do tipo selecionado no eixo.'
      : count ? count.toLocaleString('pt-BR') + (count === 1 ? ' seção' : ' seções')
      : visible.size ? 'Marcos encontrados no texto das seções.' : 'Nenhum resultado para esses filtros.';
  }
  const restoreFilters = () => {
    const params = new URL(location.href).searchParams;
    query.value = params.get('q') ?? '';
    period.value = params.get('periodo') ?? '';
    kind.value = params.get('tipo') ?? '';
    if (!period.value) period.selectedIndex = 0;
    if (!kind.value) kind.selectedIndex = 0;
  };
  const filter = event => {
    const url = new URL(location.href);
    for (const [key, value] of [['q', query.value], ['periodo', period.value], ['tipo', kind.value]]) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    url.hash = '';
    if (url.href !== location.href) {
      if (event.type === 'change') history.pushState(null, '', url);
      else history.replaceState(null, '', url);
    }
    render();
  };
  const reveal = () => {
    restoreFilters();
    render();
    const linked = byId.get(location.hash.slice(1));
    if (linked && !linked.date) timeline.closest('details').open = true;
  };
  query.addEventListener('input', filter);
  period.addEventListener('change', filter);
  kind.addEventListener('change', filter);
  window.addEventListener('hashchange', reveal);
  window.addEventListener('popstate', reveal);
  reveal();
}

initialize().catch(() => {
  status.textContent = 'Não foi possível carregar a cronologia. Recarregue a página para tentar novamente.';
});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
