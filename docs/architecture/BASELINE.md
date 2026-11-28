# Baseline verificável

O commit 7ec96fd foi extraído para um diretório isolado e passou em npm run build. Era o único script de verificação no package.json daquela revisão. O comando verificou a sintaxe do servidor e dos scripts de interface e executou db/check-catalog.mjs.

O resultado informou 205 seções verificadas, duas imagens verificadas pelo manifesto básico, 27 de 338 eventos com ilustração referenciada e 24 de 338 com texto revisado. As contagens de cobertura não representam auditoria individual de todas as fontes.

O checkout do Mundo Histórico passou em npm test, com sete testes, e npm run typecheck. As duas páginas responderam HTTP 200 localmente. O teste visual registrado em PROGRESS.md cobriu o link regional, a seleção de Mesopotâmia, a leitura e a volta à timeline clássica. A cobertura de regressão dos fluxos clássicos ainda é parcial.

## Integrações Neon no piloto

Verificação de 27 de novembro de 2026. O `npm run build` passou no commit `b10487d` e informou 205 seções e duas imagens verificadas. A implantação ativa do Railway usava o commit `181b8b1`, e sua rota `/healthz` retornou `ok`.

- **Postgres.** O log de execução informou `Catálogo Postgres: 205 seções`. O relatório de estudo consultou o banco em uma transação somente leitura e encontrou um participante, três sessões concluídas e 15 cartões respondidos pela primeira vez.
- **Functions.** A chamada do app à função ativa de integridade resultou em `Verificação Neon Function: 205 seções íntegras` no log do Railway.
- **Realtime.** A assinatura do catálogo no app atingiu o estado ativo e recebeu `Catálogo Realtime: 205 seções`. A verificação observou a carga inicial da assinatura. O catálogo de produção ficou disponível para leitura durante a verificação.
- **Object Storage.** A leitura autenticada do bucket privado `assets` retornou as duas imagens do manifesto. Cada imagem publicada respondeu HTTP 200 e seu SHA-256 coincidiu com o objeto no bucket. Foram 300.864 bytes para `apollo-11-as11-40-5903.jpg` e 146.109 bytes para `sufragio-washington-1913.jpg`. O app entrega as cópias geradas pela sincronização de mídia.

[Logs da implantação no Railway](https://railway.com/project/cf0a3153-00a1-458b-bcb9-18e0a263b7a0/service/7db62237-6e67-45fe-a80b-d890ca2e9153?id=95a637de-cae7-4bdd-a0ba-70e1c9750581)
