# Cobertura editorial

No checkout editorial, o inventário inicial registrou 338 cartões, 43 capítulos, 205 seções de origem e 75 seções sem cartão. Dos cartões, 32 tinham reescrita cadastrada e 35 tinham ilustração no manifesto editorial. A presença desses registros é uma métrica de cobertura estrutural.

Para atualizar os números e localizar os itens por ID:

```sh
node db/content-inventory.mjs > /tmp/history-timeline-content-inventory.json
npm run build
```

Após as reescritas e as ilustrações do capítulo 8, o build registrou 40 cartões com reescrita e 43 com ilustração referenciada.
