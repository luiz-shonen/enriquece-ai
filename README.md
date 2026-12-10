# Enriquece aí

As finanças da casa, fáceis de ver no celular. Receitas e despesas do mês, despesas fixas lançadas sozinhas todo mês, o que falta pagar e o que já venceu, por mês, trimestre, semestre ou ano, com dicas de onde economizar. Nasceu para substituir uma planilha do Notion que era difícil de ler no celular.

Mesma arquitetura e design system do Organiza aí (Angular 22 + Material 22 + Firebase), com a paleta "Cofre Claro".

## Telas

| Rota             | Tela          | O que faz                                                                                                                   |
| ---------------- | ------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `/`              | Painel        | Saldo previsto, receitas, despesas, falta pagar, vencidas, dicas, gastos por categoria e gráfico mês a mês                  |
| `/lancamentos`   | Lançamentos   | Todos os lançamentos do período: filtros, busca, agrupamento, colunas escolhidas; cartões no celular e tabela no computador |
| `/fixas`         | Fixas         | Despesas e receitas fixas (com parcelas), quanto da receita elas levam                                                      |
| `/ajustes`       | Ajustes       | Tema, colunas, agrupamento, lançamento automático, categorias (com limite mensal) e formas de pagamento                     |
| `/login`         | Entrar        | Google, ou "Experimentar sem conta" (demonstração com dados de exemplo, só no navegador)                                    |
| `/design-system` | Design system | Catálogo `Enr*` (super admins)                                                                                              |

## Stack

| Camada    | Tecnologia                                  |
| --------- | ------------------------------------------- |
| Framework | Angular 22 (Standalone Components, Signals) |
| UI        | Angular Material 22 por trás dos `Enr*`     |
| Backend   | Firebase (Firestore, Auth, PWA/NGSW)        |
| Qualidade | ESLint, Stylelint, Prettier, UI contracts   |
| Testes    | Vitest 4, Playwright, Firestore emulator    |
| Git hooks | Husky, lint-staged, commitlint              |

## Estrutura

```
src/app/
├── core/
│   ├── models/finance.model.ts   # Transaction, RecurringRule, Category, PaymentMethod, Wallet, Period…
│   ├── services/finance.service.ts  # a carteira ao vivo e todas as gravações
│   ├── services/period.service.ts   # o período na tela (compartilhado entre Painel e Lançamentos)
│   ├── utils/                    # dinheiro, períodos, resumo, fixas, dicas (puros e testados)
│   └── demo/                     # "Experimentar sem conta"
├── features/                     # dashboard, transactions, recurring, settings, auth, design-system
└── shared/
    ├── components/transaction-item/
    └── ui/                       # design system Enr* (tokens, finance/, drawer/, …)
```

Dados: `wallets/{uid}` com `transactions`, `recurring`, `categories` e `paymentMethods`. Regras e decisões em [`docs/knowledge/decisions/money-and-wallets.md`](docs/knowledge/decisions/money-and-wallets.md).

## Rodar

```bash
npm ci
npm start            # http://localhost:4200 → "Experimentar sem conta"
```

### Firebase (ainda por criar)

O projeto Firebase `enriquece-ai` ainda não existe; até lá use a demonstração. Para ligar:

1. Crie o projeto no Firebase, ative Authentication (Google) e Firestore.
2. Troque os ids em `src/environments/firebase-config.ts` e em `.firebaserc`.
3. Copie `public/runtime-config.example.js` para `public/runtime-config.js` com a chave web.
4. `npm run deploy` publica hosting, regras e índices.

## Comandos

```bash
npm run quality        # ESLint + Stylelint + UI contracts + testes de scripts + Prettier
npm test -- --watch=false
npm run test:rules     # regras do Firestore no emulador (precisa de Java 21+)
npm run test:e2e       # Playwright, Desktop Chrome + Pixel 5, porta 4310
npm run build
```
