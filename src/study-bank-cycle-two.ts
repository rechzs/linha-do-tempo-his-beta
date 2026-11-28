import type { Objective } from './study-bank.js';

export const cycleTwoBank = {
  '6-ouro-iluminismo-revolucao-industrial-e-revolucoes-atlanticas': [
    {
      id: 'ouro-derrama-termo', eventIds: ['6-1693-c-1760-ciclo-do-ouro-no-brasil'],
      difficulty: 'easy', skill: 'identification',
      questions: [{
        id: 'ouro-derrama-termo-01', version: 1, format: 'short',
        prompt: 'Que nome se dava à cobrança forçada destinada a completar a meta de arrecadação de ouro em Minas Gerais?',
        answer: 'derrama',
        alternatives: [],
        explanation: 'A derrama servia para completar a arrecadação quando a meta não era atingida. A ameaça da cobrança ajudou a mobilizar os inconfidentes.',
      }],
    },
    {
      id: 'boston-protesto', eventIds: ['6-1775-1783-independencia-dos-estados-unidos'],
      difficulty: 'medium', skill: 'causality',
      questions: [{
        id: 'boston-protesto-01', version: 1, format: 'choice',
        prompt: 'Após o protesto contra a Lei do Chá em Boston, qual reação de Londres agravou o conflito nas Treze Colônias?',
        options: [
          'Reconheceu de imediato a independência das Treze Colônias.',
          'Deu às assembleias coloniais a decisão sobre os impostos britânicos.',
          'Adotou medidas punitivas, entre elas o fechamento do porto de Boston.',
        ],
        answer: 2,
        explanation: 'As autoridades britânicas responderam ao protesto com medidas coercitivas, conhecidas nas colônias como Leis Intoleráveis. Entre elas estava o fechamento do porto de Boston.',
      }],
    },
    {
      id: 'independencia-americana-aliancas', eventIds: ['6-1775-1783-independencia-dos-estados-unidos'],
      difficulty: 'medium', skill: 'causality',
      questions: [{
        id: 'independencia-americana-aliancas-01', version: 1, format: 'choice',
        prompt: 'Como a participação francesa alterou o equilíbrio militar na guerra de independência das Treze Colônias?',
        options: [
          'A França colaborou com os insurgentes, e sua ajuda militar contribuiu para a vitória em Yorktown.',
          'A França aliou-se à Grã-Bretanha para defender o monopólio colonial britânico.',
          'A França reconheceu a independência após a guerra, sem participar do conflito.',
        ],
        answer: 0,
        explanation: 'A França tornou-se aliada dos insurgentes. Tropas e navios franceses ajudaram a cercar as forças britânicas em Yorktown, em 1781.',
      }],
    },
    {
      id: 'independencia-americana-cronologia', eventIds: ['6-1775-1783-independencia-dos-estados-unidos'],
      difficulty: 'medium', skill: 'chronology',
      questions: [{
        id: 'independencia-americana-cronologia-01', version: 1, format: 'chronology',
        prompt: 'Ordene o protesto contra a política britânica do chá, a Declaração de Independência, o Tratado de Paris e a Constituição federal.',
        options: [
          'Constituição federal dos Estados Unidos',
          'Festa do Chá de Boston',
          'Tratado de Paris',
          'Declaração de Independência',
        ],
        answer: [1, 3, 2, 0],
        explanation: 'Festa do Chá de Boston (1773), Declaração de Independência (1776), Tratado de Paris (1783), Constituição (1787). A ruptura foi declarada durante a guerra e o reconhecimento britânico precedeu a Constituição federal.',
      }],
    },
    {
      id: 'inconfidencia-fracasso', eventIds: ['6-1789-inconfidencia-mineira'],
      difficulty: 'medium', skill: 'causality',
      questions: [{
        id: 'inconfidencia-fracasso-01', version: 1, format: 'choice',
        prompt: 'Antes de o levante acontecer, as autoridades receberam denúncias. Que dificuldade interna já limitava a capacidade de ação dos inconfidentes mineiros?',
        options: [
          'A perda do apoio das tropas que já haviam derrotado as autoridades coloniais.',
          'A falta de coesão entre os conspiradores e a fragilidade da organização.',
          'O isolamento da revolta após anos de governo republicano em Minas Gerais.',
        ],
        answer: 1,
        explanation: 'A coordenação precária e as divergências entre os conspiradores dificultaram a ação conjunta. As denúncias permitiram que as autoridades agissem antes do levante.',
      }],
    },
    {
      id: 'bahia-haiti-ruptura-abolicao',
      eventIds: ['6-1798-conjuracao-baiana-revolta-dos-alfaiates', '6-1791-1804-1825-revolucao-haitiana'],
      difficulty: 'medium', skill: 'comparison',
      questions: [{
        id: 'bahia-haiti-ruptura-abolicao-01', version: 1, format: 'choice',
        prompt: 'Ao comparar a Conjuração Baiana e a Revolução Haitiana, como se distinguem os resultados das mobilizações?',
        options: [
          'A conspiração foi reprimida na Bahia. Em Saint-Domingue, a revolução derrubou o domínio colonial e levou à independência do Haiti.',
          'A conspiração formou um governo independente na Bahia. Em Saint-Domingue, a França manteve seu domínio após a revolução.',
          'A Bahia e Saint-Domingue conquistaram independência por meio de acordos dirigidos pelos grandes proprietários.',
        ],
        answer: 0,
        explanation: 'Os dois movimentos colocaram em questão hierarquias de sociedades escravistas. Na Bahia, houve repressão e execução de participantes em 1799. Em Saint-Domingue, a ação de pessoas escravizadas e libertas foi central na revolução que resultou na independência do Haiti em 1804.',
      }],
    },
    {
      id: 'haiti-organizacao-entre-plantacoes', eventIds: ['6-1791-1804-1825-revolucao-haitiana'],
      difficulty: 'hard', skill: 'interpretation',
      questions: [{
        id: 'haiti-organizacao-entre-plantacoes-01', version: 1, format: 'choice',
        prompt: 'Que mecanismo ajuda a explicar a passagem de iniciativas locais à ação organizada?',
        options: [
          'Autoridades coloniais organizavam as reuniões em nome dos proprietários.',
          'Os encontros criavam redes de comunicação capazes de coordenar ações.',
          'A insurreição só pôde começar depois do reconhecimento francês da independência.',
        ],
        answer: 1,
        excerpt: {
          paragraphs: ['Durante a escravidão em Saint-Domingue, reuniões noturnas e encontros religiosos ajudavam a circular notícias entre plantações.'],
          attribution: 'Adaptação de C. L. R. James · PV História L2, Frente 2, p. 195, exercício 13',
        },
        explanation: 'A circulação de informação criou oportunidades de organização entre pessoas separadas pelo sistema de plantações.',
      }],
    },
  ],
  '7-independencias-americanas-e-brasil-monarquico': [
    {
      id: 'farroupilha-charque-revolta', eventIds: ['7-1831-1840-periodo-regencial'],
      difficulty: 'easy', skill: 'identification',
      questions: [{
        id: 'farroupilha-charque-revolta-01', version: 1, format: 'choice',
        prompt: 'Em qual revolta iniciada na Regência os produtores locais de charque estiveram entre os grupos em conflito com o governo imperial?',
        options: ['Cabanagem.', 'Sabinada.', 'Farroupilha.'],
        answer: 2,
        explanation: 'A disputa por tributos e proteção diante da concorrência do charque platino foi um dos fatores da Farroupilha. A revolta começou no Rio Grande do Sul em 1835 e terminou em 1845, já no Segundo Reinado.',
      }],
    },
    {
      id: 'cabanagem-participacao-e-estado', eventIds: ['7-1831-1840-periodo-regencial'],
      difficulty: 'medium', skill: 'causality',
      questions: [{
        id: 'cabanagem-participacao-e-estado-01', version: 1, format: 'choice',
        prompt: 'O que a tomada do governo do Grão-Pará pelos cabanos e a repressão imperial revelam sobre a formação do Estado brasileiro?',
        options: [
          'O conflito expôs disputas sobre o poder provincial e os limites da participação política de grupos populares.',
          'O conflito foi resolvido com a incorporação estável dos cabanos ao governo imperial.',
          'A revolta transformou o Grão-Pará em uma república reconhecida pelo Parlamento imperial.',
        ],
        answer: 0,
        explanation: 'A Cabanagem mobilizou indígenas, negros e outros grupos populares, ao lado de lideranças locais. A tomada de Belém e a repressão imperial mostram que a consolidação do Estado envolveu disputa política, exclusão e violência.',
      }],
    },
    {
      id: 'regencia-discurso-e-ordem', eventIds: ['7-1831-1840-periodo-regencial'],
      difficulty: 'hard', skill: 'interpretation',
      questions: [{
        id: 'regencia-discurso-e-ordem-01', version: 1, format: 'choice',
        prompt: 'Que uso da palavra “desordem” o argumento do historiador ajuda a identificar?',
        options: [
          'Um termo usado pelos revoltosos para defender a manutenção do controle político das elites.',
          'Uma maneira de desqualificar contestações e justificar o reforço da autoridade e da repressão.',
          'Um nome jurídico para os poderes concedidos às assembleias pelo Ato Adicional.',
        ],
        answer: 1,
        explanation: 'A descrição das revoltas como desordem expressava a perspectiva de setores dirigentes interessados em legitimar o exercício do poder. Estudar os grupos rebelados permite reconhecer seus interesses e sua ação política.',
        excerpt: {
          paragraphs: ['Na interpretação de Marco Morel, setores dirigentes descreveram as Regências como um tempo de desordem enquanto disputavam como organizar o poder. Outra leitura toma as rebeliões como evidência de conflitos, resistências e opressões.'],
          attribution: 'Adaptação de Marco Morel · PV História L2, Frente 1, p. 70, exercício 8',
        },
      }],
    },
    {
      id: 'joanino-portos-medida', eventIds: ['7-1808-1821-governo-joanino-no-brasil'],
      difficulty: 'easy', skill: 'identification',
      questions: [{
        id: 'joanino-portos-medida-01', version: 1, format: 'choice',
        prompt: 'Que medida de 1808 permitiu a entrada de navios mercantes de nações amigas nos portos do Brasil?',
        options: [
          'Abertura dos Portos.',
          'Lei de Terras.',
          'Abolição do tráfico atlântico.',
        ],
        answer: 0,
        explanation: 'O decreto de D. João encerrou a exclusividade comercial metropolitana nesse âmbito.',
      }],
    },
    {
      id: 'comuna-contexto', eventIds: ['7-1871-comuna-de-paris'],
      difficulty: 'medium', skill: 'causality',
      questions: [{
        id: 'comuna-contexto-01', version: 1, format: 'choice',
        prompt: 'Que conjuntura favoreceu a formação da Comuna de Paris em 1871?',
        options: [
          'A vitória francesa na Guerra Franco-Prussiana e a pacificação da capital.',
          'A derrota francesa na guerra e o confronto entre o governo e setores armados da capital.',
          'A decisão do governo de Versalhes de transferir voluntariamente seus poderes à Guarda Nacional.',
        ],
        answer: 1,
        explanation: 'A derrota militar e o cerco de Paris agravaram a crise. A disputa entre o governo e setores mobilizados da capital levou à insurreição e à eleição do conselho comunal.',
      }],
    },
    {
      id: 'comuna-desfecho', eventIds: ['7-1871-comuna-de-paris'],
      difficulty: 'easy', skill: 'identification',
      questions: [{
        id: 'comuna-desfecho-01', version: 1, format: 'choice',
        prompt: 'Que episódio encerrou a experiência da Comuna de Paris?',
        options: [
          'A reconquista da capital pelas forças de Versalhes na Semana Sangrenta.',
          'Um acordo que manteve o conselho comunal como governo nacional.',
          'A proclamação do Império Alemão no Palácio de Versalhes.',
        ],
        answer: 0,
        explanation: 'As forças do governo instalado em Versalhes retomaram Paris em maio de 1871. A repressão da Semana Sangrenta incluiu execuções e prisões.',
      }],
    },
    {
      id: 'eusebio-queiros-efeito', eventIds: ['7-1850-fim-do-trafico-atlantico'],
      difficulty: 'medium', skill: 'causality',
      questions: [{
        id: 'eusebio-queiros-efeito-01', version: 1, format: 'choice',
        prompt: 'Após a repressão ao tráfico atlântico para o Brasil, como os fazendeiros puderam continuar adquirindo pessoas escravizadas?',
        options: [
          'Pela reabertura do tráfico determinada pela própria lei.',
          'Pela manutenção de um mercado interno de pessoas escravizadas.',
          'Pela transformação imediata de todo o trabalho em assalariado.',
        ],
        answer: 1,
        explanation: 'A lei de 1850 reprimiu o tráfico transatlântico para o país. A escravidão e o tráfico interno persistiram.',
      }],
    },
    {
      id: 'constituicao-1824-centralizacao', eventIds: ['7-1823-1824-constituinte-e-constituicao'],
      difficulty: 'hard', skill: 'interpretation',
      questions: [{
        id: 'constituicao-1824-centralizacao-01', version: 1, format: 'choice',
        prompt: 'Um parlamentar argumenta que a existência de uma Câmara eleita bastava para impedir a concentração de poder no imperador. Qual característica constitucional enfraquece o argumento?',
        options: [
          'A previsão de mandato vitalício para todos os deputados.',
          'A eleição popular direta do chefe do Executivo.',
          'A atribuição exclusiva do Poder Moderador ao imperador, com capacidade de intervir nos demais poderes.',
        ],
        answer: 2,
        explanation: 'O Poder Moderador permitia, entre outras atribuições, dissolver a Câmara dos Deputados e convocar outra.',
      }],
    },
  ],
  '8-republica-no-brasil-paz-armada-e-primeira-guerra': [
    {
      id: 'coronelismo-controle-eleitoral', eventIds: ['8-1894-1930-republica-oligarquica'],
      difficulty: 'easy', skill: 'identification',
      questions: [{
        id: 'coronelismo-controle-eleitoral-01', version: 1, format: 'short',
        prompt: 'Que expressão designa o controle coercitivo do voto pelos chefes locais na Primeira República?',
        answer: 'voto de cabresto',
        alternatives: [],
        explanation: 'O voto aberto facilitava o controle com base em dependência, pressão e fraude.',
      }],
    },
    {
      id: 'belgica-entrada-britanica', eventIds: ['8-1914-1918-primeira-guerra-mundial'],
      difficulty: 'medium', skill: 'causality',
      questions: [{
        id: 'belgica-entrada-britanica-01', version: 1, format: 'choice',
        prompt: 'Que acontecimento de 1914 foi decisivo para a entrada da Grã-Bretanha na Primeira Guerra?',
        options: [
          'O início da revolução bolchevique.',
          'A invasão da Bélgica neutra pela Alemanha.',
          'A assinatura do armistício de novembro de 1918.',
        ],
        answer: 1,
        explanation: 'A invasão violou a neutralidade belga e pesou diretamente na decisão britânica. O atentado de Sarajevo abriu a crise diplomática anterior.',
      }],
    },
    {
      id: 'mayer-continuidades-1914', eventIds: ['8-1870-1914-paz-armada'],
      difficulty: 'hard', skill: 'interpretation',
      questions: [{
        id: 'mayer-continuidades-1914-01', version: 1, format: 'choice',
        prompt: 'Que leitura da Europa às vésperas da guerra se sustenta pelo trecho?',
        options: [
          'O crescimento capitalista eliminou o peso político das elites aristocráticas.',
          'A permanência de antigas hierarquias tornou irrelevantes as rivalidades externas.',
          'Mudanças econômicas coexistiam com continuidades sociais, e fatores internos também ajudam a interpretar as decisões de política externa.',
        ],
        answer: 2,
        excerpt: {
          paragraphs: ['O crescimento capitalista europeu conviveu com elites e hierarquias herdeiras do Antigo Regime, e dirigentes passaram também a buscar objetivos internos por meio de conflitos externos.'],
          attribution: 'Adaptação de Arno J. Mayer · PV História L3, Frente 2, p. 141, texto complementar',
        },
        explanation: 'Mayer usa a permanência de estruturas sociais e os objetivos domésticos dos governos para ampliar a explicação das tensões.',
      }],
    },
  ],
  '9-revolucao-russa-entreguerras-e-era-vargas': [
    {
      id: 'estado-novo-plano-cohen', eventIds: ['9-1937-1945-estado-novo'],
      difficulty: 'easy', skill: 'identification',
      questions: [{
        id: 'estado-novo-plano-cohen-01', version: 1, format: 'short',
        prompt: 'Qual era o nome do falso plano usado como pretexto para o golpe de 1937?',
        answer: 'Plano Cohen',
        alternatives: ['Cohen'],
        explanation: 'Sua divulgação apresentou uma suposta ameaça comunista e favoreceu a instauração do Estado Novo.',
      }],
    },
    {
      id: 'russia-fevereiro-outubro-poder', eventIds: ['9-1917-revolucoes-de-fevereiro-e-outubro'],
      difficulty: 'medium', skill: 'chronology',
      questions: [{
        id: 'russia-fevereiro-outubro-poder-01', version: 1, format: 'choice',
        prompt: 'Como mudou o poder político russo entre Fevereiro e Outubro de 1917?',
        options: [
          'A abdicação do czar foi seguida pelo Governo Provisório, derrubado meses depois pelos bolcheviques.',
          'Os bolcheviques restauraram o poder do czar.',
          'O Governo Provisório tomou o poder dos bolcheviques e restaurou a monarquia.',
        ],
        answer: 0,
        explanation: 'Fevereiro derrubou a monarquia, e Outubro encerrou o Governo Provisório.',
      }],
    },
    {
      id: 'fevereiro-tecelas-agencia', eventIds: ['9-1917-revolucoes-de-fevereiro-e-outubro'],
      difficulty: 'hard', skill: 'interpretation',
      questions: [{
        id: 'fevereiro-tecelas-agencia-01', version: 1, format: 'choice',
        prompt: 'O que permite identificar a ação das tecelãs como parte da mobilização política contra o czarismo?',
        options: [
          'Elas concentraram a mobilização na negociação salarial com os patrões de cada fábrica.',
          'Elas articularam a carestia e a oposição à guerra, buscando adesão de outros trabalhadores.',
          'Elas convocaram a greve para defender a permanência da Rússia na guerra.',
        ],
        answer: 1,
        excerpt: {
          paragraphs: ['Em Petrogrado, tecelãs em greve percorreram fábricas para conquistar adesões. Os protestos reuniam reivindicações por pão e palavras de ordem pelo fim da guerra.'],
          attribution: 'Adaptação de Megan Trudell · PV História L3, Frente 2, p. 158',
        },
        explanation: 'A circulação entre fábricas ampliou a greve. A reivindicação de pôr fim à guerra ligou as condições de vida a uma decisão do governo czarista.',
      }],
    },
    {
      id: 'populismo-modelo-historiografico', eventIds: ['9-1930-1960-populismo-na-america-latina'],
      difficulty: 'hard', skill: 'interpretation',
      questions: [{
        id: 'populismo-modelo-historiografico-01', version: 1, format: 'choice',
        prompt: 'Que combinação de fatores caracteriza o modelo de populismo discutido no texto?',
        options: [
          'Elites sem crise política, sindicatos autônomos e liderança sem vínculo com as massas.',
          'Trabalhadores organizados como classe no governo, partidos autônomos e elites sem perda de influência.',
          'Massas trabalhadoras pouco organizadas como classe, crise de direção das elites e liderança carismática.',
        ],
        answer: 2,
        excerpt: {
          paragraphs: [
            'Ao discutir a trajetória do conceito de populismo, Ângela de Castro Gomes apresenta um modelo em que a classe dirigente perde capacidade de condução política e busca apoio entre trabalhadores que ainda não atuam de modo organizado como classe. Um líder com apelo pessoal mobiliza esses setores.',
          ],
          attribution: 'Adaptação de Ângela de Castro Gomes · PV História L3, Frente 1, p. 79',
        },
        explanation: 'A combinação pertence a um modelo historiográfico discutido pela autora. Outras interpretações enfatizam a organização e a iniciativa próprias dos trabalhadores.',
      }],
    },
    {
      id: 'nazismo-distinguir-dois-episodios', eventIds: ['9-1919-1933-republica-de-weimar-e-ascensao-nazista'],
      difficulty: 'medium', skill: 'comparison',
      questions: [{
        id: 'nazismo-distinguir-dois-episodios-01', version: 1, format: 'choice',
        prompt: 'Qual alternativa distingue corretamente a Noite das Facas Longas da Noite dos Cristais?',
        options: [
          'A Noite das Facas Longas foi o expurgo da cúpula da SA. A Noite dos Cristais foi um pogrom contra judeus.',
          'A Noite das Facas Longas foi o pogrom contra judeus. A Noite dos Cristais foi o expurgo da cúpula da SA.',
          'Os dois nomes se referem ao mesmo episódio de violência contra o Parlamento alemão.',
        ],
        answer: 0,
        explanation: 'O expurgo de 1934 reduziu o poder da SA. Em 1938, a Noite dos Cristais marcou uma escalada da perseguição antissemita.',
      }],
    },
    {
      id: 'melilla-memoria-franquista', eventIds: ['9-1936-1939-guerra-civil-espanhola'],
      difficulty: 'hard', skill: 'interpretation',
      questions: [{
        id: 'melilla-memoria-franquista-01', version: 1, format: 'choice',
        prompt: 'Por que o tema original da estátua e o debate sobre sua retirada se referem a momentos distintos?',
        options: [
          'A estátua foi erguida pela Segunda República para celebrar sua vitória na Guerra Civil.',
          'A homenagem remetia à carreira militar de Franco no Rife, e sua exposição pública foi discutida depois da ditadura que ele governou.',
          'A retirada foi parte da Guerra do Rife e marcou o início do governo de Franco.',
        ],
        answer: 1,
        excerpt: {
          paragraphs: ['A estátua retirada de Melilla em fevereiro de 2021 homenageava a atuação de Franco na Guerra do Rife, na década de 1920.'],
          attribution: 'Adaptação de relato sobre a remoção em Melilla · PV História L4, Frente 2, p. 106',
        },
        explanation: 'O episódio distingue a ação original, a homenagem posterior e a disputa sobre o que o espaço público celebra.',
      }],
    },
  ],
  '10-segunda-guerra-mundial-e-criacao-da-ordem-do-pos-guerra': [
    {
      id: 'pearl-harbor-entrada-evento', eventIds: ['10-1939-1945-segunda-guerra-mundial'],
      difficulty: 'easy', skill: 'causality',
      questions: [{
        id: 'pearl-harbor-entrada-evento-01', version: 1, format: 'choice',
        prompt: 'Que acontecimento precipitou a entrada dos Estados Unidos na Segunda Guerra?',
        options: [
          'O desembarque aliado na Normandia.',
          'A criação da ONU.',
          'O ataque japonês a Pearl Harbor.',
        ],
        answer: 2,
        explanation: 'O ataque de dezembro de 1941 foi seguido pela declaração de guerra americana ao Japão.',
      }],
    },
    {
      id: 'hiroshima-e-pompeia-causa', eventIds: ['10-1939-1945-segunda-guerra-mundial'],
      difficulty: 'medium', skill: 'comparison',
      questions: [{
        id: 'hiroshima-e-pompeia-causa-01', version: 1, format: 'choice',
        prompt: 'Que diferença sustenta a comparação feita no texto?',
        options: [
          'As duas cidades foram destruídas por decisões militares tomadas em guerras distintas.',
          'A destruição em Hiroshima ocorreu antes da Segunda Guerra e foi provocada por uma erupção.',
          'Pompeia foi devastada por um fenômeno natural. A destruição de Hiroshima resultou de uma ação militar deliberada.',
        ],
        answer: 2,
        excerpt: {
          paragraphs: ['Ao comentar o diário do médico Michihiko Hachiya, Elias Canetti retoma a imagem de Pompeia soterrada pelo Vesúvio. O ensaísta destaca que o que ocorreu em Hiroshima foi decidido e executado por pessoas.'],
          attribution: 'Adaptação de Elias Canetti · PV História L4, Frente 2, p. 145, Fuvest 2024',
        },
        explanation: 'A erupção do Vesúvio foi um fenômeno natural. Hiroshima foi devastada pelo uso de uma arma nuclear pelos EUA na etapa final da Segunda Guerra.',
      }],
    },
    {
      id: 'guerra-conselho-seguranca-veto', eventIds: ['10-1944-1948-nova-ordem-internacional'],
      difficulty: 'medium', skill: 'interpretation',
      questions: [{
        id: 'guerra-conselho-seguranca-veto-01', version: 1, format: 'choice',
        prompt: 'Como o Conselho de Segurança da ONU conciliou uma instituição multilateral com a posição privilegiada das principais potências aliadas?',
        options: [
          'Concedeu poder de veto aos cinco membros permanentes.',
          'Deu o poder de veto a todos os membros da Assembleia Geral.',
          'Impediu as potências vencedoras de integrar o Conselho.',
        ],
        answer: 0,
        explanation: 'A estrutura deu a cinco países assento permanente e poder de veto sobre decisões substantivas.',
      }],
    },
    {
      id: 'guerra-direitos-universalidade', eventIds: ['10-1944-1948-nova-ordem-internacional'],
      difficulty: 'hard', skill: 'interpretation',
      questions: [{
        id: 'guerra-direitos-universalidade-01', version: 1, format: 'choice',
        prompt: 'Que inferência pode ser feita sobre o alcance da declaração?',
        options: [
          'O texto só se aplicava a países com regimes idênticos.',
          'O acordo formulou um padrão comum de direitos que se pretendia aplicável mesmo com diferenças entre os países.',
          'O texto tornou dispensável a aplicação dos direitos pelos Estados.',
        ],
        answer: 1,
        excerpt: {
          paragraphs: ['Em 1948, Estados com tradições, sistemas políticos e religiões diferentes concordaram em aprovar um documento comum de direitos humanos.'],
          attribution: 'Adaptação da apostila · PV História L4, Frente 2, pp. 112 e 134, exercício 5',
        },
        explanation: 'A formulação universal buscava afirmar direitos para todas as pessoas. A aprovação de um texto comum não garantia, por si só, seu cumprimento.',
      }],
    },
  ],
} satisfies Readonly<Record<string, readonly Objective[]>>;
