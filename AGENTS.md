# Devroast

- App web de roast/análise de código construída com Next.js durante as aulas do evento NLW da Rocketseat.
- Priorize UI escura, tipografia mono, composição enxuta e fidelidade ao design vindo do Pencil.
- `src/components/ui` é só para primitivos reutilizáveis; componentes de domínio ficam fora dessa pasta.
- Use named exports em componentes compartilhados; `default export` só quando o Next exigir em rotas/layouts.
- Antes de implementar nova feature, crie ou atualize uma spec em `specs/*.md` seguindo `specs/AGENTS.md`.
- tRPC é a camada padrão de API/back-end do projeto; evite acessar queries do banco direto de páginas e componentes.
- Em integrações de dados no App Router, prefira Server Components com prefetch/hydration; use client components só quando houver necessidade real de interatividade/animação.
- Para estados de carregamento em dados de UI, prefira `Suspense` com skeletons em vez de spinners genéricos.
- Prefira dados estáticos/mocks simples até existir integração real com API; quando a integração existir, mantenha o contrato tipado e enxuto.
- Antes de finalizar mudanças: rode `npm run format`, `npm run check` e `npm run build`.
