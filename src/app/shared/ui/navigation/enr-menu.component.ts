import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  input,
  output,
} from '@angular/core';
import { MatMenuModule } from '@angular/material/menu';

export interface EnrMenuAction {
  readonly id: string;
  readonly label: string;
  readonly disabled?: boolean;
}

@Component({
  selector: 'enr-menu',
  standalone: true,
  imports: [MatMenuModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  templateUrl: './enr-menu.component.html',
  styleUrl: './enr-menu.component.scss',
})
export class EnrMenuComponent {
  public readonly triggerLabel = input.required<string>();
  public readonly actions = input<readonly EnrMenuAction[]>([]);
  public readonly actionSelected = output<string>();

  public select(action: EnrMenuAction): void {
    if (!action.disabled) {
      this.actionSelected.emit(action.id);
    }
  }
}
