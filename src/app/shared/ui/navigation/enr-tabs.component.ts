import { ChangeDetectionStrategy, Component, computed, input, model, output } from '@angular/core';
import { MatTabsModule } from '@angular/material/tabs';

export interface EnrTabItem {
  readonly id: string;
  readonly label: string;
  readonly content?: string;
  readonly disabled?: boolean;
}

@Component({
  selector: 'enr-tabs',
  standalone: true,
  imports: [MatTabsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './enr-tabs.component.html',
  styleUrl: './enr-tabs.component.scss',
})
export class EnrTabsComponent {
  public readonly items = input<readonly EnrTabItem[]>([]);
  public readonly selectedId = model<string | null>(null);
  public readonly gradient = input(true);
  public readonly selectionChange = output<string>();
  protected readonly selectedIndex = computed(() =>
    Math.max(
      0,
      this.items().findIndex((item) => item.id === this.selectedId()),
    ),
  );

  public selectIndex(index: number): void {
    const item = this.items()[index];
    if (item && !item.disabled) {
      this.selectedId.set(item.id);
      this.selectionChange.emit(item.id);
    }
  }
}
