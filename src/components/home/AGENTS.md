# Home patterns

- A homepage deve priorizar Server Components para buscar dados e iniciar carregamento cedo.
- Para blocos de dados assíncronos, use `Suspense` com skeletons dedicados e discretos.
- Quando um número precisar animar após o carregamento, use `@number-flow/react` em um client component pequeno e isolado.
- Mantenha a `HeroCodeInput` focada na interação do editor; métricas e blocos de dados entram por composição.
- Preserve o visual atual: terminal-like, mono, enxuto e escuro.
