type Difficulty = 'easy' | 'medium' | 'hard';
type Skill = 'identification' | 'chronology' | 'causality' | 'comparison' | 'interpretation';

export interface QuestionImage {
  readonly path: string;
  readonly alt: string;
  readonly width: number;
  readonly height: number;
  readonly caption: string;
  readonly credit: string;
  readonly license: string;
  readonly licenseUrl: string;
  readonly sourceUrl: string;
}

export interface QuestionExcerpt {
  readonly paragraphs: readonly string[];
  readonly attribution: string;
  readonly sourceUrl?: string;
}

interface QuestionBase {
  readonly id: string;
  readonly version: number;
  readonly prompt: string;
  readonly explanation: string;
  readonly image?: QuestionImage;
  readonly excerpt?: QuestionExcerpt;
}

export type Question = QuestionBase & (
  | { readonly format: 'choice'; readonly options: readonly string[]; readonly answer: number }
  | { readonly format: 'chronology'; readonly options: readonly string[]; readonly answer: readonly number[];
      readonly equivalentGroups?: readonly (readonly number[])[] }
  | { readonly format: 'multiple'; readonly options: readonly string[]; readonly answer: readonly number[] }
  | { readonly format: 'short'; readonly answer: string; readonly alternatives: readonly string[] }
);

export interface Objective {
  readonly id: string;
  readonly eventIds: readonly string[];
  readonly difficulty: Difficulty;
  readonly skill: Skill;
  readonly questions: readonly Question[];
}

const origins = '1-das-origens-humanas-as-primeiras-sociedades-urbanas';
const eastern = '2-antiguidade-no-oriente-medio-e-no-norte-da-africa';
const classical = '3-antiguidade-classica-grecia-e-roma';
const medieval = '4-idades-medias-isla-bizancio-e-europa-ocidental';
const maritime = '5-peninsula-iberica-renascimento-e-expansao-maritima';

function choice(id: string, prompt: string, options: readonly string[], answer: number, explanation: string): Question {
  return { id, version: 1, format: 'choice', prompt, options, answer, explanation };
}

function chronology(id: string, prompt: string, options: readonly string[], answer: readonly number[], explanation: string): Question {
  return { id, version: 1, format: 'chronology', prompt, options, answer, explanation };
}

function multiple(id: string, prompt: string, options: readonly string[], answer: readonly number[], explanation: string): Question {
  return { id, version: 1, format: 'multiple', prompt, options, answer, explanation };
}

function short(id: string, prompt: string, answer: string, alternatives: readonly string[], explanation: string): Question {
  return { id, version: 1, format: 'short', prompt, answer, alternatives, explanation };
}

