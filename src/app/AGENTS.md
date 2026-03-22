# App Router patterns

- `src/app` deve ficar fino: rotas, layouts e wiring do Next.
- Prefira Server Components por padrão nas páginas.
- Não acesse banco direto em rotas/páginas; use tRPC para dados da aplicação.
- Quando houver dados assíncronos de UI, prefira prefetch no server + hydration e `Suspense` com skeleton.
- Use `default export` apenas onde o Next exigir, como `page.tsx` e `layout.tsx`.
- Deixe a composição visual principal nos componentes de domínio fora de `src/app`.
