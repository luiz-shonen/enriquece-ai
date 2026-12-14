# Enriquece aí

As finanças da casa, fáceis de ver no celular. Receitas e despesas do mês, despesas fixas lançadas sozinhas todo mês, dívidas com o quanto falta pagar, o que já venceu, por mês, trimestre, semestre, ano ou próximos 6 meses, com dicas de onde economizar. Nasceu para substituir uma planilha do Notion que era difícil de ler no celular.

**No ar:** https://luiz-shonen.github.io/enriquece-ai/ (ou "Experimentar sem conta", com dados de exemplo).

Mesma arquitetura e design system do Organiza aí (Angular 22 + Material 22), agora com **Supabase** (Postgres, login e tempo real).

## Telas

| Rota             | Tela          | O que faz                                                                                                                                   |
| ---------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`              | Painel        | Saldo previsto, receitas, despesas, falta pagar, vencidas, dicas, gastos por categoria e por forma de pagamento, dívidas, gráfico mês a mês |
| `/lancamentos`   | Lançamentos   | Todos os lançamentos do período: filtros, busca, agrupamento, colunas escolhidas; cartões no celular e tabela no computador                 |
| `/fixas`         | Fixas         | Despesas e receitas fixas (com parcelas), lançadas sozinhas no mês atual e no próximo                                                       |
| `/dividas`       | Dívidas       | Empréstimos, financiamentos e parcelamentos: quanto falta, parcelas pagas, última parcela, pagamento extra, quitar                          |
| `/ajustes`       | Ajustes       | Pessoas da casa (convite por e-mail), tema, colunas, categorias, formas de pagamento, importar do Notion                                    |
| `/login`         | Entrar        | Link por e-mail, senha, Google, ou "Experimentar sem conta"                                                                                 |
| `/design-system` | Design system | Catálogo `Enr*` (super admins)                                                                                                              |

Atalhos de período (como as visões do Notion): **Este mês, Mês que vem, Próximos 6 meses, Ano atual**.

## Estrutura

```
src/app/
├── core/
│   ├── data/            # FinanceBackend: SupabaseBackend (contas) e o cliente Supabase
│   ├── demo/            # DemoBackend e dados de exemplo ("Experimentar sem conta")
│   ├── models/          # Transaction, RecurringRule, Debt, Category, PaymentMethod, Wallet…
│   ├── services/        # FinanceService (tudo de dinheiro), AuthService, PeriodService…
│   └── utils/           # dinheiro, períodos, resumo, fixas, dívidas, dicas, importação do Notion
├── features/            # dashboard, transactions, recurring, debts, settings, auth, design-system
└── shared/              # componentes compartilhados e o design system Enr* (shared/ui)
supabase/
├── migrations/          # esquema, RLS e funções (ensure_wallet, convites)
└── tests/rls_smoke.sql  # teste das regras de acesso (roda no SQL Editor e desfaz tudo)
```

Regras de dinheiro, dívidas e importação: [`docs/knowledge/decisions/money-and-wallets.md`](docs/knowledge/decisions/money-and-wallets.md). Supabase e login: [`docs/knowledge/decisions/supabase-and-auth.md`](docs/knowledge/decisions/supabase-and-auth.md).

## Rodar

```bash
npm ci
npm start            # http://localhost:4200
```

Já aponta para o projeto Supabase (a chave anon é pública por design; o acesso é controlado por RLS).

## Deploy (CI/CD)

- **CI** (`.github/workflows/ci.yml`, em todo PR e push na `main`), os mesmos checks do Organiza aí: qualidade (Prettier, ESLint, Stylelint, contratos, testes de scripts, Vitest, build), regras de acesso do banco num Supabase local, Playwright (computador e celular), vídeos dos E2E alterados e **code review adversarial do Gemini** (3 atacantes tentam provar que o PR está errado, um juiz confere, o autor decide; `/review` num comentário roda de novo).
- **CD** (`.github/workflows/cd.yml`, em todo push na `main`): aplica as migrações novas no Supabase e publica no GitHub Pages.

Para o CD aplicar migrações sozinho, crie dois secrets no GitHub (Settings → Secrets and variables → Actions):

| Secret                  | Onde pegar                                                                 |
| ----------------------- | -------------------------------------------------------------------------- |
| `SUPABASE_ACCESS_TOKEN` | supabase.com → Account → Access Tokens → Generate new token                |
| `SUPABASE_DB_PASSWORD`  | A senha do banco definida ao criar o projeto (Project Settings → Database) |

Sem eles o deploy do site funciona normalmente e as migrações ficam para rodar à mão no SQL Editor.

Para o review do Gemini, crie também `GEMINI_PR_REVIEWS_API_KEY` (uma chave do Google AI Studio; pode ser a mesma do Organiza aí). Sem ela o job só avisa.

## Login: o que falta configurar

- **E-mails para outras pessoas:** o envio padrão do Supabase só entrega para o e-mail da sua conta Supabase e poucas mensagens por hora. Para a Jéssica entrar por link ou confirmar uma conta com senha, configure um SMTP (Authentication → Emails → SMTP, por exemplo Resend ou Brevo) ou ative o Google.
- **Google:** crie um cliente OAuth no Google Cloud (tipo "Aplicativo da Web", URI de redirecionamento `https://tzcjigcatgwhetbenhwz.supabase.co/auth/v1/callback`) e cole o Client ID e o Secret em Authentication → Sign In / Providers → Google.

## Comandos

```bash
npm run quality        # ESLint + Stylelint + contratos + testes de scripts + Prettier
npm test -- --watch=false
npm run test:e2e       # Playwright no modo demonstração, porta 4310
npm run test:db        # regras de acesso do banco (precisa de `npx supabase start` e Docker)
npm run review:local   # review adversarial do Gemini no terminal (GEMINI_API_KEY no .env.local)
npm run build
```
