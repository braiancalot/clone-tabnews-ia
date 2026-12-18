# Playbook: agent version

Detailed log of the steps taken in the `clone-tabnews-ia` project, in order, so the same technical foundation can be replicated in another project. Each step has the goal, the prompt used (verbatim, in Portuguese, original typos kept), what was done, the decisions and the pitfalls.

**How to use:** run the steps in order, one at a time. Adapt names, versions and copy to the new project, but keep the same tools. Before each step, check the installed version and follow its official docs (usually under `node_modules/<package>/`), not what you remember from older versions.

**Original environment:** Ubuntu 24.04 on WSL2 with WSLg, Node 24, GitHub repository with direct pushes to `main`.

---

## 1. Set up Claude Code

- **Commands:** `/config` and `/terminal-setup`.
- **Goal:** get the terminal ready (for example, Shift+Enter for a new line) before working.

## 2. A simple site to test the environment

- **Goal:** have anything running to validate the repository, environment and deploy. The content does not matter and is thrown away later.
- **Prompt:** written by the user. It was a notification sound generator in a single `index.html`, served with `python3 -m http.server`.
- **When replicating:** any static page works.

## 3. Migrate to Next.js with a pinned version

- **Prompt:**
  > Migre este site para o Next.js versão 16.2.12, da forma mais simples possível, com o minimo de codigo necessário. seguindo as convenções modernas do Next.js. Aproveite e deixe o código todo em ingles, mas interface em PTBR mesmo
- **What was done:**
  - `package.json` written by hand, with `next@16.2.12`, `react` and `react-dom` and the `dev`, `build` and `start` scripts.
  - App Router with `app/layout.js`, `app/page.js` and `app/globals.css`, in plain JavaScript (no TypeScript, no Tailwind).
  - `.gitignore` with `node_modules/`, `.next/` and `next-env.d.ts`.
  - Checked with `npm run build` and `npm start`.
- **Follow-up:**
  > Pode apagar o index.html, commitar tudo e mandar para a main do github
- **Commit:** `Migrate tone picker to Next.js 16.2.12`.

## 4. Let the agent discover the project and document it (CLAUDE.md → AGENTS.md)

- **Prompts, in sequence:**
  1. > Que projeto é esse que estamos construindo?
  2. > Crie um arquivo CLAUDE.md no diretorio desse projeto e coloque dentro dele o que você acabou de descrobrir
     >
     > Sibre sua hipotese, isso mesmo, essa implementação inciial é apenas para testar o ambiente, deploy, etc..
  3. > Crie um arquivo AGENTS.md no diretorio desse projeto e copie para denttro dele o conteudo do CLAUDE.md. DEpois remova o conteudo do CLAUDE.md e no lugar dele apenas importe o novo arquivo da seguinte forma: @AGENTS.md
  4. > Remova do agents.md as informações que têm prazo de validade curto, como a que fala sobre o estado atual do projeto e também as que não são genéricas o suficiente para serem úteis em todas as sessões e para todos os agentes.
  5. Fine-tuning: drop code and UI details, keep "minimal code and modern Next.js conventions".
  6. > Envie essas alterações para a branch principal do repositório remoto do GitHub.
- **Result:** `CLAUDE.md` contains only `@AGENTS.md`. `AGENTS.md` holds the context (TabNews clone built with AI agents), the stack, the commands and the conventions.
- **Why:** `AGENTS.md` is read by any agent, not only Claude. The file should hold only what applies to every session.
- **Commit:** `Add AGENTS.md with project instructions and import it from CLAUDE.md`.

## 5. "Under construction" page

- **Prompt:**
  > Substitua a página inicial e todo o site, na verdade, por uma página "Em Construção" com a frase: "Estamos neste exato momento reconstruindo o TabNews, um lugar na internet para quem trabalha com tecnologia e precisa consumir conteúdos com valor concreto". Embaixo dela, mostra o total de conteúdos publicados no Tabnews, lido da API pública a cada acesso. e coloque um link para o site oficial. Ao carregar, a página deve disparar uma animação de confete com a biblioteca react-confetti.
- **What was done:**
  - The old code was removed.
  - `npm install react-confetti`.
  - `app/page.js` became a Server Component that fetches `https://www.tabnews.com.br/api/v1/contents?per_page=1&strategy=new` and reads the total from the `x-pagination-total-rows` header. If the API fails, it shows a message.
  - The confetti lives in a separate Client Component, `app/Celebration.js`.
