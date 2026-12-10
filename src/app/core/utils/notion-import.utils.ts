import type { TransactionInput } from '../models/finance.model';
import { splitInstallmentFromDescription } from './finance.utils';
import { parseMoney } from './money.utils';
import { monthKey } from './period.utils';

/**
 * Reads the CSV that Notion exports from the old "Despesas/Receitas" database ("Exportar →
 * Markdown & CSV"), so a household brings its history in one go. Only the columns that matter
 * are read; the formula columns (Total Despesas, Receitas Pendentes…) are recomputed here.
 */

export interface ImportedRow {
  readonly entry: Omit<TransactionInput, 'paymentMethodId' | 'categoryId'>;
  /** "Luiz - NuBank", without Notion's link; empty when not set. */
  readonly paymentMethod: string;
}

export interface ImportResult {
  readonly rows: readonly ImportedRow[];
  /** Lines that could not be read, with why ("linha 7: sem valor"). */
  readonly problems: readonly string[];
}

/** RFC 4180-ish: quoted fields, doubled quotes, commas or semicolons, CRLF. */
export function parseCsv(text: string): string[][] {
  const clean = text.replace(/^﻿/, '');
  const firstLine = clean.split(/\r?\n/, 1)[0] ?? '';
  const delimiter =
    (firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0) ? ';' : ',';
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < clean.length; i++) {
    const c = clean[i];
    if (quoted) {
      if (c === '"' && clean[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') {
        quoted = false;
      } else {
        field += c;
      }
    } else if (c === '"') {
      quoted = true;
    } else if (c === delimiter) {
      row.push(field);
      field = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && clean[i + 1] === '\n') i++;
      row.push(field);
      if (row.some((value) => value.trim() !== '')) rows.push(row);
      row = [];
      field = '';
    } else {
      field += c;
    }
  }
  row.push(field);
  if (row.some((value) => value.trim() !== '')) rows.push(row);
  return rows;
}

