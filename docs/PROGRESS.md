# Historical World Engine

O checkout persistente history-timeline parte de 7ec96fd. O checkout temporário anterior desapareceu. O build atual confirma um catálogo com 338 eventos, 27 ilustrações referenciadas e 24 textos revisados. Essa contagem descreve este checkout.

A rota /world e a rota clássica usam o mesmo carregamento de eventos, complementos editoriais, imagens e renderização de leitura. Os links entre elas levam o identificador do evento no fragmento. O build e a checagem do diff passaram. A verificação anterior da troca dos estágios no navegador foi recusada pela revisão automática devido ao limite de uso.

A integração atual recompõe a rota e a leitura. O núcleo tipado, mapa Phaser, estágios espaciais, efeitos, qualidade e verificações do primeiro marco ainda precisam ser recuperados ou reconstruídos neste checkout.

O checkout persistente agora inclui o mapa Phaser do Tigre e Eufrates. O terreno é compartilhado e dois eventos ativam camadas próprias, com agricultura e moradias para o Neolítico e canais e construções para Mesopotâmia. Os marcadores atualizam a seleção pelo fragmento da URL. A rota imersiva tem arraste, zoom, navegação de capítulos no rodapé e redução do movimento da câmera conforme a preferência do sistema. A revisão visual desta reconstrução segue pendente. O núcleo TypeScript e a arte final seguem no escopo, assim como efeitos, níveis de qualidade e medições.

As duas rotas usam o catálogo TypeScript estrito para montar os mesmos capítulos e resolver o evento, a posição e seus vizinhos por ID. O teste percorre os 338 eventos, incluindo os limites dos capítulos. O build, o typecheck e o teste passaram após a integração. A conferência visual das rotas neste checkout continua pendente.

O mapa tem animação de corrente nos dois rios com cinco níveis de qualidade. Automática usa densidade alta em WebGL e média em Canvas. Canvas limita os efeitos à densidade média. A opção Baixa e a preferência de movimento reduzido desativam a animação. O teste automatizado cobre essas regras. Densidade automática ainda é uma heurística baseada no renderizador e precisa de medições em dispositivos reais.

O Mundo Histórico aceita salto por ano e mantém o capítulo ativo visível na barra inferior. A seleção temporal considera intervalos e, quando a distância empata, prefere o evento de menor duração. O formulário aceita anos negativos para a.C. e rejeita zero. A interface clássica continua seguindo as opções de navegação já solicitadas. O build, o typecheck e os três testes passaram.

Os estágios espaciais agora são declarados em TypeScript e resolvidos por ID independentemente da cena Phaser. O teste confirma a distinção das camadas, a associação com eventos existentes e a resolução de um estágio anterior após a seleção de outros eventos. A validação gráfica no navegador segue pendente.

O renderizador também passou para TypeScript estrito. Ao selecionar um estágio mapeado, a câmera aproxima o mapa antes de centralizar o marcador. Com foco no mapa, as setas movem a câmera e as teclas + e − controlam o zoom. Build, typecheck e quatro testes passaram. O uso pelo teclado e o enquadramento ainda precisam de verificação no navegador.

A região Crescente Fértil tem link direto em /world#regiao/crescente-fertil, que abre no evento da Revolução Neolítica. Os pontos de interesse também aparecem como links focáveis e sinalizam a seleção. A lista pode ser usada mesmo quando o canvas não carrega. O teste do link regional e os quatro testes anteriores passaram, assim como o build e o typecheck.

As camadas dos estágios fazem transição de opacidade em 280 ms. Uma nova seleção durante a transição parte da opacidade atual de cada camada e converge para o estágio mais recente. Com movimento reduzido, a seleção aplica a configuração imediatamente. Build, typecheck e cinco testes passaram. A avaliação visual da transição segue pendente.

O texto e as imagens do evento ficam em um painel recolhível. O título acompanha a seleção e o conteúdo é montado quando o leitor abre o painel. Isso evita montar imagens e texto para cada seleção feita com a leitura fechada. Build, typecheck e cinco testes passaram. A conferência visual continua pendente.

As duas rotas e os módulos compilados responderam HTTP 200 no servidor local. Phaser respondeu com 1.196.122 bytes sem compressão. Seu download passou para o primeiro uso, com cache posterior. Os tamanhos observados e as medições gráficas pendentes estão em PERFORMANCE.md.

A câmera aceita pinça com dois dedos além de arraste, roda e teclado. A pinça usa os mesmos limites de zoom dos demais controles e impede que o toque final selecione um marcador acidentalmente. O build, o typecheck e os cinco testes existentes passaram. O gesto ainda precisa ser exercitado em dispositivo móvel.

