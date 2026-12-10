import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { MatExpansionModule } from '@angular/material/expansion';
import { EnrIconComponent, EnrIconName } from '../actions/enr-icon.component';

/**
 * Collapsible section with a heading row. Project a summary with
 * `[enrExpansionSummary]` and the body as default content.
 */
@Component({
  selector: 'enr-expansion-panel',
  imports: [MatExpansionModule, EnrIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './enr-expansion-panel.component.html',
  styleUrl: './enr-expansion-panel.component.scss',
})
export class EnrExpansionPanelComponent {
  public readonly heading = input.required<string>();
  public readonly icon = input<EnrIconName | null>(null);
  public readonly ariaLabel = input<string | null>(null);
  /** A larger title, for a panel that names a person. Extra detail beside it: `[enrExpansionTitleMeta]`; before it (a face): `[enrExpansionTitleLead]`. */
  public readonly prominent = input(false);
  /** No frame: a row in a list split by fine rules, not a box of its own. */
  public readonly plain = input(false);
  public readonly expanded = model(false);
}
