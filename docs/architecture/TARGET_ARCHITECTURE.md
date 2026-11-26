# Arquitetura do Mundo Histórico

## Conteúdo e navegação

As rotas clássica e imersiva usam historical-content.js para ler o catálogo e os complementos editoriais. O núcleo TypeScript resolve capítulos e eventos. O fragmento da URL mantém o ID quando o leitor troca de experiência.

No Mundo Histórico, os links de região e os IDs de eventos mapeados determinam o cenário. Quando um evento sem representação própria é selecionado, o parâmetro regiao registra o cenário em uso para preservar o contexto ao voltar ou recarregar.

## Regiões e cenários

O registro world-stages.ts associa pontos a IDs do catálogo e define o carregador de cada paisagem. Crescente Fértil e Vale do Nilo têm módulos de geometria próprios. O cliente importa a paisagem selecionada em paralelo com o renderizador. A troca de região reinicializa a cena.

Para adicionar uma região, registre o ID, o link, o título, o evento inicial, os pontos e o módulo de geometria. Registre a rota do módulo compilado em server.mjs. Os testes conferem a existência dos eventos, os limites dos marcadores e os cursos d’água. Para adicionar um estágio à região existente, registre o ID do evento, a legenda, o ponto e as camadas. As coordenadas, os campos, os canais e as construções no cenário são ilustrativos.

## Renderização e ciclo de vida

A cena Phaser rasteriza a base de terreno e água e alterna as camadas de intervenção conforme o evento. Os mesmos cursos que desenham os rios guiam as correntes animadas. Ao ocultar a página, o loop é suspenso. A cena é retomada ao voltar do cache de navegação. Se a página for descartada, o aplicativo solicita a destruição da cena e do canvas ao Phaser.

Uma futura interação por proximidade de personagem pode acionar o callback de seleção por ID que os marcadores já usam. O estado de movimento, as colisões e as entidades pertencem à cena ou a uma camada de simulação, enquanto a seleção do evento continua no núcleo histórico. Uma futura integração Capacitor deve testar pausa e retomada no ciclo de vida nativo, safe areas, toque e preferências no WebView.
