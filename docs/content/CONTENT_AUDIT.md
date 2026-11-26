# Inventário do catálogo histórico

A base de estudo é a cronologia integrada das frentes 1 e 2, derivada dos quatro livros PV História. O catálogo está em `public/events.json`, com identificador da seção, hierarquia e linha no Markdown de origem. `public/catalog-events.js` projeta os cartões, incluindo marcos extraídos de listas e quadros e suplementos com fonte própria.

Na abertura deste registro, o catálogo tinha 205 seções de origem, 338 cartões em 43 capítulos da interface e 75 seções sem cartão próprio. O inventário inclui essas 75 seções porque elas também podem conter conceitos, exercícios ou leituras que precisam de revisão.

Execute `node db/content-inventory.mjs` na raiz para extrair os registros individuais. A presença de um texto reescrito ou de uma imagem no manifesto comprova sua associação no catálogo. A conferência histórica exige evidência por item.