function plain(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

const MONTHS: Readonly<Record<string, number>> = {
  january: 0,
  jan: 0,
  janeiro: 0,
  february: 1,
  feb: 1,
  fevereiro: 1,
  fev: 1,
  march: 2,
  mar: 2,
  marco: 2,
  april: 3,
  apr: 3,
  abril: 3,
  abr: 3,
  may: 4,
  maio: 4,
  mai: 4,
  june: 5,
  jun: 5,
  junho: 5,
  july: 6,
  jul: 6,
  julho: 6,
  august: 7,
  aug: 7,
  agosto: 7,
  ago: 7,
  september: 8,
  sep: 8,
  sept: 8,
  setembro: 8,
  set: 8,
  october: 9,
  oct: 9,
  outubro: 9,
  out: 9,
  november: 10,
  nov: 10,
  novembro: 10,
  december: 11,
  dec: 11,
  dezembro: 11,
  dez: 11,
};

/**
 * A Notion date in any of its export formats: "07/03/2024", "2024-03-07",
 * "March 7, 2024", "7 de março de 2024", "nov. de 2026". Returns [year, monthIndex, day].
 */
export function parseNotionDate(text: string): [number, number, number] | null {
  const value = plain(text)
    .replace(/\s*\(.*\)$/, '')
    .replace(/ \d{1,2}:\d{2}.*$/, '');
  if (!value) return null;
  let m = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (m) return [Number(m[1]), Number(m[2]) - 1, Number(m[3])];
  m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(value);
  if (m) return [Number(m[3]), Number(m[2]) - 1, Number(m[1])];
  m = /^([a-z]+)\.? (\d{1,2}),? (\d{4})/.exec(value);
  if (m && m[1] in MONTHS) return [Number(m[3]), MONTHS[m[1]], Number(m[2])];
  m = /^(\d{1,2}) de ([a-z]+)\.? de (\d{4})/.exec(value);
  if (m && m[2] in MONTHS) return [Number(m[3]), MONTHS[m[2]], Number(m[1])];
  m = /^([a-z]+)\.? de (\d{4})/.exec(value);
  if (m && m[1] in MONTHS) return [Number(m[2]), MONTHS[m[1]], 1];
  return null;
}

function day([y, mo, d]: [number, number, number]): string {
  return `${y}-${String(mo + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

/** "Luiz - PIX (https://www.notion.so/…)" → "Luiz - PIX". */
function stripNotionLink(text: string): string {
  return text
    .split(/,(?![^()]*\))/)[0]
    .replace(/\s*\(https?:[^)]*\)/g, '')
    .trim();
}

const COLUMNS = {
  description: ['descricao', 'nome', 'name', 'title'],
  status: ['status'],
  kind: ['tipo'],
  amount: ['valor', 'amount'],
  nature: ['tipo da categoria', 'categoria tipo'],
  month: ['mes', 'month'],
  dueDate: ['vencimento', 'due'],
  paymentMethod: ['forma de pagamento', 'pagamento'],
  notes: ['observacoes', 'observacao', 'notas', 'notes'],
} as const;

export function parseNotionCsv(text: string): ImportResult {
  const [header, ...lines] = parseCsv(text);
  if (!header) return { rows: [], problems: ['O arquivo está vazio.'] };
  const names = header.map(plain);
  const col = (key: keyof typeof COLUMNS) =>
    names.findIndex((name) => (COLUMNS[key] as readonly string[]).includes(name));
  const index = {
    description: col('description'),
    status: col('status'),
    kind: col('kind'),
    amount: col('amount'),
    nature: col('nature'),
    month: col('month'),
    dueDate: col('dueDate'),
    paymentMethod: col('paymentMethod'),
    notes: col('notes'),
  };
  if (index.description < 0 || index.amount < 0) {
    return {
      rows: [],
      problems: [
        'Não achei as colunas "Descrição" e "Valor". É o CSV da tabela Despesas/Receitas?',
      ],
    };
  }

  const rows: ImportedRow[] = [];
  const problems: string[] = [];
  lines.forEach((cells, i) => {
    const at = (k: number) => (k >= 0 ? (cells[k] ?? '').trim() : '');
    const line = i + 2;
    const rawDescription = at(index.description);
    const amount = parseMoney(at(index.amount));
    if (!rawDescription) return problems.push(`Linha ${line}: sem descrição.`);
    if (!amount) return problems.push(`Linha ${line} (${rawDescription}): sem valor.`);
    const due = parseNotionDate(at(index.dueDate));
    const monthDate = parseNotionDate(at(index.month)) ?? due;
    if (!monthDate) return problems.push(`Linha ${line} (${rawDescription}): sem mês.`);
    const { description, installment } = splitInstallmentFromDescription(rawDescription);
    const status = plain(at(index.status));
    const paid = ['pago', 'paga', 'recebido', 'recebida', 'done', 'concluido'].includes(status);
    const kind = plain(at(index.kind)).startsWith('receita') ? 'receita' : 'despesa';
    const dueDate = due ? day(due) : null;
    rows.push({
      entry: {
        kind,
        description: description.slice(0, 80) || rawDescription.slice(0, 80),
        amount,
        status: paid ? 'pago' : 'pendente',
        month: monthKey(monthDate[0], monthDate[1]),
        dueDate,
        paidAt: paid ? dueDate : null,
        nature: plain(at(index.nature)).startsWith('fixa') ? 'fixa' : 'variavel',
        recurringId: null,
        debtId: null,
        installment,
        notes: at(index.notes).slice(0, 300),
      },
      paymentMethod: stripNotionLink(at(index.paymentMethod)),
    });
    return undefined;
  });
  return { rows, problems };
}

/** "Luiz - NuBank" → { owner: "Luiz", name: "NuBank" }; "Pix" → { owner: "", name: "Pix" }. */
export function splitPaymentMethodName(text: string): { owner: string; name: string } {
  const parts = text.split(/\s+[-–·]\s+/);
  if (parts.length >= 2) {
    return {
      owner: parts[0].trim().slice(0, 40),
      name: parts.slice(1).join(' ').trim().slice(0, 40),
    };
  }
  return { owner: '', name: text.trim().slice(0, 40) };
}
