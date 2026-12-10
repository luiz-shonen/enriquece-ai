/** The Enr* field components: what is scrolled to and focused, whichever part shows the error. */
const FIELD_HOSTS = [
  'enr-text-field',
  'enr-textarea-field',
  'enr-date-field',
  'enr-time-field',
  'enr-select-field',
  'enr-autocomplete-field',
  'enr-quantity-stepper',
].join(', ');

/** A field that shows an error: its message, Material's invalid state, or a touched control. */
const INVALID = [
  '.enr-text-field__error',
  '.enr-textarea-field__error',
  '.enr-date-field__error',
  '.enr-time-field__error',
  '.enr-select-field__error',
  '.enr-autocomplete-field__error',
  '.mat-form-field-invalid',
  '[formcontrolname].ng-invalid.ng-touched',
  '[aria-invalid="true"]',
  '.event-step__error',
].join(', ');

/**
 * After a "Confirmar" / "Salvar" / "Próximo" that did not go through: brings the first field
 * with an error into view, in the page or in a drawer, and puts the cursor in it, so nobody is
 * left wondering what is missing. Call it once the errors have rendered (`revealFirstInvalidSoon`).
 */
export function revealFirstInvalid(host: HTMLElement | null | undefined): void {
  const found = host?.querySelector<HTMLElement>(INVALID);
  if (!found) return;
  const field = found.closest<HTMLElement>(FIELD_HOSTS) ?? found;
  const reduce = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  field.scrollIntoView?.({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
  const focusable = field.matches('input, textarea, select')
    ? field
    : field.querySelector<HTMLElement>('input, textarea, select, [role="combobox"], button');
  focusable?.focus({ preventScroll: true });
}

/** The same, on the next turn, once the errors just switched on are on screen. */
export function revealFirstInvalidSoon(host: HTMLElement | null | undefined): void {
  setTimeout(() => revealFirstInvalid(host));
}
