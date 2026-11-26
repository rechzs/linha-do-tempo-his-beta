# Baseline verificável

O commit 7ec96fd foi extraído para um diretório isolado e passou em npm run build. Era o único script de verificação no package.json daquela revisão. O comando verificou a sintaxe do servidor e dos scripts de interface e executou db/check-catalog.mjs.

O resultado informou 205 seções verificadas, duas imagens verificadas pelo manifesto básico, 27 de 338 eventos com ilustração referenciada e 24 de 338 com texto revisado. As contagens de cobertura não representam auditoria individual de todas as fontes.

O checkout do Mundo Histórico passou em npm test, com sete testes, e npm run typecheck. As duas páginas responderam HTTP 200 localmente. O teste visual registrado em PROGRESS.md cobriu o link regional, a seleção de Mesopotâmia, a leitura e a volta à timeline clássica. A cobertura de regressão dos fluxos clássicos ainda é parcial.
