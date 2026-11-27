const normalize = value => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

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

export function timelineEvents(baseEntries) {
  const entries = baseEntries.map(entry => ({ ...entry }));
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
  const existing = new Set(entries.map(entry => entry.id));
  entries.push(...inline.filter(entry => !existing.has(entry.id)));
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
    if (!parent || existing.has(supplement.id)) continue;
    const title = supplement.title.split(' - ')[1];
    entries.push({ ...supplement, inline: true, media: parent.media?.filter(item => item.milestone === title) });
  }
  for (const entry of entries) {
    entry.date = dateOf(entry.title);
  }
  return entries.filter(entry => entry.date).sort((a, b) => a.date.year - b.date.year || a.sourceLine - b.sourceLine);
}

export function studyChapterByEvent(entries, dated) {
  const byId = new Map([...entries, ...dated].map(entry => [entry.id, entry]));
  const chapters = new Set(entries.filter(entry => entry.level === 1 && /^\d+\./.test(entry.title)).map(entry => entry.id));
  const result = new Map();
  for (const entry of byId.values()) {
    let ancestor = entry;
    while (ancestor && !chapters.has(ancestor.id)) ancestor = byId.get(ancestor.parent);
    if (ancestor) result.set(entry.id, ancestor.id);
  }
  return result;
}
