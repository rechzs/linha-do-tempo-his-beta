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

## Aceite do estudo em 28 de novembro de 2026

O build, o typecheck e os 30 testes automatizados passaram com Postgres local no commit `b41d943`. Na Home, o Chrome em desktop e em uma janela com preset de iPhone 13 confirmou o bloqueio do capítulo 6 por link direto e a retomada da mesma questão pelo botão do bloco horizontal. O feedback de acerto e erro apareceu enquanto o POST da resposta estava suspenso. O Railway publicou esse commit, e os arquivos `timeline.js` e `study.js` públicos corresponderam à cópia testada. [Implantação no Railway](https://railway.com/project/cf0a3153-00a1-458b-bcb9-18e0a263b7a0/service/7db62237-6e67-45fe-a80b-d890ca2e9153?id=8a9a97a5-f60e-4cb1-998d-191b6e379202)

Com contas descartáveis, o Chrome confirmou cadastro com oito caracteres, bloqueio de uma senha de sete caracteres no formulário, persistência da leitura e do som, download do JSON pelas configurações, troca de senha e exclusão. O JSON continha os dados esperados da conta, sem a senha. O login com a senha anterior falhou após a troca, o acesso com a nova senha restaurou a leitura e o login falhou novamente após a exclusão. A checagem foi executada localmente nos dois tamanhos de tela.

A prévia dos quatro blocos completou 20 capítulos e 81 cartões pessoais em Postgres descartável. A consulta de produção registrou um participante, quatro lições concluídas, 15 cartões com primeira resposta e zero tentativas após 72 horas. O primeiro cartão chegaria a esse intervalo em 30 de novembro de 2026 às 00h59 de Brasília. Essa data indica idade do cartão. Os resultados de retenção dependem de o aluno responder novamente. [Matriz de exercícios e instruções da prévia](../content/STUDY_EXERCISE_MATRIX.md)
