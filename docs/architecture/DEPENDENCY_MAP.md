# Mapa de dependências

- O servidor Node entrega a rota clássica, a rota imersiva, os módulos compilados, o catálogo e a mídia. PostgreSQL e Realtime são opcionais na inicialização. As ferramentas de sincronização e o fallback de mídia usam o cliente S3.
- As duas rotas importam historical-content.js e o núcleo TypeScript compilado. O carregador editorial consome o catálogo e seus complementos.
- A rota clássica importa campaign.js. Seus efeitos requisitam Phaser quando acionados.
- O Mundo Histórico importa os estágios e carrega o renderizador e Phaser sob demanda.
- O renderizador depende de Phaser e do registro tipado de estágios. A seleção de marcadores devolve à interface o ID do evento.
- O compilador TypeScript valida os módulos em src. Os testes Node verificam o catálogo, o registro espacial e a política de qualidade.
