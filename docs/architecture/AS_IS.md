# Aplicação clássica de referência

A referência é o commit 7ec96fd. O servidor HTTP Node entrega arquivos HTML, CSS, módulos JavaScript, áudio e imagens de uma lista de rotas. O cliente clássico mantém a seleção no fragmento da URL. O leitor apresenta um capítulo por vez e permite escolher um evento ou outro capítulo pela barra inferior. O painel de leitura fica ao lado do índice em telas largas e empilha com ele em telas estreitas. O menu de configurações contém o controle de áudio. O módulo campaign.js usa Phaser para efeitos da interface. O service worker guarda o catálogo e os arquivos de leitura para uso offline.

O servidor inicializa com a cópia local do catálogo. Quando PostgreSQL está configurado, o servidor atualiza o catálogo em memória. A assinatura Realtime dispara novas leituras nas configurações que a habilitam. Object Storage atende a mídia cuja cópia local está ausente. A verificação da Neon Function é condicional à configuração.
