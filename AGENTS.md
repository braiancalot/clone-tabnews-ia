# AGENTS.md

## Contexto

O objetivo final é um clone do [TabNews](https://tabnews.com.br) construído com agentes de IA.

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

## Fluxo de trabalho

- Seguir o GitHub Flow: nunca commitar direto na `main`; toda mudança passa por uma branch e um PR.
- Criar a branch sempre a partir da `main` atualizada (`git switch main && git pull` antes de `git switch -c <branch>`).
- Depois do merge, apagar a branch local e a remota.

## Testes

- Toda rota precisa de um teste E2E que acessa o servidor e o banco de verdade, sem mocks: o teste faz requisições HTTP ao servidor iniciado pelo `tests/global-setup.js`, e o servidor consulta o Postgres do Docker.
- Os testes de rotas da API ficam em `tests/` espelhando o caminho da rota, com um arquivo por método (ex.: `tests/api/v1/status/get.test.js`).
