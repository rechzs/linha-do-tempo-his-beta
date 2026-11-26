# Modelo do conteúdo

O Markdown de estudo no diretório outputs do workspace é a entrada do import.mjs. O importador converte títulos e linhas em seções com ID, pai, nível e posição da fonte. A cópia pública fica em public/events.json. A tabela timeline.catalog_entry mantém a ordenação utilizada na leitura opcional do PostgreSQL.

catalog-events.js transforma seções datáveis e referências em eventos navegáveis. O rótulo original da data acompanha um ano inicial e final numéricos. Anos negativos representam a.C. e os limites do intervalo sustentam a busca por ano. Capítulos de interface agrupam até oito eventos consecutivos do catálogo. Seu ID é o primeiro evento do grupo.

explanations.json e illustrations.json trazem complementos associados aos IDs. Os metadados de imagem incluem caminho, texto alternativo, dimensões, legenda, crédito e links quando disponíveis. As duas interfaces usam historical-content.js para aplicar os complementos e exibir a leitura.

world-stages.ts associa um subconjunto do catálogo a uma região e a pontos no mapa. As coordenadas são relativas ao desenho esquemático. O catálogo editorial permanece responsável pelos títulos, datas, texto e imagens.