- **See it running:** "roda o dev server para eu ver", which runs `npm run dev`.
- **Commit:** `Replace tone picker with TabNews under-construction page`.

## 6. Install Chrome and the Chrome DevTools MCP

- **Prompt:**
  > instale o Google Chrome e adicione o mcp do Chorme devtools no escopo do usuário, configurado para esse ambiente.
- **Commands:**
  ```bash
  claude mcp add chrome-devtools --scope user -- npx -y chrome-devtools-mcp@latest
  wget -O /tmp/chrome.deb https://dl.google.com/linux/direct/google-chrome-stable_current_amd64.deb
  sudo apt install -y /tmp/chrome.deb && google-chrome --version
  ```
- **Decisions:**
  - `user` scope: the MCP applies to every project and stays out of the repository.
  - With WSLg, Chrome opens a visible window on Windows, so `--headless` is not needed. To run without a window or isolate the profile, add `--headless` and/or `--isolated`.
- **Pitfalls:**
  - The agent cannot run `sudo` with a password, not even through `!`. The user has to run `apt install` in a separate terminal.
  - Restart Claude Code to load the `mcp__chrome-devtools__*` tools and check with `/mcp`.

## 7. Measure performance (baseline)

- **Prompt:**
  > Meça a performance da nossa pagina incial no navegador da forma que um visitante veria ela.
- **How it was measured:**
  - Production build (`npm run build` + `npm start` on a free port), not the dev server.
  - With the MCP: a new tab with no cache, `performance_start_trace` with no throttling, then mobile emulation (slow 4G, 4x CPU) and another trace.
  - `performance_analyze_insight`, network requests and console were also checked.
  - Metrics: TTFB, LCP, CLS, TBT and compressed JS downloaded.
- **Pitfalls:**
  - A port may be taken by an old server from another folder. Check with `ss -ltnp` and `readlink /proc/<pid>/cwd`.
  - Shut the server down at the end.

## 8. Install the Vercel skill

- **How it was done:** from the terminal, with no recorded prompt. The `vercel-react-best-practices` skill comes from `vercel-labs/agent-skills` (`skills/react-best-practices`), via the `skills` CLI (`npx skills add vercel-labs/agent-skills`, picking that skill).
- **Generated structure, all committed:**
  - `.agents/skills/vercel-react-best-practices/`, with the content.
  - `.claude/skills/vercel-react-best-practices`, a symlink to the folder above.
  - `skills-lock.json`, with the source and hash.
- **Commit:** `Add vercel-react-best-practices agent skill`, separate from the page commit.

## 9. Review performance with the skill and measure again

- **Prompt that worked:**
  > Revise a página inicial em busca de melhores de performance e aplique o que fizer sentido, usando a SKILL da vercel
- **Lesson:** the first version, without "usando a SKILL da vercel", made the agent review on its own without loading the skill. Name the skill.
- **What was applied:**
  - `fetch` with `next: { revalidate: 60 }` instead of `cache: "no-store"`. The route became static, refreshed every 60 s.
  - `signal: AbortSignal.timeout(3000)` on the `fetch`.
  - `react-confetti` loaded via `next/dynamic` with `ssr: false`.
  - Passive `resize` listener.
  - The confetti respects `prefers-reduced-motion`.
  - The component unmounts when the animation ends (`onConfettiComplete`).
- **Comparison:**
  > Meça novamente a performance da pagina inicial e compare com os resultados de antes
- **Result:**
  - Desktop: TTFB went from ~63 ms to ~6 ms and LCP from 136 ms to 77 ms.
  - Slow mobile: practically unchanged, because the network is the bottleneck.
  - Present the comparison as a before/after table and call out what is noise.

## 10. ESLint

- **Prompt:**
  > Configure o ESLint neste projeto seguindo a documentação oficial do Next.js. Ainda não corrija os erros.
- **What was done:**
  - Docs read from `node_modules/next/dist/docs/01-app/03-api-reference/05-config/03-eslint.md`.
  - `npm i -D eslint eslint-config-next@<same version as next>`.
  - Flat config in `eslint.config.mjs`, with `defineConfig` and `globalIgnores` from `eslint/config` and `...nextVitals` from `eslint-config-next/core-web-vitals`.
  - Ignores: `.next/**`, `out/**`, `build/**`, `next-env.d.ts`.
  - Script `"lint": "eslint"`.
  - `AGENTS.md` updated (stack and commands).
