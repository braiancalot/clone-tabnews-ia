# Playbook

The order of what was done in this project, to repeat in a new one. The detailed version, meant to be handed to an agent, is in [`agent.md`](agent.md).

## Steps

1. **Set up Claude Code**: `/config` and `/terminal-setup` before starting.
2. **Any simple site**: only to test the environment, repository and deploy. The content does not matter.
3. **Migrate to Next.js with a pinned version**: minimal code, modern conventions, code in English and UI in PT-BR. Commit and push.
4. **Let the agent discover the project and document it**: ask "what project is this?", have it save the answer to `CLAUDE.md`, move the content to `AGENTS.md` (`CLAUDE.md` only imports `@AGENTS.md`) and trim it.
5. **A real "under construction" page**: the product tagline, live data from the public TabNews API, a link to the official site and confetti (`react-confetti`).
6. **Chrome + Chrome DevTools MCP** at user scope, so the agent can see the page in a browser.
7. **Measure performance the way a visitor sees it**: a baseline before optimizing.
8. **Install the `vercel-react-best-practices` skill** (`vercel-labs/agent-skills`) and commit it to the repository.
9. **Review performance using the skill**, apply what makes sense, measure again and compare with the baseline.
10. **ESLint** following the official Next.js docs, without fixing the errors yet.
11. **Prettier** integrated with ESLint (`eslint-config-prettier`), then format everything.
12. **Pre-commit with Husky + lint-staged** running ESLint and Prettier, tested in a temporary clone with failing and passing cases.
13. **GitHub Actions workflow** running ESLint and Prettier on every pull request, tested with a PR that has one error of each.
14. **Ruleset on `main`** (done by hand in the GitHub UI): a PR is required and the `ESLint` and `Prettier` checks must pass before merging. From here on, nothing is pushed directly to `main`.
15. **Vitest + CI**: `npm test` builds the app, starts the server, checks the home (200 and "Em construção") and a 404, then stops the server. Broken on purpose locally and in a PR to prove it fails.
16. **Local Postgres in Docker**: Postgres 19.0 with Docker Compose, credentials in `.env.development` and an explicit Compose project name so it does not clash with other projects.
17. **`/api/v1/status` route with an E2E test**: current time plus the database version, max connections and opened connections. New rule in `AGENTS.md`: every route needs an E2E test that hits the real server and database.
18. **Vitest plugin for ESLint**: recommended rules on `tests/**`. Tested with a PR that returns the wrong database version and adds a test with no `expect`, so both `Vitest` and `ESLint` must fail.
19. **Neon Postgres on Vercel Preview and Production**: `DATABASE_URL` registered by hand in Vercel for each environment. When it exists, the app uses it with SSL instead of the separate `POSTGRES_*` variables. Checked `/api/v1/status` on the preview, then merged and checked it on the production domain.

## Prompting lessons

- **Pinned version and official docs.** "Next.js versão 16.2.12", "siga a documentação oficial da versão instalada". This keeps the agent from using what it remembers about older versions.
- **Limit the scope.** "Da forma mais simples possível, com o mínimo de código", "ainda não corrija os erros". Each request does one thing, and the next step gets its own prompt.
- **Ask for proof.** "Teste num clone temporário casos de erro e de sucesso e me mostre o resultado". The agent hands over the evidence together with the change.
- **Measure before optimizing.** First "meça como um visitante veria", then "revise e aplique o que fizer sentido", and finally "meça novamente e compare".
- **Name the tool.** Asking only "revise a performance" made the agent ignore the skill. It worked with "usando a SKILL da Vercel".
- **Let the agent discover before documenting.** "Que projeto é esse?" and then "coloque no CLAUDE.md o que você acabou de descobrir". The docs come from the code, not from your memory.
- **Global instructions hold only what always applies.** "Remova o que tem prazo de validade curto e o que não é genérico o suficiente para todas as sessões e todos os agentes".
- **State the outcome, not the how.** "Configurado para esse ambiente", "da forma que um visitante veria". The agent inspects the environment and picks the setup.
- **Ask for the latest versions.** Without "use as versões mais recentes das actions", the agent wrote `@v4` from memory. With it, the agent checked the releases on GitHub and used `@v7`.
- **Break the test on purpose.** "Quebre o teste de propósito para ver se tá funcionando mesmo". The first test passed even with the text removed, because the page title also had it. A test you have never seen fail proves nothing.
- **Turn a requirement into a project rule.** "Toda rota precisa de um teste E2E [...] Registre essa regra no AGENTS.md". The rule is written down once and every later session and agent follows it.
- **One commit per topic.** Different things go in separate commits, for example the skill in one commit and the new page in another.
