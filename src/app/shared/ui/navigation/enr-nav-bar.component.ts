import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatRippleModule } from '@angular/material/core';
import { RouterLink } from '@angular/router';
import { EnrIconComponent, EnrIconName } from '../actions/enr-icon.component';

export interface EnrNavBarItem {
  readonly route: string;
  readonly label: string;
  readonly icon: EnrIconName;
  readonly testId: string;
  /** Matches only the exact route (used by "/" so it is not active everywhere). */
  readonly exact?: boolean;
}

export type EnrNavBarLayout = 'bottom' | 'header';

/**
 * Primary app navigation (Jakob's law): a fixed bottom bar on phones and a
 * segmented pill group in the centre of the desktop header. Same items, same order.
 */
@Component({
  selector: 'enr-nav-bar',
  standalone: true,
  imports: [MatRippleModule, RouterLink, EnrIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './enr-nav-bar.component.html',
  styleUrl: './enr-nav-bar.component.scss',
})
export class EnrNavBarComponent {
  public readonly items = input<readonly EnrNavBarItem[]>([]);
  public readonly activeRoute = input('/');
  public readonly layout = input<EnrNavBarLayout>('bottom');
  public readonly ariaLabel = input('Navegação principal');

  protected isActive(item: EnrNavBarItem): boolean {
    const path = this.activeRoute().split(/[?#]/)[0];
    return item.exact ? path === item.route : path.startsWith(item.route);
  }
}
