import type {
  Category,
  Debt,
  PaymentMethod,
  RecurringRule,
  Transaction,
  TransactionKind,
} from './finance.model';

interface DrawerRequestBase {
  trigger?: HTMLElement | null;
  /** Called once the drawer closes (or another replaces it): stop what it was following. */
  onClose?: () => void;
}

export interface NavigationDrawerRequest extends DrawerRequestBase {
  kind: 'navigation';
}

/** New entry (`transaction` null) or editing one; the form saves through FinanceService. */
export interface TransactionDrawerData {
  readonly transaction: Transaction | null;
  /** For a new entry: despesa or receita, and the month on screen. */
  readonly kind?: TransactionKind;
  readonly month?: string;
}

export interface TransactionDrawerRequest extends DrawerRequestBase {
  kind: 'transaction';
  data: TransactionDrawerData;
}

export interface RecurringDrawerData {
  readonly rule: RecurringRule | null;
  readonly kind?: TransactionKind;
}

export interface RecurringDrawerRequest extends DrawerRequestBase {
  kind: 'recurring';
  data: RecurringDrawerData;
}

export interface CategoryDrawerData {
  readonly category: Category | null;
  readonly kind?: TransactionKind;
}

export interface CategoryDrawerRequest extends DrawerRequestBase {
  kind: 'category';
  data: CategoryDrawerData;
}

export interface PaymentMethodDrawerData {
  readonly method: PaymentMethod | null;
}

export interface PaymentMethodDrawerRequest extends DrawerRequestBase {
  kind: 'paymentMethod';
  data: PaymentMethodDrawerData;
}

export interface DebtDrawerData {
  readonly debt: Debt | null;
}

export interface DebtDrawerRequest extends DrawerRequestBase {
  kind: 'debt';
  data: DebtDrawerData;
}

export type AppDrawerRequest =
  | NavigationDrawerRequest
  | TransactionDrawerRequest
  | RecurringDrawerRequest
  | CategoryDrawerRequest
  | PaymentMethodDrawerRequest
  | DebtDrawerRequest;

export type AppDrawerType = AppDrawerRequest['kind'];
