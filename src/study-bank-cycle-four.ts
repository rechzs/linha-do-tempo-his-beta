import type { Objective, Question } from './study-bank.js';

function card(
  id: string,
  eventId: string,
  difficulty: Objective['difficulty'],
  skill: Objective['skill'],
  prompt: string,
  options: readonly string[],
  answer: number,
  explanation: string,
  excerpt?: Question['excerpt'],
): Objective {
  return {
    id, eventIds: [eventId], difficulty, skill,
    questions: [{ id: id + '-01', version: 1, format: 'choice', prompt, options, answer, explanation, ...(excerpt && { excerpt }) }],
  };
}

const distinctions = '16-conceitos-que-as-questoes-costumam-confundir';
const method = '17-metodo-rapido-para-resolver-questoes';
const regency = '18-l2-frente-1-capitulo-6-periodo-regencial';
const russia = '18-l3-frente-2-capitulo-11-revolucao-russa-e-urss';
const readings = '19-conhecimentos-dos-textos-complementares';
const synthesis = '20-verificacao-final-do-estudante';

export const cycleFourBank = {
  [distinctions]: [
    card('estado-definicao', distinctions, 'easy', 'identification',
      'Qual conceito descreve uma organização política com instituições, território e soberania?',
      ['Nação', 'Estado', 'Dinastia'], 1,
      'Estado designa uma organização política. Nação designa uma comunidade que se reconhece por vínculos históricos, culturais ou políticos.'),
    card('nativismo-separatismo-objetivos', distinctions, 'medium', 'comparison',
      'Que critério ajuda a distinguir uma revolta nativista de um movimento separatista no Brasil colonial?',
      ['O tipo de arma usado', 'A distância entre o local e a capital', 'A presença de um projeto de ruptura com Portugal'], 2,
      'A crítica a práticas da administração colonial podia ocorrer sem que os participantes propusessem a independência.'),
    card('abolicao-igualdade-distincao', distinctions, 'hard', 'interpretation',
      'Em 1888, a Lei Áurea extinguiu a escravidão. Um artigo conclui daí que os libertos passaram a ter acesso à terra em condições iguais. Qual dado seria mais útil para avaliar a conclusão?',
      ['Registros de acesso à terra e de condições de trabalho após a abolição', 'Uma lista das províncias em ordem alfabética', 'O nome oficial de cada lei de emancipação gradual'], 0,
      'Demonstrar mudança nas condições materiais exige evidências sobre o que ocorreu após a abolição. O ato jurídico comprova o fim da escravidão legal.'),
  ],
  [method]: [
    card('fonte-data-autoria', '17-questoes-com-texto-fonte', 'easy', 'identification',
      'Quais informações ajudam a situar um documento antes de interpretar sua posição?',
      ['A extensão do texto e o tamanho da fonte', 'A autoria e a época de produção', 'A ordem das questões na prova'], 1,
      'Autoria e época ajudam a entender o contexto do documento e de onde parte sua interpretação.'),
    card('cartografia-pretensao-e-dominio', '17-questoes-com-imagem-mapa-ou-charge', 'medium', 'interpretation',
      'Um mapa colonial pinta toda uma região com a cor de uma Coroa. Que passo ajuda a avaliar se havia controle efetivo?',
      ['Concluir que toda a área era povoada pela Coroa', 'Tomar os limites coloridos como fronteiras atuais', 'Verificar a legenda e confrontar o mapa com evidências de ocupação e administração'], 2,
      'A cor pode representar uma pretensão territorial. O mapa ganha sentido quando interpretado à luz de sua finalidade e de outras fontes.'),
    {
      id: 'agnese-distinguir-rotas',
      eventIds: ['17-questoes-com-imagem-mapa-ou-charge'],
      difficulty: 'hard',
      skill: 'interpretation',
      questions: [{
        id: 'agnese-distinguir-rotas-01',
        version: 1,
        format: 'choice',
        prompt: 'O mapa registra dois trajetos. Qual evidência permite distinguir a circum-navegação da rota entre a Espanha e o Peru?',
        options: [
          'As duas rotas cruzam o istmo do Panamá, mas apenas uma termina na Europa.',
          'Um trajeto passa pelo sul da América, cruza o Pacífico e contorna o sul da África. O outro passa pelo istmo do Panamá e chega ao Peru.',
          'A circum-navegação termina na costa do Peru, enquanto a segunda rota volta à Europa pelo sul da África.',
        ],
        answer: 1,
        explanation: 'O percurso ao sul da América, através do Pacífico e ao redor da África, representa a volta ao mundo. A rota via Panamá liga a Espanha ao Peru e é representada separadamente.',
        image: {
          path: '/media/a56e10185b956ead4fa0fd39549f0788c2017434143a44254cc9840d28ece253.jpg',
          width: 960,
          height: 669,
          alt: 'Mapa oval com dois trajetos. Um passa ao sul da América, cruza o Pacífico e contorna o sul da África. O outro liga a Península Ibérica ao litoral do Peru passando pelo istmo do Panamá.',
          caption: 'Mapa-múndi de um atlas portulano de cerca de 1544, acervo da Library of Congress.',
          credit: 'Battista Agnese',
          license: 'Domínio público',
          licenseUrl: 'https://creativecommons.org/publicdomain/mark/1.0/',
          sourceUrl: 'https://commons.wikimedia.org/wiki/Special:Redirect/page/69221852',
        },
      }],
    },
    card('comparacao-revoltas-criterio', '17-questoes-comparativas', 'hard', 'comparison',
      'Um estudante compara a Inconfidência Mineira e a Conjuração Baiana citando apenas a fiscalidade na primeira e apenas as ocupações dos participantes na segunda. Como melhorar a comparação?',
      ['Analisar, nos dois movimentos, base social, reivindicações e posição diante da escravidão', 'Usar somente a data da repressão em cada caso', 'Atribuir a ambos as mesmas propostas por terem ocorrido no mesmo século'], 0,
      'Uma comparação explica semelhanças e diferenças usando os mesmos critérios para os dois casos.'),
  ],
  '18-conceitos-cobrados-nos-exercicios-aprofundamento-por-capitulo': [
    card('duma-identificar', russia, 'easy', 'identification',
      'Como se chamava o parlamento concedido pelo czar após a Revolução de 1905?',
      ['Soviete', 'Duma', 'Comintern'], 1,
      'A Duma foi o parlamento criado no contexto de 1905. Seus poderes foram limitados por regras eleitorais e dissoluções.'),
    card('cabanada-cabanagem-base', regency, 'medium', 'comparison',
      'Qual associação distingue a Cabanada da Cabanagem?',
      ['Ambas foram a mesma revolta em fases distintas', 'A Cabanagem foi restauradora em Pernambuco, e a Cabanada tomou o governo do Pará', 'A Cabanada teve caráter restaurador em Pernambuco e Alagoas, e a Cabanagem reuniu setores populares no Pará'], 2,
      'O nome semelhante esconde diferenças de região, base social e projeto político. Na Cabanagem, os revoltosos chegaram ao governo provincial.'),
    card('nep-estado-e-mercado', russia, 'hard', 'interpretation',
      'Uma descrição da NEP afirma que a volta de trocas privadas significou que o Estado abriu mão da direção da economia. Qual evidência exige rever essa leitura?',
      ['O Estado manteve o controle de setores estratégicos enquanto permitia atividades de mercado limitadas', 'As atividades de mercado foram proibidas integralmente', 'O Estado devolveu todos os setores estratégicos aos proprietários privados'], 0,
      'A NEP combinou concessões ao mercado com controle estatal dos setores estratégicos.'),
  ],
  [readings]: [
    card('bloch-tempo-objeto', readings, 'easy', 'identification',
      'Qual formulação resume a concepção de História apresentada no texto de Marc Bloch?',
      ['Sequência de datas sem relação com a sociedade', 'Estudo das sociedades humanas no tempo', 'Inventário restrito às biografias de governantes'], 1,
      'Bloch situa as ações e sociedades humanas no tempo e orienta o historiador a investigar mudanças e permanências.'),
    card('barroco-sinos-comunicacao', readings, 'medium', 'interpretation',
      'O que os toques usados em cultos, funerais, festas e alertas ajudam a entender sobre a vida urbana mineira?',
      ['Que os sinos tinham uso exclusivamente musical', 'Que a mineração dispensava formas de comunicação coletiva', 'Que o toque podia organizar rotinas e difundir avisos à comunidade'], 2,
      'Sinais sonoros distinguiam ocasiões, avisavam a população e marcavam ritmos da vida coletiva.'),
    card('equiano-ler-testemunho', readings, 'hard', 'interpretation',
      'Que conclusão o relato permite sustentar?',
      ['Pessoas que sobreviveram à escravidão puderam atuar politicamente contra ela', 'A alforria era acessível a qualquer pessoa escravizada em condições iguais', 'A ação abolicionista ocorreu exclusivamente por iniciativa dos proprietários'], 0,
      'Equiano comprou a liberdade e participou do movimento abolicionista. Sua trajetória mostra ação política individual e permite perguntar pelas condições particulares que a tornaram possível.',
      { paragraphs: ['Olaudah Equiano trabalhou em embarcações e conseguiu comprar a liberdade. Depois participou do movimento abolicionista na Inglaterra e publicou a narrativa de sua vida.'],
        attribution: 'Adaptado de PV História, L2, Frente 2, p. 161' }),
  ],
  '20-lista-de-controle-de-cobertura-dos-quatro-livros': [
    card('sintese-localizar-contexto', synthesis, 'easy', 'identification',
      'Ao localizar um acontecimento historicamente, quais dois dados básicos devem acompanhar sua identificação?',
      ['Data ou período e lugar', 'Formato do exercício e tamanho do texto', 'Quantidade de itens e tempo gasto'], 0,
      'Situar o acontecimento no tempo e no espaço permite distingui-lo de processos parecidos.'),
    card('sintese-causas-e-estopim', synthesis, 'medium', 'causality',
      'Qual formulação separa o estopim da Primeira Guerra Mundial de suas causas estruturais?',
      ['A guerra eclodiu somente porque existiam rivalidades econômicas', 'O assassinato em Sarajevo desencadeou uma crise entre potências em meio a rivalidades, militarização e alianças anteriores', 'As alianças foram formadas exclusivamente depois do assassinato'], 1,
      'Sarajevo desencadeou a crise imediata. Rivalidades e alianças anteriores ajudam a explicar por que a crise se ampliou.'),
    card('sintese-golpe-fonte-e-efeito', synthesis, 'hard', 'interpretation',
      'Uma proclamação oficial chama a tomada de poder de 1964 de revolução. Como avaliar esse uso ao reconstruir o acontecimento?',
      ['Adotar a palavra como classificação histórica porque aparece em documento oficial', 'Descartar o documento porque sua linguagem tem posição política', 'Investigar a posição do autor e confrontar o vocabulário com as evidências da deposição e da ruptura constitucional'], 2,
      'A designação oficial documenta uma tentativa de legitimação. A classificação histórica também se apoia nos atos executados e em suas consequências institucionais.'),
  ],
} satisfies Readonly<Record<string, readonly Objective[]>>;
