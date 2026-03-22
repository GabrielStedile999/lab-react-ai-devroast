# tRPC patterns

- `src/trpc` concentra a camada de API tipada do projeto.
- Prefira routers de domínio pequenos e compose tudo em `src/trpc/routers/_app.ts`.
- Procedures devem retornar payloads prontos para a UI; não empurre transformação de dados para páginas/componentes.
- Valide inputs/outputs com `zod` quando fizer sentido.
- Em Next App Router, siga o padrão atual: provider cliente, proxy server-side, prefetch/hydration e route handler em `/api/trpc`.
- Para leituras em RSC, prefira prefetch no server e consumo com React Query no client apenas nas partes interativas.
