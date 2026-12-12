# AGENTS.md

## Contexto

O objetivo final é um clone do [TabNews](https://tabnews.com.br) construído com agentes de IA, como parte do curso [curso.dev](https://curso.dev).

## Stack

- Next.js (App Router), React
- JavaScript puro (sem TypeScript ou Tailwind)
- ESLint com `eslint-config-next` (flat config em `eslint.config.mjs`)
- Prettier (config padrão), integrado ao ESLint via `eslint-config-prettier`

## Comandos

```bash
npm run dev     # servidor de desenvolvimento
npm run build   # build de produção
npm start       # serve o build
npm run lint    # roda o ESLint
npm run format  # formata o código com o Prettier
npm test        # faz o build e roda os testes (Vitest)
npm run services:up    # sobe o Postgres local no Docker (necessário para os testes)
npm run services:down  # derruba o Postgres local
```

## Convenções

- Manter o código mínimo e seguir as convenções modernas do Next.js.
- Commits e PRs sem linhas de atribuição a agentes de IA.
