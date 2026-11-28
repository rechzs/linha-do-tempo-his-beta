import type { Objective } from './study-bank.js';

export const cycleThreeBank = {
  '11-guerra-fria-descolonizacao-e-america-latina': [
    {
      id: 'coreia-armisticio-efeito', eventIds: ['11-1950-1953-guerra-da-coreia'],
      difficulty: 'easy', skill: 'identification',
      questions: [{
        id: 'coreia-armisticio-efeito-01', version: 1, format: 'choice',
        prompt: 'Que efeito imediato teve o armistício coreano de 1953?',
        options: [
          'Reuniu as duas Coreias sob um governo comum.',
          'Suspendeu os combates e estabeleceu uma zona desmilitarizada.',
          'Substituiu a fronteira por um tratado definitivo de paz.',
        ],
        answer: 1,
        explanation: 'O armistício suspendeu os combates e criou uma zona desmilitarizada em torno da linha de demarcação militar. A divisão política da península persistiu.',
      }],
    },
    {
      id: 'soweto-educacao-apartheid', eventIds: ['11-1950-1975-descolonizacao-afro-asiatica'],
      difficulty: 'medium', skill: 'causality',
      questions: [{
        id: 'soweto-educacao-apartheid-01', version: 1, format: 'choice',
        prompt: 'Que política desencadeou a mobilização estudantil de Soweto, em 1976?',
        options: [
          'A adoção obrigatória do africâner como língua de ensino de certas disciplinas em escolas negras.',
          'A ampliação das vagas em escolas integradas para substituir o ensino segregado.',
          'A exigência de que aulas em escolas da população branca fossem oferecidas somente em inglês.',
        ],
        answer: 0,
        explanation: 'Os estudantes protestaram contra a imposição do africâner em parte do ensino. A medida fazia parte de um sistema educacional segregado, e a repressão policial transformou o protesto em marco da resistência ao apartheid.',
      }],
    },
    {
      id: 'cone-sul-condor-identificar', eventIds: ['11-1960-1980-ditaduras-na-america-latina'],
      difficulty: 'easy', skill: 'identification',
      questions: [{
        id: 'cone-sul-condor-identificar-01', version: 1, format: 'short',
        prompt: 'Como se chamou a articulação entre ditaduras sul-americanas para perseguir opositores além das fronteiras?',
        answer: 'Operação Condor',
        alternatives: ['Condor', 'Plano Condor'],
        explanation: 'Formalizada em 1975, a Operação Condor articulou serviços de diferentes ditaduras do Cone Sul na vigilância e na perseguição transnacional de opositores.',
      }],
    },
    {
      id: 'cone-sul-seguranca-inimigo-interno', eventIds: ['11-1960-1980-ditaduras-na-america-latina'],
      difficulty: 'medium', skill: 'causality',
      questions: [{
        id: 'cone-sul-seguranca-inimigo-interno-01', version: 1, format: 'choice',
        prompt: 'Na Guerra Fria, como a Doutrina de Segurança Nacional foi usada para justificar a repressão nas ditaduras do Cone Sul?',
        options: [
          'Ao reservar às Forças Armadas a defesa contra invasões de outros países.',
          'Ao apresentar movimentos e opositores no próprio país como ameaças à segurança do Estado.',
          'Ao transferir a aplicação das leis nacionais para tribunais de outros países.',
        ],
        answer: 1,
        explanation: 'A lógica do “inimigo interno” enquadrava a contestação política e social como ameaça à segurança nacional. O anticomunismo da Guerra Fria ajudou esses regimes a justificar a vigilância e a repressão.',
      }],
    },
    {
      id: 'guerra-fria-marshall-identificar', eventIds: ['11-1945-1991-guerra-fria'],
      difficulty: 'easy', skill: 'identification',
      questions: [{
        id: 'guerra-fria-marshall-identificar-01', version: 1, format: 'short',
        prompt: 'Que programa dos Estados Unidos destinou ajuda econômica à reconstrução da Europa Ocidental no pós-guerra?',
        answer: 'Plano Marshall',
        alternatives: [],
        explanation: 'O auxílio favoreceu a recuperação dos países participantes e reforçou a influência dos Estados Unidos no contexto da contenção ao comunismo.',
      }],
    },
    {
      id: 'cuba-misseis-risco', eventIds: ['11-1959-revolucao-cubana'],
      difficulty: 'medium', skill: 'causality',
      questions: [{
        id: 'cuba-misseis-risco-01', version: 1, format: 'choice',
        prompt: 'Por que a instalação de mísseis soviéticos em Cuba provocou uma crise entre Estados Unidos e União Soviética em 1962?',
        options: [
          'Encerrou a competição nuclear entre os dois países.',
          'Transformou a disputa sobre armamentos em risco de confronto direto entre as duas potências.',
          'Impediu ambos de negociar a retirada de armamentos.',
        ],
        answer: 1,
        explanation: 'A reação dos Estados Unidos à instalação dos mísseis elevou a tensão nuclear. A crise foi encerrada por negociação.',
      }],
    },
    {
      id: 'bandung-autonomia', eventIds: ['11-1950-1975-descolonizacao-afro-asiatica'],
      difficulty: 'hard', skill: 'interpretation',
      questions: [{
        id: 'bandung-autonomia-01', version: 1, format: 'choice',
        prompt: 'que relação entre descolonização e Guerra Fria essa posição permite inferir?',
        options: [
          'Todas as antigas colônias adotaram uma política exterior idêntica.',
          'A independência transferiu imediatamente a política externa afro-asiática às superpotências.',
          'Governos afro-asiáticos procuraram preservar margem de decisão em um mundo dividido em blocos.',
        ],
        answer: 2,
        excerpt: {
          paragraphs: ['países asiáticos e africanos reunidos em Bandung em 1955 buscaram caminhos próprios em meio à rivalidade entre as superpotências.'],
          attribution: 'Adaptação da apostila · PV História L4, Frente 2, p. 125',
        },
        explanation: 'Bandung articulou interesses de Estados afro-asiáticos e marcou a busca de autonomia internacional.',
      }],
    },
    {
      id: 'direitos-civis-lei-fiscalizacao', eventIds: ['11-1950-1970-direitos-civis-e-contracultura'],
      difficulty: 'hard', skill: 'interpretation',
      questions: [{
        id: 'direitos-civis-lei-fiscalizacao-01', version: 1, format: 'choice',
        prompt: 'Que distinção ajuda a relacionar a notícia de 2025 às conquistas legais do movimento pelos direitos civis nos anos 1960?',
        options: [
          'A suspensão das investigações revogou as leis aprovadas nos anos 1960.',
          'A proteção efetiva dos direitos previstos em lei também depende de investigação e aplicação.',
          'A proteção legal começou com a abertura das investigações citadas na notícia.',
        ],
        answer: 1,
        explanation: 'Uma lei pode proibir práticas discriminatórias, e seu cumprimento depende também de investigação e aplicação. A notícia trata de uma suspensão administrativa de investigações.',
        excerpt: {
          paragraphs: ['Em janeiro de 2025, uma reportagem noticiou a suspensão de investigações do Departamento de Justiça dos Estados Unidos sobre possíveis violações de direitos civis.'],
          attribution: 'Adaptação de reportagem do Jornal Nacional de 23 de janeiro de 2025 · PV História L4, Frente 2, p. 144',
        },
      }],
    },
  ],
  '12-brasil-de-1945-a-ditadura-militar': [
    {
      id: 'ai5-poderes-e-garantias', eventIds: ['12-1968-1974-anos-de-chumbo'],
      difficulty: 'hard', skill: 'interpretation',
      questions: [{
        id: 'ai5-poderes-e-garantias-01', version: 1, format: 'multiple',
        prompt: 'Quais medidas do AI-5 ampliaram o poder do Executivo ou reduziram as garantias contra seus atos?',
        options: [
          'Permitir que o presidente decretasse o recesso do Legislativo.',
          'Exigir autorização prévia do Congresso para intervir em estados e municípios.',
          'Suspender o habeas corpus em crimes políticos e nas outras categorias previstas pelo ato.',
          'Impedir a revisão judicial dos atos praticados com base no AI-5.',
        ],
        answer: [0, 2, 3],
        explanation: 'Os artigos 2º, 10 e 11 tratavam do recesso legislativo, da suspensão do habeas corpus em casos especificados e da exclusão do controle judicial. O artigo 3º permitia intervenções sem as limitações previstas na Constituição.',
      }],
    },
    {
      id: 'anos-chumbo-doi-codi-dops', eventIds: ['12-1968-1974-anos-de-chumbo'],
      difficulty: 'medium', skill: 'comparison',
      questions: [{
        id: 'anos-chumbo-doi-codi-dops-01', version: 1, format: 'choice',
        prompt: 'Qual alternativa distingue o DOI-CODI do DOPS nos Anos de Chumbo?',
        options: [
          'O DOI-CODI era a polícia política estadual e o DOPS respondia aos comandos do Exército.',
          'Os dois nomes designavam o mesmo órgão estadual de polícia política.',
          'O DOI-CODI integrava uma estrutura repressiva sob comando do Exército e o DOPS atuava como polícia política estadual.',
        ],
        answer: 2,
        explanation: 'O CODI coordenava a repressão na área militar e o DOI atuava em campo. Os DOPS pertenciam às estruturas estaduais de polícia política. Havia colaboração, circulação de informações e sobreposição de tarefas entre esses órgãos.',
      }],
    },
    {
      id: 'legalidade-posse-jango', eventIds: ['12-1961-1964-joao-goulart'],
      difficulty: 'easy', skill: 'identification',
      questions: [{
        id: 'legalidade-posse-jango-01', version: 1, format: 'short',
        prompt: 'Que campanha liderada por Leonel Brizola defendeu a posse de João Goulart após a renúncia de Jânio Quadros?',
        answer: 'Campanha da Legalidade',
        alternatives: ['Movimento da Legalidade'],
        explanation: 'A campanha mobilizou apoio ao direito do vice-presidente de assumir. A posse ocorreu sob o parlamentarismo.',
      }],
    },
    {
      id: 'diretas-ja-pauta', eventIds: ['12-1974-1985-abertura'],
      difficulty: 'easy', skill: 'identification',
      questions: [{
        id: 'diretas-ja-pauta-01', version: 1, format: 'short',
        prompt: 'Qual mudança a campanha Diretas Já reivindicava para a escolha do presidente da República?',
        answer: 'Eleições diretas para presidente',
        alternatives: [
          'Eleição direta para presidente', 'Voto direto para presidente', 'Eleições presidenciais diretas',
          'Eleição presidencial direta', 'Retorno das eleições presidenciais diretas', 'Eleições diretas',
          'Eleição direta', 'Voto direto',
        ],
        explanation: 'A campanha pressionou o Congresso para permitir a eleição direta para a Presidência. A Emenda Dante de Oliveira ficou abaixo do quórum e a eleição de 1985 foi indireta.',
      }],
    },
    {
      id: 'diretas-ja-emenda-efeito', eventIds: ['12-1974-1985-abertura'],
      difficulty: 'medium', skill: 'causality',
      questions: [{
        id: 'diretas-ja-emenda-efeito-01', version: 1, format: 'choice',
        prompt: 'Que efeito a derrota da Emenda Dante de Oliveira teve sobre a eleição presidencial seguinte?',
        options: [
          'Manteve a eleição de 1985 indireta, pelo Colégio Eleitoral.',
          'Aboliu o Colégio Eleitoral antes da escolha de Tancredo.',
          'Adiou a escolha de um presidente até 1989.',
        ],
        answer: 0,
        explanation: 'A campanha defendia o voto direto, mas a emenda ficou abaixo do quórum. Tancredo foi eleito indiretamente em 1985.',
      }],
    },
    {
      id: 'transicao-1985-comparar-vias', eventIds: ['12-1974-1985-abertura'],
      difficulty: 'hard', skill: 'interpretation',
      questions: [{
        id: 'transicao-1985-comparar-vias-01', version: 1, format: 'choice',
        prompt: 'o que essa sequência revela sobre a transição brasileira?',
        options: [
          'A campanha popular substituiu todas as regras eleitorais ainda em 1984.',
          'A pressão popular e a negociação institucional coexistiram, com a sucessão ainda indireta em 1985.',
          'A eleição indireta impediu qualquer participação de opositores na sucessão.',
        ],
        answer: 1,
        excerpt: {
          paragraphs: ['a mobilização de rua pressionou o Congresso pelo voto direto, e o fracasso da emenda foi seguido por negociações políticas no Colégio Eleitoral.'],
          attribution: 'Adaptação da apostila · PV História L4, Frente 1, pp. 44, 54 e 60',
        },
        explanation: 'A campanha ampliou a mobilização pela democracia, e o desfecho imediato passou por uma instituição do regime.',
      }],
    },
  ],
  '13-nova-republica-fim-da-guerra-fria-e-mundo-contemporaneo': [
    {
      id: 'berlim-east-side-memoria', eventIds: ['13-1985-1991-reformas-sovieticas-e-fim-da-guerra-fria'],
      difficulty: 'hard', skill: 'interpretation',
      questions: [{
        id: 'berlim-east-side-memoria-01', version: 1, format: 'choice',
        prompt: 'Que papel histórico explica a mobilização para preservar esse trecho do muro?',
        options: [
          'Os murais transformaram a antiga fronteira numa forma de legitimar novamente a divisão política da cidade.',
          'Os murais documentam exclusivamente práticas artísticas da época em que o muro ainda bloqueava a passagem.',
          'O lugar preserva vestígios da divisão da cidade e a forma como artistas reagiram à abertura da fronteira.',
        ],
        answer: 2,
        explanation: 'A galeria reúne a estrutura da antiga fronteira e obras feitas após a abertura de 1989. Essa combinação registra tanto a experiência da divisão quanto sua ressignificação e sustenta o valor do lugar para a memória coletiva.',
        excerpt: {
          paragraphs: [
            'Em 1990, artistas de vários países pintaram um trecho remanescente do Muro de Berlim. Anos depois, moradores se mobilizaram para impedir a demolição de parte do conjunto.',
          ],
          attribution: 'Síntese baseada no PV História L4, Frente 2, p. 143, e na Fundação do Muro de Berlim',
          sourceUrl: 'https://www.stiftung-berliner-mauer.de/en/east-side-gallery/historical-site/open-air-gallery',
        },
      }],
    },
    {
      id: 'plano-cruzado-medida', eventIds: ['13-1985-1990-governo-jose-sarney'],
      difficulty: 'easy', skill: 'identification',
      questions: [{
        id: 'plano-cruzado-medida-01', version: 1, format: 'choice',
        prompt: 'Que medida o Plano Cruzado aplicou em 1986 para conter a inflação?',
        options: [
          'Bloqueio de parte dos depósitos de poupança.',
          'Criação da Unidade Real de Valor.',
          'Congelamento de preços.',
        ],
        answer: 2,
        explanation: 'O Plano Cruzado congelou preços e substituiu o cruzeiro pelo cruzado. O bloqueio de depósitos pertence ao Plano Collor, e a Unidade Real de Valor ao Plano Real.',
      }],
    },
    {
      id: 'sus-constituicao-universalidade', eventIds: ['13-1985-1990-governo-jose-sarney'],
      difficulty: 'medium', skill: 'comparison',
      questions: [{
        id: 'sus-constituicao-universalidade-01', version: 1, format: 'choice',
        prompt: 'Que mudança a Constituição de 1988 promoveu na relação entre acesso à assistência pública de saúde e contribuição previdenciária?',
        options: [
          'O acesso passou a depender do pagamento prévio de contribuições.',
          'O acesso universal e igualitário passou a ser um direito de toda a população.',
          'A assistência foi transformada em benefício exclusivo de pessoas sem vínculo de emprego.',
        ],
        answer: 1,
        explanation: 'A saúde foi reconhecida como direito de todos e dever do Estado. A assistência médico-previdenciária anterior atendia sobretudo segurados e dependentes. A Lei nº 8.080, de 1990, organizou o SUS.',
      }],
    },
    {
      id: 'constituicao-terras-indigenas-quilombolas', eventIds: ['13-1985-1990-governo-jose-sarney'],
      difficulty: 'hard', skill: 'comparison',
      questions: [{
        id: 'constituicao-terras-indigenas-quilombolas-01', version: 1, format: 'choice',
        prompt: 'Qual alternativa distingue o tratamento constitucional dos territórios indígenas e quilombolas?',
        options: [
          'A União demarca terras tradicionalmente ocupadas por povos indígenas, e o Estado emite títulos de propriedade para as comunidades remanescentes de quilombos que ocupam suas terras.',
          'O Estado emite títulos de propriedade privada para as terras indígenas, e as comunidades quilombolas recebem apenas direito de uso.',
          'Os dois dispositivos equiparam a demarcação de terras indígenas à emissão de títulos de propriedade para comunidades quilombolas.',
        ],
        answer: 0,
        explanation: 'O art. 231 reconhece direitos indígenas originários sobre terras tradicionalmente ocupadas. O art. 68 do ADCT reconhece a propriedade definitiva das terras ocupadas por remanescentes das comunidades dos quilombos.',
      }],
    },
    {
      id: 'urss-perestroika-termo', eventIds: ['13-1985-1991-reformas-sovieticas-e-fim-da-guerra-fria'],
      difficulty: 'easy', skill: 'identification',
      questions: [{
        id: 'urss-perestroika-termo-01', version: 1, format: 'short',
        prompt: 'Como se chamou a reestruturação econômica iniciada sob Mikhail Gorbachev na União Soviética?',
        answer: 'perestroika',
        alternatives: ['perestróica'],
        explanation: 'A perestroika se referia à reestruturação econômica. A glasnost tinha como eixo a abertura e a transparência.',
      }],
    },
    {
      id: 'sarney-plano-real-sequencia', eventIds: ['13-1985-1990-governo-jose-sarney', '13-1992-1994-itamar-franco-e-plano-real'],
      difficulty: 'medium', skill: 'chronology',
      questions: [{
        id: 'sarney-plano-real-sequencia-01', version: 1, format: 'chronology',
        prompt: 'Ordene a posse de José Sarney, a promulgação da Constituição Cidadã e a entrada em circulação do real.',
        options: [
          'Entrada em circulação do real',
          'Posse de José Sarney',
          'Promulgação da Constituição Cidadã',
        ],
        answer: [1, 2, 0],
        explanation: 'Posse de Sarney (1985), Constituição (1988), entrada em circulação do real (1994). A transição e a nova Constituição ocorreram no governo Sarney. O Plano Real foi implementado no governo Itamar Franco.',
      }],
    },
    {
      id: 'democracia-apoio-satisfacao', eventIds: ['13-1985-1990-governo-jose-sarney'],
      difficulty: 'hard', skill: 'interpretation',
      questions: [{
        id: 'democracia-apoio-satisfacao-01', version: 1, format: 'choice',
        prompt: 'como interpretar as duas respostas?',
        options: [
          'A avaliação negativa demonstra que a pessoa prefere uma ditadura.',
          'A preferência pela democracia demonstra satisfação com as instituições atuais.',
          'A preferência pelo regime e a satisfação com seu funcionamento são dimensões distintas.',
        ],
        answer: 2,
        excerpt: {
          paragraphs: ['numa pesquisa, uma pessoa declara preferir a democracia e avalia negativamente a atuação das instituições.'],
          attribution: 'Situação baseada no texto complementar · PV História L4, Frente 1, pp. 78–79',
        },
        explanation: 'É possível apoiar a democracia e reivindicar melhorias no funcionamento do regime e na garantia de direitos.',
      }],
    },
  ],
  '14-tratados-leis-doutrinas-e-instituicoes-indice-explicativo': [
    {
      id: 'vestfalia-tratados-encerramento', eventIds: ['14-tratados-e-acordos-territoriais'],
      difficulty: 'easy', skill: 'identification',
      questions: [{
        id: 'vestfalia-tratados-encerramento-01', version: 1, format: 'short',
        prompt: 'Que conjunto de tratados de 1648 encerrou a Guerra dos Trinta Anos?',
        answer: 'Paz de Vestfália',
        alternatives: ['Tratados de Vestfália'],
        explanation: 'Os acordos encerraram a guerra e reorganizaram o equilíbrio político do Sacro Império e da Europa.',
      }],
    },
    {
      id: 'vestfalia-soberania', eventIds: ['14-tratados-e-acordos-territoriais'],
      difficulty: 'hard', skill: 'interpretation',
      questions: [{
        id: 'vestfalia-soberania-01', version: 1, format: 'choice',
        prompt: 'Um resumo afirma que a Paz de Vestfália criou de uma vez um sistema de Estados plenamente soberanos. Qual correção deixa a explicação mais precisa?',
        options: [
          'Os tratados unificaram politicamente o Sacro Império e extinguiram a autonomia dos principados.',
          'Os acordos instituíram uma autoridade europeia única, com poder de revogar tratados entre países.',
          'Os acordos ampliaram a autonomia de unidades políticas do Sacro Império, que continuou existindo. A afirmação da soberania foi um processo gradual.',
        ],
        answer: 2,
        explanation: 'Os acordos de 1648 ampliaram a margem de ação de unidades políticas do Sacro Império. A soberania ganhou importância nas relações europeias ao longo do tempo.',
      }],
    },
    {
      id: 'leis-1850-comparar-alcance', eventIds: ['14-leis-e-documentos-do-brasil'],
      difficulty: 'medium', skill: 'comparison',
      questions: [{
        id: 'leis-1850-comparar-alcance-01', version: 1, format: 'choice',
        prompt: 'Qual par indica corretamente os objetos das duas leis brasileiras de 1850?',
        options: [
          'Lei de Terras: repressão ao tráfico atlântico. Lei Eusébio de Queirós: acesso a terras devolutas.',
          'Lei de Terras: acesso a terras devolutas. Lei Eusébio de Queirós: repressão ao tráfico atlântico.',
          'Lei de Terras: alforria por idade. Lei Eusébio de Queirós: regulação do voto.',
        ],
        answer: 1,
        explanation: 'A Lei de Terras regulou o acesso às terras devolutas. A Lei Eusébio de Queirós reprimiu o tráfico transatlântico.',
      }],
    },
    {
      id: 'regencia-comparar-descentralizacao', eventIds: ['14-leis-e-documentos-do-brasil'],
      difficulty: 'hard', skill: 'comparison',
      questions: [{
        id: 'regencia-comparar-descentralizacao-01', version: 1, format: 'choice',
        prompt: 'Um argumento apresenta a autonomia das províncias como crescente em todas as reformas da Regência. Que evidência histórica permite contestá-lo?',
        options: [
          'O Ato Adicional de 1834 ampliou a autonomia provincial, e a Lei Interpretativa de 1840 limitou parte dessa autonomia.',
          'As duas medidas instituíram a Constituição de 1891.',
          'A Lei Interpretativa aumentou a autonomia sem rever o Ato Adicional.',
        ],
        answer: 0,
        explanation: 'As assembleias provinciais ganharam atribuições em 1834, e o movimento de recentralização limitou o alcance da reforma em 1840.',
      }],
    },
  ],
  '15-revoltas-guerras-e-movimentos-do-brasil-quadro-de-diferenciacao': [
    {
      id: 'chibata-pauta-marinheiros', eventIds: ['15-revoltas-guerras-e-movimentos-do-brasil-quadro-de-diferenciacao'],
      difficulty: 'easy', skill: 'identification',
      questions: [{
        id: 'chibata-pauta-marinheiros-01', version: 1, format: 'choice',
        prompt: 'Que movimento de 1910 teve marinheiros mobilizados pelo fim das punições corporais na Marinha?',
        options: [
          'Revolta da Vacina.',
          'Guerra do Contestado.',
          'Revolta da Chibata.',
        ],
        answer: 2,
        explanation: 'Os revoltosos reivindicaram o fim de castigos corporais, entre eles as chibatadas.',
      }],
    },
    {
      id: 'canudos-contestado-territorio', eventIds: ['15-revoltas-guerras-e-movimentos-do-brasil-quadro-de-diferenciacao'],
      difficulty: 'medium', skill: 'comparison',
      questions: [{
        id: 'canudos-contestado-territorio-01', version: 1, format: 'choice',
        prompt: 'Qual par identifica corretamente a região de cada conflito?',
        options: [
          'Canudos: sertão da Bahia. Contestado: área disputada entre Paraná e Santa Catarina.',
          'Canudos: fronteira do Paraná com Santa Catarina. Contestado: sertão da Bahia.',
          'Canudos: capital federal. Contestado: litoral pernambucano.',
        ],
        answer: 0,
        explanation: 'Os movimentos ocorreram em regiões distintas, em conjunturas locais diferentes da Primeira República.',
      }],
    },
    {
      id: 'canudos-contestado-comparar-conflitos', eventIds: ['15-revoltas-guerras-e-movimentos-do-brasil-quadro-de-diferenciacao'],
      difficulty: 'hard', skill: 'interpretation',
      questions: [{
        id: 'canudos-contestado-comparar-conflitos-01', version: 1, format: 'choice',
        prompt: 'Um texto atribui Canudos e Contestado a uma causa exclusivamente religiosa. Qual interpretação é mais consistente com a comparação?',
        options: [
          'A religião cumpriu o mesmo papel em todos os conflitos rurais do período.',
          'A mobilização religiosa teve importância, e as condições sociais e os conflitos pela terra também precisam ser considerados.',
          'Os conflitos foram exclusivamente disputas eleitorais entre partidos.',
        ],
        answer: 1,
        explanation: 'A religiosidade ajuda a entender a organização dos movimentos. Pobreza, exclusão e, no Contestado, disputas de terra e expulsão de posseiros ajudam a explicar sua base social.',
      }],
    },
  ],
} satisfies Readonly<Record<string, readonly Objective[]>>;