- **Follow-up question:** "teve algum problema no codigo que precisa ser corrido para se adequar?". Run the linter and report.

## 11. Prettier

- **Prompt:**
  > Configure o Prettier neste projeto e formate os arquivos
- **What was done:**
  - `npm i -D --save-exact prettier` and `npm i -D eslint-config-prettier`.
  - `.prettierrc` with `{}` (default config).
  - `.prettierignore` with `.agents/`, `.claude/`, `skills-lock.json` and `package-lock.json`, so third-party and generated files are not reformatted.
  - In `eslint.config.mjs`, `import prettier from "eslint-config-prettier/flat"` added after `...nextVitals`.
  - Scripts `"format": "prettier . --write"` and `"format:check": "prettier . --check"`.
  - Run the formatter and update `AGENTS.md`.
- **Follow-up:** "faça o commit e push na main".
- **Commit:** `Configure ESLint and Prettier`.

## 12. Pre-commit with Husky and lint-staged

- **Prompt:**
  > Configure um hook de pre-commit com o Husky e o lint-staged, que rode o ESLint e Prettier. Siga a documentação oficial da versão instalada. No fim, teste num clone temporario casos de erro e de sucesso na formatação e no lint e me mostre o resultado.
- **What was done:**
  - `npm install --save-dev husky lint-staged`.
  - Docs read from the `README.md` files in `node_modules/husky` and `node_modules/lint-staged`.
  - `npx husky init`, which creates `.husky/pre-commit` and the `"prepare": "husky"` script.
  - `.husky/pre-commit` containing only `npx lint-staged`.
  - `.lintstagedrc.json`:
    ```json
    {
      "*.{js,jsx,mjs,cjs}": ["eslint --fix", "prettier --write"],
      "!(*.{js,jsx,mjs,cjs})": "prettier --ignore-unknown --write"
    }
    ```
- **Test:**
  - `git clone` of the repository into a temporary folder, `npm install` and a test author via `GIT_AUTHOR_*` variables.
  - Cases tested: a badly formatted file (fixed automatically), a lint error (commit blocked) and a clean file (passes).
  - Show the output of each case.
- **Follow-up:** "faça commit e push na main".
- **Commit:** `Add pre-commit hook with Husky and lint-staged`.

## 13. Linting workflow on GitHub Actions

- **Prompts, in sequence:**
  1. > Crie um workflow do GitHub Actions que rode as verificações do ESLint e Prettier nos pull requests
  2. > Crie um workflow do GitHub Actions que rode as verificações do ESLint e Prettier nos pull requests. Use as versões mais recentes das actions.
  3. > Abra um pull request com um erro do ESLint e outro do Prettier
- **What was done:**
  - `.github/workflows/linting.yaml`, triggered `on: pull_request`, with two parallel jobs, `eslint` and `prettier`.
  - Each job: `actions/checkout@v7`, `actions/setup-node@v7` with `node-version: lts/*` and `cache: npm`, `npm ci`, then `npm run lint` or `npm run format:check` (the script from step 11).
  - Latest versions checked with `gh api repos/actions/<name>/releases/latest --jq .tag_name` (checkout v7.0.1, setup-node v7.2.0). Use the major tag (`@v7`).
  - Both commands run locally before committing.
- **Test:**
  - A branch with the workflow commit plus a second commit with intentional errors in `app/page.js`: an ESLint error (`let module = ...`, rule `@next/next/no-assign-module-variable`) and a Prettier error (bad formatting).
  - Open a PR with `gh pr create` and check that both jobs fail.
- **Decisions and pitfalls:**
  - The first version used `@v4` from memory. Ask for the latest versions explicitly, or check the releases.
  - Most `eslint-config-next` rules (like `no-unused-vars`) are warnings, and `eslint` only fails on errors. Pick a rule that is an `error` for the test.
  - The pre-commit hook from step 12 blocks or auto-fixes the intentional errors, so the test commit skips it with `--no-verify`.
- **Commit:** `Add linting workflow for pull requests`.

## 14. Ruleset to require the checks on `main`

- **Prompt:** none. The user created it by hand in the GitHub UI (Settings → Rules → Rulesets → New branch ruleset). The agent then read it back to document it:
  > Primeiro, eu quero que você veja se você consegue ver essa regra e tudo que eu botei nela.
