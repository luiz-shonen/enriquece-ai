import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type EnrPageLayoutMaxWidth = 'narrow' | 'default' | 'wide' | 'full';

const VALID_MAX_WIDTHS: ReadonlySet<EnrPageLayoutMaxWidth> = new Set([
  'narrow',
  'default',
  'wide',
  'full',
]);

function normalizeMaxWidth(value: unknown): EnrPageLayoutMaxWidth {
  if (typeof value === 'string' && VALID_MAX_WIDTHS.has(value as EnrPageLayoutMaxWidth)) {
    return value as EnrPageLayoutMaxWidth;
  }
  return 'default';
}

@Component({
  selector: 'enr-page-layout',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './enr-page-layout.component.html',
  styleUrl: './enr-page-layout.component.scss',
  host: {
    role: 'main',
    class: 'enr-page-layout',
    '[class.enr-page-layout--narrow]': "maxWidth() === 'narrow'",
    '[class.enr-page-layout--default]': "maxWidth() === 'default'",
    '[class.enr-page-layout--wide]': "maxWidth() === 'wide'",
    '[class.enr-page-layout--full]': "maxWidth() === 'full'",
  },
})
export class EnrPageLayoutComponent {
  /** Maximum content width boundary: narrow (600px), default (960px), wide (1200px), full (100%). */
  public readonly maxWidth = input<
    EnrPageLayoutMaxWidth,
    EnrPageLayoutMaxWidth | string | undefined | null
  >('default', {
    transform: normalizeMaxWidth,
  });
}
