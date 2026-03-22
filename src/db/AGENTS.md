# DB patterns

- `src/db` concentra conexão, schema, seeds e helpers de acesso a dados.
- Mantenha schema e queries independentes de UI.
- Não importe `src/db/queries` direto em páginas/componentes quando existir router tRPC para esse fluxo.
- Prefira helpers pequenos, tipados e reutilizáveis para serem consumidos pelos procedures.
- Fallbacks e formatação de apresentação devem ficar fora da camada de banco.
- Mudanças de modelo persistente devem nascer ou ser atualizadas junto de uma spec em `specs/*.md`.