O mapa esquemático ganhou relevo, agrupamentos de árvores e sombras nas construções. O desenho estático reaproveita a camada de terreno entre estágios e dispensa novos arquivos de imagem. O posicionamento é ilustrativo e precisa de avaliação visual no navegador.

A comparação guiada percorre somente os estágios que o mapa ilustra, por cinco segundos cada. O leitor pode pausar e retomar. Uma seleção manual ou a saída da página encerra a reprodução, e ocultar a aba pausa a comparação. O botão fica disponível após o carregamento do renderizador. A interação ainda precisa de validação no navegador.

No navegador local, o link regional abriu a Revolução Neolítica com o mapa carregado. A seleção de Ur e Uruk atualizou a descrição do mapa para canais e cidades-Estado, abriu Mesopotâmia e preservou o evento na volta à rota clássica. O painel expandido exibiu o texto e a imagem documental. Essa conferência revelou um número de inventário incorreto na legenda da estela de Hamurábi, corrigido para SB 8 conforme o registro do Louvre (https://collections.louvre.fr/ark%3A/53355/cl010174436). A comparação automática, o toque móvel e as métricas de renderização seguem pendentes.

A comparação guiada foi exercitada no navegador desktop. Foi possível iniciar, pausar, retomar e observar o avanço até Mesopotâmia, com a descrição de canais e cidades-Estado sincronizada. O console não registrou erros nesse fluxo. As leituras WebGL estão em PERFORMANCE.md. A validação móvel continua pendente.

No navegador desktop com viewport de 390 × 844 px, a página manteve largura de 390 px, com o canvas de 358 px e a timeline fixa alinhada à base da janela. O link de Ur e Uruk selecionou Mesopotâmia e o painel expandido exibiu a fotografia da estela. O console não registrou erros. Essa verificação cobre o layout estreito. Pinça, desempenho e estabilidade em aparelho físico ainda precisam de testes.

Um clique no marcador dentro do canvas selecionou a Revolução Neolítica e exibiu campos e moradias. Na timeline inferior, Próximo selecionou Metalurgia e indicou ausência de representação espacial. Anterior restaurou a Revolução Neolítica e suas camadas, visíveis novamente na captura. O teste foi feito em desktop local.

O mapa agora ajusta sua largura à altura disponível, preservando 16:9. Em 1280 × 720 px, a borda inferior do mapa ficou 8 px acima da timeline fixa. Em 390 × 844 px, o mapa permaneceu com 358 px de largura e a página coube na janela sem rolagem horizontal. Build, typecheck e oito testes passaram.

O mapa oferece controles independentes para a camada de intervenções históricas e para a animação da água. Desligar a corrente mantém os rios, os estágios e a qualidade escolhida. A preferência de movimento reduzido do sistema também interrompe a corrente. Os dois controles ainda precisam de conferência visual na revisão atual.

No navegador desktop, o perfil Alta permaneceu selecionado ao desligar a animação da água e trocar do Neolítico para Mesopotâmia. Duas capturas da Mesopotâmia confirmaram que a camada de intervenções mostra ou oculta canais e construções, mantendo os rios e o marcador Ur e Uruk. O console não registrou erros no fluxo.

Após recarregar o Mundo Histórico no navegador desktop, o perfil Médio e os controles de água e intervenções desligados foram restaurados. Com a água estática, o mapa aceitou zoom pelo teclado e as capturas antes e depois das setas diferiram com o foco mantido na região do mapa. O console permaneceu sem erros.

O vale do Nilo é a segunda região esquemática. O link regional e o evento Egito Antigo selecionam o mesmo mapa. As faixas de cultivo acompanham a carta histórica do catálogo. A troca entre regiões recarrega a rota para liberar a cena anterior. A conferência no navegador ainda está pendente.

No servidor local após o build, /, /world, /world-stages.js e as paisagens compiladas do Crescente Fértil e do Nilo responderam HTTP 200. Os módulos de paisagem foram entregues como JavaScript, com 633 e 425 bytes sem compressão. A aferição HTTP confirma a entrega; ainda falta observar no navegador qual módulo é requisitado ao trocar de região.

O cenário ganhou uma camada de névoa ilustrativa em Alta e Ultra no WebGL. O modo Automático a oculta se reduzir o orçamento de efeitos. Canvas e movimento reduzido mantêm essa animação desligada. A chave Animar água continua controlando apenas as correntes. O teste verifica os perfis elegíveis. A aparência da névoa e o custo durante a renderização ainda precisam de conferência no navegador.

A rota imersiva registra o mesmo service worker da timeline clássica. Após o worker assumir o controle, suas requisições bem-sucedidas são armazenadas, incluindo a geometria da região visitada. Uma primeira visita direta pode carregar antes de o worker assumir o controle e exigir uma nova visita online para completar o cache. O caminho offline ainda precisa ser exercitado no navegador.
