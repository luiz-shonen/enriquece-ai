import { validatePlainText, type PlainTextRules } from './plain-text';

/** What an entry is ("Netflix", "Parcela carro"): 2 to 80 characters on one line. */
export class TransactionDescription {
  static readonly RULES: PlainTextRules = { min: 2, max: 80 };

  static validate(raw: string | null | undefined): string | null {
    return validatePlainText(raw, TransactionDescription.RULES);
  }
}

/** A category or payment method name: 2 to 40 characters on one line. */
export class ShortName {
  static readonly RULES: PlainTextRules = { min: 2, max: 40 };

  static validate(raw: string | null | undefined): string | null {
    return validatePlainText(raw, ShortName.RULES);
  }
}

/** Free notes on an entry: up to 300 characters, line breaks kept. */
export class EntryNotes {
  static readonly RULES: PlainTextRules = { min: 0, max: 300, multiline: true };

  static validate(raw: string | null | undefined): string | null {
    return (raw ?? '').trim() === '' ? null : validatePlainText(raw, EntryNotes.RULES);
  }
}
