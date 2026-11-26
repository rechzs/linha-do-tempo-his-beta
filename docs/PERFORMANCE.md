# Desempenho do Mundo Histórico

Medição HTTP local após build. As duas páginas e os quatro módulos abaixo responderam HTTP 200. Os tamanhos são bytes de resposta sem compressão e descrevem a versão medida antes da mudança de precache.

- Linha do tempo clássica, 1.997 bytes de HTML.
- Mundo Histórico, 2.321 bytes de HTML.
- Núcleo compartilhado, 2.160 bytes.
- Registro espacial, 1.590 bytes.
- Renderizador do mapa, 8.041 bytes.
- Phaser, 1.196.122 bytes.

O service worker agora busca Phaser quando o mapa ou a animação clássica pede a biblioteca. Após uma resposta bem-sucedida, serve a cópia em cache caso a rede falhe. Em uma primeira visita sem rede, a animação clássica pode ficar indisponível até Phaser ser baixado. O conteúdo de leitura tem seu próprio precache.

## Medições pendentes

- Registrar solicitações, tamanho transferido e tempo de inicialização com cache frio e quente nas duas rotas.
- Medir tempo de quadro em desktop e celular durante arraste, zoom e troca de estágio. Avaliar a meta de 60 FPS e o fallback de 30 FPS por perfil e renderizador.
- Repetir trocas de estágio e saídas do mapa para verificar estabilidade de memória e descarte dos recursos.
- Conferir o fallback Canvas e o comportamento com movimento reduzido.

Em /world?diagnostico=1, o mapa exibe o renderizador, o perfil selecionado, FPS médio e P95 do intervalo entre quadros. Cada leitura usa uma janela de 120 intervalos e é reiniciada ao trocar a qualidade. Os números são locais e não são enviados a um servidor. O diagnóstico mede cadência observada do loop Phaser no navegador e serve para comparar a mesma sequência de ações no mesmo dispositivo. A coleta comparativa em desktop e celular continua pendente.

O perfil Automático reduz a densidade das correntes após duas janelas seguidas com média abaixo de 45 FPS e P95 acima de 25 ms. Pode reduzir de alta para média e de média para estática. A configuração manual não participa da adaptação. Trocar de perfil reinicia a adaptação, e ocultar a aba descarta a janela parcial. Os limiares ainda precisam de validação em dispositivos reais.

Os bosques usam massas de cor na visão geral. A partir de zoom 1,6, a camada de detalhe revela árvores individuais e sombras. A mudança de visibilidade usa o mesmo ponto de controle para aproximação automática, botões, roda, teclado e pinça. Os marcadores históricos continuam disponíveis em ambos os níveis. O teste cobre o limiar de zoom. A diferença de custo de renderização ainda precisa ser medida.

No navegador desktop integrado, WebGL em Automático registrou 60,0 FPS médios e P95 de 17,1 ms na janela inicial do Neolítico. Durante a verificação da comparação guiada, o diagnóstico exibiu 60,0 FPS e P95 de 17,4 ms ao chegar à Mesopotâmia. Cada número vem de uma janela de 120 intervalos. Essas amostras pontuais não cobrem interação sustentada, estabilidade de memória ou o fallback Canvas.

O diagnóstico em /world?diagnostico=1&renderizador=canvas força Canvas para reproduzir o caminho alternativo no mesmo navegador. Em desktop, a janela inicial em Canvas e perfil Automático registrou 60,0 FPS médios e P95 de 17,6 ms. A página exibiu um canvas, sincronizou a seleção de Mesopotâmia e aceitou o acionamento do controle de zoom sem erros de console. O teste forçado confirma o funcionamento do backend Canvas. A escolha automática em aparelho sem WebGL e a análise prolongada seguem pendentes.

O loop Phaser agora dorme quando o documento fica oculto ou quando a página entra no cache de navegação. Ao voltar, o mapa retoma a renderização e começa uma janela de medição nova. Se o navegador descarta a página, o aplicativo solicita ao Phaser a destruição do jogo e do canvas. Build, typecheck e testes passaram. A confirmação em runtime do ciclo de vida e a estabilidade após várias saídas e retornos seguem pendentes.

No navegador desktop, três saídas de Mesopotâmia para a timeline clássica seguidas de Voltar restauraram o mesmo evento e um único canvas em cada rodada. As leituras após voltar mostraram 60,0 FPS médios, com P95 de 17,2, 17,5 e 17,5 ms. O console não registrou erros. Essa verificação cobre a retomada visível. Não inspecionou uso do cache de navegação, execução da aba oculta ou memória de texturas.

A base estática do mapa é rasterizada na inicialização em uma textura Phaser de 960 × 540. O terreno substitui comandos gráficos repetidos por uma imagem renderizada a cada quadro. As intervenções e os efeitos seguem em camadas separadas. As janelas iniciais no Neolítico registraram 60,0 FPS em WebGL e Canvas, com P95 de 17,2 e 17,4 ms, respectivamente. Sem comparação controlada em hardware mais lento, essas amostras confirmam funcionamento e não quantificam ganho.
