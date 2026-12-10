import type { Category, Insight, Transaction } from '../models/finance.model';
import { isOverdue, summarize } from './finance.utils';
import { formatMoney, formatPercent } from './money.utils';
import { addMonths, daysUntil } from './period.utils';

export interface InsightInput {
  /** Every entry loaded: the period's and the months before it (for comparisons). */
  readonly transactions: readonly Transaction[];
  /** The months of the period on screen. */
  readonly months: readonly string[];
  readonly categories: readonly Category[];
  readonly today?: Date;
}

/** A change smaller than this (in cents) is noise, not news. */
const MIN_RELEVANT_CHANGE = 10_000;
/** How many months before the period are averaged for "more than usual". */
const HISTORY_MONTHS = 3;

function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

/**
 * Personal finance tips for a period, most urgent first. Pure: the same entries always give
 * the same tips, so they can be tested and explained ("por quê?").
 */
export function buildInsights(input: InsightInput): Insight[] {
  const today = input.today ?? new Date();
  const { transactions, months, categories } = input;
  const summary = summarize(transactions, months, today);
  const nameOf = (id: string | null) =>
    categories.find((c) => c.id === id)?.name ?? 'Sem categoria';
  const insights: Insight[] = [];
  const inPeriod = transactions.filter((t) => months.includes(t.month));

  // 1. Bills past their due day.
  const overdue = inPeriod.filter((t) => t.kind === 'despesa' && isOverdue(t, today));
  if (overdue.length > 0) {
    insights.push({
      id: 'overdue',
      tone: 'warning',
      title: `${plural(overdue.length, 'conta vencida', 'contas vencidas')}`,
      message: `${formatMoney(summary.overdueAmount)} passaram do vencimento: ${overdue
        .slice(0, 3)
        .map((t) => t.description)
        .join(', ')}${overdue.length > 3 ? '…' : ''}. Pague logo para evitar juros e multa.`,
    });
  }

  // 2. Bills due in the next 7 days.
  const dueSoon = inPeriod.filter(
    (t) =>
      t.kind === 'despesa' &&
      t.status === 'pendente' &&
      !!t.dueDate &&
      daysUntil(t.dueDate, today) >= 0 &&
      daysUntil(t.dueDate, today) <= 7,
  );
  if (dueSoon.length > 0) {
    const amount = dueSoon.reduce((sum, t) => sum + t.amount, 0);
    insights.push({
      id: 'due-soon',
      tone: 'info',
      title: `${plural(dueSoon.length, 'conta vence', 'contas vencem')} nos próximos 7 dias`,
      message: `Separe ${formatMoney(amount)} para ${dueSoon
        .slice(0, 3)
        .map((t) => t.description)
        .join(', ')}${dueSoon.length > 3 ? '…' : ''}.`,
    });
  }

  // 3. Spending more than earning.
  if (summary.income > 0 && summary.expense > summary.income) {
    insights.push({
      id: 'negative-balance',
      tone: 'warning',
      title: 'As despesas passam das receitas',
      message: `Faltam ${formatMoney(summary.expense - summary.income)} para fechar o período no azul. Veja abaixo onde dá para cortar.`,
    });
  } else if (summary.income > 0) {
    const savingRate = (summary.income - summary.expense) / summary.income;
    if (savingRate >= 0.2) {
      insights.push({
        id: 'saving-rate',
        tone: 'success',
        title: `Sobram ${formatPercent(savingRate)} das receitas`,
        message: `São ${formatMoney(summary.income - summary.expense)} livres. Que tal guardar ou investir parte antes de gastar?`,
      });
    } else if (savingRate < 0.1) {
      insights.push({
        id: 'saving-rate-low',
        tone: 'info',
        title: `Sobram só ${formatPercent(savingRate)} das receitas`,
        message:
          'Uma boa meta é guardar pelo menos 10% a 20% do que entra. Revise as despesas variáveis primeiro.',
      });
    }
  }

  // 4. Fixed costs eating most of the income (50/30/20 rule of thumb).
  if (summary.income > 0 && summary.fixedExpense / summary.income > 0.6) {
    insights.push({
      id: 'fixed-share',
      tone: 'warning',
      title: `As fixas levam ${formatPercent(summary.fixedExpense / summary.income)} das receitas`,
      message:
        'O recomendado é até 50% a 60%. Renegociar seguros, planos e assinaturas libera espaço todo mês.',
    });
  }

  // 5. A category well above its own average of the months before.
  const firstMonth = months[0];
  const history = Array.from({ length: HISTORY_MONTHS }, (_, i) => addMonths(firstMonth, -(i + 1)));
  const historyExpenses = transactions.filter(
    (t) => t.kind === 'despesa' && history.includes(t.month),
  );
  const historyMonthsWithData = new Set(historyExpenses.map((t) => t.month)).size;
  if (historyMonthsWithData > 0) {
    const spikes = summary.expenseByCategory
      .map((current) => {
        const before =
          historyExpenses
            .filter((t) => t.categoryId === current.categoryId)
            .reduce((sum, t) => sum + t.amount, 0) / historyMonthsWithData;
        const expected = before * months.length;
        return { current, expected, increase: current.total - expected };
      })
      .filter(
        (s) =>
          s.expected > 0 &&
          s.increase >= MIN_RELEVANT_CHANGE &&
          s.current.total / s.expected >= 1.3,
      )
      .sort((a, b) => b.increase - a.increase);
    for (const spike of spikes.slice(0, 2)) {
      insights.push({
        id: `spike-${spike.current.categoryId ?? 'none'}`,
        tone: 'warning',
        title: `${nameOf(spike.current.categoryId)} subiu ${formatPercent(spike.current.total / spike.expected - 1)}`,
        message: `Foram ${formatMoney(spike.current.total)}, ${formatMoney(spike.increase)} acima da sua média dos últimos meses. Vale economizar aqui.`,
      });
    }
  }

  // 6. One category holding a big share of the spending.
  const top = summary.expenseByCategory[0];
  if (top && summary.expenseByCategory.length > 2 && top.share >= 0.35) {
    const second = summary.expenseByCategory[1];
    insights.push({
      id: 'top-category',
      tone: 'info',
      title: `${nameOf(top.categoryId)} concentra ${formatPercent(top.share)} das despesas`,
      message: second
        ? `É ${(top.total / Math.max(second.total, 1)).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}× o que vai para ${nameOf(second.categoryId)}, a segunda maior. Pequenos cortes aqui rendem mais.`
        : 'Pequenos cortes aqui rendem mais do que em qualquer outra.',
    });
  }

  // 7. Budgets passed.
  const monthsCount = months.length;
  for (const category of categories) {
    if (!category.budget || category.kind !== 'despesa') continue;
    const spent = summary.expenseByCategory.find((c) => c.categoryId === category.id)?.total ?? 0;
    const limit = category.budget * monthsCount;
    if (spent > limit) {
      insights.push({
        id: `budget-${category.id}`,
        tone: 'warning',
        title: `${category.name} passou do limite`,
        message: `${formatMoney(spent)} de ${formatMoney(limit)} planejados (${formatMoney(spent - limit)} acima).`,
      });
    } else if (spent >= limit * 0.85) {
      insights.push({
        id: `budget-near-${category.id}`,
        tone: 'info',
        title: `${category.name} perto do limite`,
        message: `Já foram ${formatPercent(spent / limit)} dos ${formatMoney(limit)} planejados.`,
      });
    }
  }

  // 8. Many small fixed entries: subscriptions add up.
  const subscriptions = inPeriod.filter(
    (t) => t.kind === 'despesa' && t.nature === 'fixa' && t.amount <= 15_000 && !t.installment,
  );
  const subscriptionsPerMonth = new Set(subscriptions.map((t) => t.description)).size;
  if (subscriptionsPerMonth >= 4) {
    const monthly = subscriptions.reduce((sum, t) => sum + t.amount, 0) / monthsCount;
    insights.push({
      id: 'subscriptions',
      tone: 'info',
      title: `${subscriptionsPerMonth} assinaturas e pequenas fixas`,
      message: `Somam ${formatMoney(Math.round(monthly))} por mês (${formatMoney(Math.round(monthly * 12))} por ano). Cancele as que quase não usa.`,
    });
  }

  // 9. Debts taking a big share of what comes in.
  const debtPayments = inPeriod
    .filter((t) => t.kind === 'despesa' && t.debtId)
    .reduce((sum, t) => sum + t.amount, 0);
  if (summary.income > 0 && debtPayments / summary.income >= 0.3) {
    insights.push({
      id: 'debts-share',
      tone: 'warning',
      title: `As dívidas levam ${formatPercent(debtPayments / summary.income)} das receitas`,
      message: `São ${formatMoney(debtPayments)} no período. Acima de 30% aperta o orçamento: priorize quitar as de juros mais altos e evite novas parcelas.`,
    });
  }

  // 10. Installments ending: room in the budget soon.
  const ending = inPeriod.filter(
    (t) => t.kind === 'despesa' && t.installment && t.installment.current === t.installment.total,
  );
  if (ending.length > 0) {
    const freed = ending.reduce((sum, t) => sum + t.amount, 0);
    insights.push({
      id: 'installments-ending',
      tone: 'success',
      title: `${plural(ending.length, 'parcelamento termina', 'parcelamentos terminam')}`,
      message: `${ending.map((t) => t.description).join(', ')}: são ${formatMoney(freed)} a mais por mês depois disso.`,
    });
  }

  const order: Record<Insight['tone'], number> = { warning: 0, info: 1, success: 2 };
  return insights.sort((a, b) => order[a.tone] - order[b.tone]);
}