export const studyBank: Readonly<Record<string, readonly Objective[]>> = {
  [origins]: [
    {
      id: 'origem-africana', eventIds: ['1-c-7-milhoes-300-mil-a-c-hominizacao-e-origem-africana'], difficulty: 'easy', skill: 'identification',
      questions: [
        short('origem-africana-digitada', 'Escreva o nome do continente onde surgiu o Homo sapiens.', 'África', ['Continente africano'],
          'Os fósseis mais antigos atribuídos ao Homo sapiens situam a origem da espécie na África.'),
        choice('origem-africana-local', 'Em qual continente surgiu o Homo sapiens?', ['Ásia', 'África', 'Europa'], 1,
          'Os fósseis mais antigos atribuídos ao Homo sapiens situam a origem da espécie na África.'),
        choice('origem-africana-fosseis', 'Qual região está associada aos primeiros fósseis de Homo sapiens?', ['África', 'Europa', 'América'], 0,
          'A evidência fóssil situa na África os primeiros Homo sapiens, há cerca de 300 mil anos.'),
      ],
    },
    {
      id: 'neolitico-excedente', eventIds: ['1-c-10-000-4-000-a-c-revolucao-neolitica'], difficulty: 'medium', skill: 'causality',
      questions: [choice('neolitico-armazenagem', 'Qual mudança ajudou a sustentar a especialização do trabalho em aldeias neolíticas?',
        ['Fim das trocas entre aldeias', 'Abandono da domesticação', 'Produção e armazenamento de excedentes'], 2,
        'Alimentos excedentes podiam sustentar pessoas que se dedicavam a atividades além da produção de comida.')],
    },
    {
      id: 'neolitico-poder', eventIds: ['1-c-10-000-4-000-a-c-revolucao-neolitica'], difficulty: 'hard', skill: 'interpretation',
      questions: [choice('neolitico-controle', 'Duas aldeias produzem excedentes. Em uma delas, poucas famílias controlam a terra e o estoque. O que essa diferença ajuda a investigar?',
        ['A formação de hierarquias pelo controle de recursos', 'A origem biológica de seus habitantes', 'O desaparecimento das distinções sociais'], 0,
        'O controle da terra e da armazenagem permitia concentrar recursos, favorecendo hierarquias e formas de poder centralizado.')],
    },
  ],
  [eastern]: [
    {
      id: 'mesopotamia-rios', eventIds: ['2-c-3-500-a-c-em-diante-mesopotamia'], difficulty: 'easy', skill: 'identification',
      questions: [choice('mesopotamia-identificar-rios', 'Quais rios delimitam o núcleo da Mesopotâmia?',
        ['Nilo e Jordão', 'Indo e Ganges', 'Tigre e Eufrates'], 2,
        'A Mesopotâmia se desenvolveu sobretudo entre o Tigre e o Eufrates.')],
    },
    {
      id: 'fenicios-comercio', eventIds: ['2-c-1-500-300-a-c-fenicios'], difficulty: 'medium', skill: 'causality',
      questions: [choice('fenicios-entrepostos', 'Que estratégia fenícia ligava cidades do Mediterrâneo oriental a circuitos comerciais mais distantes?',
        ['Fundação de entrepostos e colônias marítimas', 'Implantação de satrapias no interior continental', 'Centralização das cidades sob o faraó'], 0,
        'Em suas redes de navegação e comércio, os fenícios estabeleceram entrepostos e colônias, entre elas Cartago.')],
    },
    {
      id: 'persia-governo', eventIds: ['2-c-550-330-a-c-imperio-persa-aquemenida'], difficulty: 'hard', skill: 'causality',
      questions: [
        multiple('persia-articulacao', 'Quais medidas ajudaram o Império Aquemênida a governar territórios distantes e povos com tradições diferentes? Selecione todas as corretas.',
          ['Fiscalizar as satrapias', 'Manter estradas e correios', 'Exigir uma única religião em todo o império', 'Permitir relativa liberdade religiosa', 'Tornar as províncias politicamente independentes'],
          [0, 1, 3], 'A fiscalização das satrapias mantinha a ligação com o centro. Estradas e correios facilitavam a comunicação, e a tolerância relativa ajudava a administrar populações diversas.'),
        choice('persia-coordenacao', 'Um império administra regiões distantes e abriga tradições religiosas distintas. Que combinação descreve a resposta aquemênida a esse problema?',
        ['Abolição das administrações regionais e isolamento entre províncias', 'Satrapias fiscalizadas, rede de comunicações e relativa tolerância religiosa', 'Independência política das províncias e ausência de estradas'], 1,
        'O poder central fiscalizava as satrapias, enquanto estradas e correios ligavam as regiões e a tolerância relativa ajudava a governar populações diversas.')],
    },
  ],
  [classical]: [
    {
      id: 'cesar-data', eventIds: ['3-509-27-a-c-republica-romana'], difficulty: 'easy', skill: 'chronology',
      questions: [
        choice('cesar-ano-para-evento', 'O que aconteceu em 44 a.C. durante a crise da República Romana?',
          ['Começou a Primeira Guerra Púnica', 'Júlio César foi assassinado', 'Otávio recebeu o título de Augusto'], 1,
          'Júlio César foi assassinado em 44 a.C., após concentrar poderes na crise republicana.'),
        choice('cesar-evento-para-ano', 'Em que ano Júlio César foi assassinado?', ['509 a.C.', '44 a.C.', '27 a.C.'], 1,
          'O assassinato ocorreu em 44 a.C., antes da instituição do Principado de Augusto em 27 a.C.'),
      ],
    },
    {
      id: 'roma-cronologia', eventIds: ['3-509-27-a-c-republica-romana', '3-27-a-c-476-d-c-imperio-romano-do-ocidente'], difficulty: 'medium', skill: 'chronology',
      questions: [chronology('roma-ordenar-transicao', 'Ordene os marcos romanos do mais antigo ao mais recente. Cada marco tem uma posição única.',
        ['Início do Principado de Augusto', 'Início das Guerras Púnicas', 'Assassinato de Júlio César'], [1, 2, 0],
        'As Guerras Púnicas começaram em 264 a.C., César foi assassinado em 44 a.C. e o Principado começou em 27 a.C.')],
    },
    {
      id: 'roma-formas-e-poder', eventIds: ['3-27-a-c-476-d-c-imperio-romano-do-ocidente'], difficulty: 'hard', skill: 'interpretation',
      questions: [choice('roma-augusto-formas', 'Um documento da época de Augusto ainda menciona instituições republicanas. Qual interpretação é compatível com o Principado?',
        ['As antigas instituições podiam coexistir com a concentração do comando no imperador', 'A menção prova que Augusto governava sem comando militar', 'A existência do Senado prova que não houve mudança de regime'], 0,
        'Augusto preservou formas republicanas enquanto o imperador concentrava poderes militares, políticos e religiosos.')],
    },
  ],
  [medieval]: [
    {
      id: 'hegira-data', eventIds: ['4-610-750-origem-e-expansao-do-isla'], difficulty: 'easy', skill: 'chronology',
      questions: [choice('hegira-ano-evento', 'Que evento de 622 marca o início do calendário islâmico?',
        ['Pregação inicial em Meca', 'Saque de Constantinopla', 'Migração de Maomé para Medina'], 2,
        'A Hégira foi a migração de Maomé para Medina e é o marco inicial do calendário islâmico.')],
    },
    {
      id: 'dois-cismas', eventIds: ['4-330-1453-imperio-bizantino', '4-seculos-xiv-xv-crise-do-feudalismo-e-transicao'], difficulty: 'medium', skill: 'comparison',
      questions: [choice('cismas-identificar-diferenca', 'Como distinguir o Cisma do Oriente do Cisma do Ocidente?',
        ['O primeiro dividiu Roma e a Igreja Ortodoxa. O segundo envolveu papas rivais na Igreja ocidental.',
          'O primeiro envolveu papas rivais. O segundo separou Roma da Igreja Ortodoxa.',
          'Ambos foram nomes para o conflito em torno de imagens religiosas em Bizâncio.'], 0,
        'O marco do Cisma do Oriente é 1054. O Cisma do Ocidente, entre 1378 e 1417, envolveu papas rivais e foi encerrado pelo Concílio de Constança.')],
    },
    {
      id: 'peste-negociacao', eventIds: ['4-seculos-xiv-xv-crise-do-feudalismo-e-transicao'], difficulty: 'hard', skill: 'causality',
      questions: [choice('peste-demografia-trabalho', 'Após a Peste Negra, uma região registrou menos trabalhadores e reivindicações camponesas mais fortes. Que mecanismo permite relacionar esses fatos?',
        ['A mortalidade eliminou imediatamente todas as formas de dependência', 'A concentração populacional tornou o trabalho mais abundante', 'Em algumas regiões, a escassez de mão de obra favoreceu reivindicações'], 2,
        'A mortalidade reduziu a oferta de trabalhadores e, em algumas regiões, isso favoreceu reivindicações camponesas. As reações e os resultados variaram.')],
    },
  ],
  [maritime]: [
    {
      id: 'tordesilhas-data', eventIds: ['5-1415-1522-grandes-navegacoes'], difficulty: 'easy', skill: 'chronology',
      questions: [choice('tordesilhas-quando', 'Em que ano Portugal e Castela firmaram o Tratado de Tordesilhas?',
        ['1488', '1494', '1500'], 1, 'Em 1494, o tratado definiu um meridiano para dividir áreas de conquista ultramarina entre os signatários.')],
    },
    {
      id: 'navegacoes-sequencia', eventIds: ['5-1415-1522-grandes-navegacoes'], difficulty: 'medium', skill: 'chronology',
      questions: [choice('navegacoes-evento-entre-marcos', 'Qual marco ocorreu depois de Bartolomeu Dias contornar o cabo da Boa Esperança e antes de Cabral aportar na América?',
        ['Conquista portuguesa de Ceuta', 'Conclusão da primeira circum-navegação', 'Chegada de Vasco da Gama à Índia'], 2,
        'Dias contornou o cabo em 1488. Vasco da Gama chegou à Índia em 1498 e Cabral aportou na América em 1500.')],
    },
    {
      id: 'expansao-interesses', eventIds: ['5-1383-1385-revolucao-de-avis', '5-1415-1522-grandes-navegacoes'], difficulty: 'hard', skill: 'causality',
      questions: [choice('expansao-coroa-mercadores', 'Qual leitura relaciona a Revolução de Avis à expansão marítima sem atribuir as navegações a uma causa única?',
        ['Apoio mercantil à nova dinastia e interesses partilhados com a Coroa contribuíram para a expansão junto com outros fatores.',
          'Os mercadores aboliram a monarquia e organizaram as navegações sem participação da Coroa.',
          'A vitória em Aljubarrota tornou desnecessárias a experiência náutica e as técnicas de navegação.'], 0,
        'Avis fortaleceu a aliança entre monarquia e interesses mercantis. A expansão também envolveu experiência náutica, interesses religiosos e a busca de rotas comerciais.')],
    },
  ],
};
