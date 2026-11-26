# Arquitetura do Mundo Histórico

As duas rotas usam historical-content.js para ler o catálogo e os complementos editoriais. O núcleo TypeScript valida IDs e resolve capítulos e eventos. O fragmento da URL mantém o ID durante a navegação, inclusive entre as duas rotas.

A rota /world carrega o renderer e o registro de estágios sob demanda. world-stages.ts associa cada estágio espacial a um ID existente. As coordenadas são locais ao mapa e os campos, canais e construções têm função ilustrativa. Para adicionar um estágio ao mapa atual, registre o ID, o ponto, a legenda e as camadas. O teste confere que todos os IDs existem no catálogo. A resolução depende do evento selecionado, o que permite revisitar qualquer estágio na ordem escolhida pelo leitor.

A cena Phaser mantém uma base de terreno e água e alterna a visibilidade das camadas. O callback de seleção traduz o clique em um ID histórico. Futuras interações, como aproximação de uma entidade, podem acionar o mesmo callback. Antes de adicionar um segundo mapa, será preciso definir um registro de regiões e a política de carregamento e descarte de seus recursos.

O renderizador recebe um WorldRegion com dimensões, pontos e geometria da paisagem. Relevo, bosques e cursos de água do Crescente Fértil estão no registro de estágios. A cena converte essa geometria em textura estática e usa os mesmos cursos para animar as correntes. Uma nova região pode descrever um cenário diferente com o mesmo contrato. A seleção e a troca de múltiplas regiões na interface continuam pendentes.

A segunda região é o Vale do Nilo. Os links de região e os IDs de eventos mapeados determinam o cenário. Ao selecionar um evento sem cenário próprio, a rota mantém a paisagem em uso e inclui o parâmetro regiao quando necessário para restaurá-la ao recarregar. A troca de uma região por outra reinicializa o renderizador.

Cada região registra um carregador de geometria por importação dinâmica. O servidor entrega os módulos de paisagem em rotas próprias. A rota imersiva pede a paisagem ativa junto ao renderizador. O teste abre os dois módulos compilados, verifica os limites dos marcadores e confirma que os cursos d'água são distintos.