- **Configuration** (read with `gh api repos/<owner>/<repo>/rulesets` and `gh api repos/<owner>/<repo>/rulesets/<id>`):
  - Name `main`, target `branch`, enforcement `active`.
  - Target branches: `~DEFAULT_BRANCH`.
  - Bypass list: empty, so not even the owner can bypass.
  - Rules:
    - `deletion`: blocks deleting the branch.
    - `non_fast_forward`: blocks force pushes.
    - `pull_request`: a PR is required, with 0 approvals. Allowed merge methods: merge, squash and rebase. Other review options off, except `require_extra_approval_for_unattributed_changes`, which was on.
    - `required_status_checks`: `ESLint` and `Prettier` (the job names from step 13), from GitHub Actions (`integration_id` 15368). `strict_required_status_checks_policy` (require the branch to be up to date) off.
- **Decisions and pitfalls:**
  - The required check names are the job `name:` values in the workflow. The checks must have run at least once (step 13's PR) to show up in the UI picker.
  - From this step on, direct pushes to `main` are blocked. Every change goes through a branch and a PR.
  - The agent can read rulesets with `gh api`, so ask it to read them back instead of describing the setup by hand.
- **Commit:** documentation only, recording the ruleset in this playbook.

## 15. Vitest tests and the tests workflow

- **Prompts, in sequence:**
  1. > Configure o Vitest com um comando que faça o build e verifique que a home retorna 200 e mostra "Em Construção" e que um endereço que não existe retorna 404. No fim, o comando deve desligar o servidor.
  2. > quebre o teste de proposito para ver se ta funcioanndo mesmo
  3. > Coloque o npm test no CI, depois abra um PR com a home quevbrada de proposito e acompanhe os checks
- **What was done:**
  - `npm install --save-dev vitest` (5.1.2).
  - `"test": "next build && vitest run"` in `package.json`. If the build fails, the tests do not run.
  - `vitest.config.mjs` with only `test.globalSetup: "./tests/global-setup.js"`.
  - `tests/global-setup.js`: spawns `node node_modules/next/dist/bin/next start -p 3100`, polls the URL with `fetch` until it answers (30 s limit), shares the URL with `provide("baseUrl", ...)` and returns a teardown that calls `server.kill()`. Vitest runs the teardown even when tests fail.
  - `tests/pages.test.js`: reads the URL with `inject("baseUrl")`. `GET /` must return 200 and match `/>\s*em construção\s*</i`; `GET /pagina-que-nao-existe` must return 404.
  - `npm test` added to the commands list in `AGENTS.md`.
  - `.github/workflows/tests.yaml`: `on: pull_request`, job `vitest` named `Vitest`, same steps as the linting workflow (`checkout@v7`, `setup-node@v7` with `lts/*` and npm cache, `npm ci`), then `npm test`.
- **Test:**
  - Locally: change the badge in `app/page.js` to "Em reforma", run `npm test`, check that it fails with exit code 1 and that port 3100 is free afterwards (`ss -ltnp`), then `git checkout app/page.js`.
  - In CI: a branch with the setup commit plus a second commit that breaks the badge. Open a PR and check that `Vitest` fails while `ESLint` and `Prettier` pass.
- **Decisions and pitfalls:**
  - Port 3100 instead of 3000, so the tests do not clash with an open `npm run dev`.
  - Spawn Next with `process.execPath` and the Next bin directly, not through `npx` or `npm start`, so that `kill()` stops the server itself and not only a wrapper process.
  - The first assertion (`/em construção/i` anywhere in the HTML) kept passing with the badge removed, because `metadata.title` in `app/layout.js` is "TabNews - Em construção". Only breaking it on purpose revealed this. The fixed regex requires an element whose whole text is "Em construção".
  - The badge is lowercase "Em construção" in the HTML and shown uppercase by CSS (`text-transform`), so the match ignores case.
  - The intentional break is a normal commit: the pre-commit hook passes, because changing text breaks no lint or formatting rule.
- **Commit:** `Add Vitest tests for the home and 404 pages`.

## 16. Local Postgres in Docker

- **Prompts, in sequence:**
  1. > Instale o Postgress 19.0 para o banco local, rodando no Docker, com as credencias num .env.development.
  2. > pode tentar novamente, recusei sem querer
- **What was done:**
  - Checked that the image exists with `docker manifest inspect postgres:19.0-alpine`.
  - `infra/compose.yaml`:
    ```yaml
    name: clone-tabnews-ia

    services:
      database:
        image: postgres:19.0-alpine
        env_file:
          - ../.env.development
        ports:
          - "5432:5432"
        healthcheck:
          test: ["CMD-SHELL", "pg_isready -h localhost -U $$POSTGRES_USER"]
          interval: 1s
          timeout: 5s
          retries: 30
    ```
  - `.env.development` with `POSTGRES_HOST=localhost`, `POSTGRES_PORT=5432`, `POSTGRES_USER=local_user`, `POSTGRES_PASSWORD=local_password` and `POSTGRES_DB=local_db`. It is committed: the credentials are local only, and CI needs the file.
  - Scripts `"services:up": "docker compose -f infra/compose.yaml up -d --wait"` and `"services:down": "docker compose -f infra/compose.yaml down"`, also listed in `AGENTS.md`.
  - Checked with `docker compose -f infra/compose.yaml exec database psql -U local_user -d local_db -c "select version();"`.
- **Decisions and pitfalls:**
  - **Set `name:` in the compose file.** Without it, Compose names the project after the folder (`infra`). Another project on the same machine also had `infra/compose.yaml` with a `database` service, so `up` recreated that project's container (`postgres-dev`, Postgres 16). Its data survived in an anonymous volume, but the container was gone.
  - The `healthcheck` lets `up --wait` return only when Postgres accepts connections. `pg_isready -h localhost` uses TCP, so it does not report ready during the image's init phase, which listens only on the Unix socket. `$$` escapes Compose interpolation, so the variable is read inside the container.
  - A container created while port 5432 was taken started later without the port published. `up -d --force-recreate` fixed it. Check with `docker port <container>`.
  - The agent was not allowed to run `docker rm` or `docker volume rm`, so the user ran them with `!`.
- **Commit:** `Add local Postgres with Docker Compose`.

## 17. `/api/v1/status` route with an E2E test

- **Prompt:**
  > Crie a rota /api/v1/status, que deve retornar a data e hora atual, e também a versão, o maximo de conexões e as conexões abertas do banco de dados. Toda rota precisa de um teste E2E, que acessa o servidor e o banco de verdade. Regiostre essa regra no AGENTS.md
- **What was done:**
  - `npm install pg` (8.23.1).
  - `infra/database.js` exports `query(text, values)`: creates a `pg` `Client` from the `POSTGRES_*` variables, connects, runs the query and always calls `end()` in a `finally`.
  - `app/api/v1/status/route.js` exports `GET`, which runs `SHOW server_version;`, `SHOW max_connections;` and `SELECT count(*)::int AS count FROM pg_stat_activity WHERE datname = $1;` (with `POSTGRES_DB`), then returns:
    ```json
    {
      "updated_at": "<new Date().toISOString()>",
      "dependencies": {
        "database": {
          "version": "19.0",
          "max_connections": 100,
          "opened_connections": 1
        }
      }
    }
    ```
  - `tests/api/v1/status/get.test.js`: `fetch` to the route, expects 200, checks that `updated_at` round-trips through `new Date(...).toISOString()` and that `dependencies.database` equals exactly the values above.
  - `tests/global-setup.js` calls `process.loadEnvFile(".env.development")` before spawning the server.
  - `.github/workflows/tests.yaml` runs `npm run services:up` before `npm test`.
  - `AGENTS.md` gets a `## Testes` section: every route needs an E2E test with no mocks, which makes HTTP requests to the server started by `tests/global-setup.js` while the server queries the Docker Postgres. API route tests mirror the route path in `tests/`, one file per method.
- **Decisions and pitfalls:**
  - `next start` runs in production mode and does not load `.env.development` on its own, so the test server had no credentials. The global setup loads the file into `process.env`, and the spawned server inherits it.
  - Opening one connection per query keeps `opened_connections` at exactly 1 during the request, which makes it testable.
  - Route handlers are dynamic by default in Next.js 16. The build shows `ƒ /api/v1/status`, so the data is not frozen at build time.
  - `npm test` now needs the database running (`npm run services:up`), locally and in CI.
- **Commit:** `Add /api/v1/status route with E2E test`.

## 18. Vitest plugin for ESLint

- **Prompts, in sequence:**
  1. > Adicione o plugin do Vitest ao ESLint
  2. > Abra um PR com a rota retornando a versão errada do banco de proposito, e com um teste novo sem expect, e acompanhe os checks.
- **What was done:**
  - `npm install -D @vitest/eslint-plugin` (1.6.28). Its `typescript` peer dependency is optional.
  - In `eslint.config.mjs`, `import vitest from "@vitest/eslint-plugin"` and, after `...nextVitals`, a block limited to the tests:
    ```js
    {
      files: ["tests/**"],
      ...vitest.configs.recommended,
    },
    ```
  - Checked with `npx eslint --print-config tests/pages.test.js` (the rules are prefixed `vitest/`) and by piping a test with `test.only` and no `expect` into `npx eslint --stdin --stdin-filename tests/tmp.test.js`, which reported `vitest/expect-expect` and `vitest/no-focused-tests`.
- **Test:**
  - A branch with the commits of steps 16, 17 and 18, plus a commit that makes the route return a wrong `version` and adds a test with no `expect`.
  - Open a PR and check that `Vitest` fails on the version and `ESLint` fails on `vitest/expect-expect`, while `Prettier` passes.
- **Decisions and pitfalls:**
  - The pre-commit hook would block the test with no `expect`, so the breaking commit skips it with `--no-verify`.
- **Commit:** `Add Vitest plugin to ESLint`.

## 19. Neon Postgres on Vercel Preview and Production

- **Prompts, in sequence:**
  1. > Cadastrei na Vercel a DATABASE_URL de um banco Postgress do Neon para o Preview. Quando ela existir, prefira ela em vez das credenciais sepadas, e adicione suporte a SSL. Faça o commit e push e quando o deploy terminar me devolva o link da rota /api/v1/status do preview
  2. > Funcinou. Já cadastrei tmb a variavel para o banco de produção. Faça o merge e teste a rota no dominio de produção
  3. > Sim. Pode voltar pra main local atualiza e apagar a branch remota e local que foi mergeada se ainda não fez
- **Before each prompt (by hand):** create a Postgres database on Neon and add its connection string as `DATABASE_URL` in the Vercel project settings, scoped to the environment (Preview first, then Production).
- **What was done:**
  - `infra/database.js` gets `getClientConfig()`: if `DATABASE_URL` is set, returns `{ connectionString: process.env.DATABASE_URL, ssl: true }`; otherwise the same `POSTGRES_*` config as before. `query()` builds the `Client` from it.
  - `app/api/v1/status/route.js`: the opened connections query uses `WHERE datname = current_database()` instead of `$1` with `POSTGRES_DB`.
  - Local tests still pass against the Docker Postgres (no `DATABASE_URL` locally).
  - Push the branch; Vercel builds a Preview deploy, and `/api/v1/status` on it shows the Neon database.
  - Merge the PR with a merge commit (`gh pr merge 3 --merge`, same method as the earlier PRs), wait for the Vercel production deploy and `curl` `/api/v1/status` on the production domain (the repository homepage, `https://clone-tabnews-ia-iota-gray.vercel.app`). It returned 200 with `"version": "19.0 (d8408e8d)"` and `"max_connections": 901`, values from Neon (the local Docker returns `"19.0"` and `100`).
  - Back on `main`: `git switch main`, `git pull --ff-only`, confirm the branch is in `git branch --merged main`, then `git push origin --delete <branch>`, `git branch -d <branch>` and `git fetch --prune`.
- **Decisions and pitfalls:**
  - With only `DATABASE_URL` set, `POSTGRES_DB` is undefined on Vercel, so `datname = $1` would count 0 connections. `current_database()` works for both setups.
  - Vercel reports deploys as commit statuses (context `Vercel`), not as GitHub Deployments. Watch them with `gh api repos/<owner>/<repo>/commits/<sha>/statuses`.
  - Preview deploys are behind Vercel Authentication: without a login the URL returns 302, so the agent could not check the preview itself and the user opened it in the browser. The production domain is public.
  - `clone-tabnews-ia.vercel.app` also answered, but the project's production domain is the one in the repository homepage. Check the domain before testing on it.
  - Neon requires SSL. `ssl: true` verifies the certificate, which works because Neon uses a publicly trusted one. SSL is not turned on for the local Docker Postgres, which has no SSL.
- **Commit:** `Prefer DATABASE_URL with SSL for database connection`.
