import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

export interface EnrNavigationItem {
  readonly id: string;
  readonly label: string;
  readonly href?: string;
  readonly disabled?: boolean;
}

@Component({
  selector: 'enr-navigation-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './enr-navigation-list.component.html',
  styleUrl: './enr-navigation-list.component.scss',
})
export class EnrNavigationListComponent {
  public readonly items = input<readonly EnrNavigationItem[]>([]);
  public readonly activeId = input<string | null>(null);
  public readonly selected = output<string>();

  public select(id: string): void {
    this.selected.emit(id);
  }
}
