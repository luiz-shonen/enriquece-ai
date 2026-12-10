import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
  ViewEncapsulation,
} from '@angular/core';
import { MatMenuModule } from '@angular/material/menu';
import { EnrIconButtonComponent } from '../actions/enr-icon-button.component';
import { EnrIconComponent, type EnrIconName } from '../actions/enr-icon.component';
import { EnrAvatarComponent } from '../data-display/enr-avatar.component';

/** One line in the notifications menu. */
export interface EnrNotificationItem {
  readonly key: string;
  readonly icon: EnrIconName;
  /** Someone's face for the line (who invites); the icon otherwise. */
  readonly person?: { readonly name: string; readonly photo: string | null } | null;
  readonly title: string;
  readonly body: string;
  /** Not seen yet: counted on the bell and marked in the list. Missing means new. */
  readonly unread?: boolean;
  /** Waiting for an answer: kept on top, under "Aguardando resposta", seen or not. */
  readonly pinned?: boolean;
}

/** The line at the bottom of the menu: e.g. "Ativar notificações no celular". */
export interface EnrNotificationMenuFooter {
  readonly icon: EnrIconName;
  readonly title: string;
  readonly body: string;
  /** Only says something (blocked, needs installing): nothing happens on a tap. */
  readonly disabled?: boolean;
}

/**
 * A bell button with the count of new notifications on its corner, opening a menu that lists
 * them. Presentational: the page says what is in it and what opening one does.
 */
@Component({
  selector: 'enr-notification-menu',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatMenuModule, EnrAvatarComponent, EnrIconButtonComponent, EnrIconComponent],
  templateUrl: './enr-notification-menu.component.html',
  styleUrl: './enr-notification-menu.component.scss',
  // The menu opens in an overlay, outside this component; its rules are scoped by class names.
  encapsulation: ViewEncapsulation.None,
})
export class EnrNotificationMenuComponent {
  public readonly items = input<readonly EnrNotificationItem[]>([]);
  /** The menu was opened: a chance to refresh what it lists. */
  public readonly opened = output<void>();
  public readonly selected = output<EnrNotificationItem>();
  /** The bottom line, under the list; none when null. */
  public readonly footer = input<EnrNotificationMenuFooter | null>(null);
  public readonly footerSelected = output<void>();

  protected readonly count = computed(
    () => this.items().filter((item) => item.unread !== false).length,
  );
  protected readonly label = computed(() => {
    const count = this.count();
    if (!count) return 'Notificações';
    return count === 1 ? 'Notificações: 1 nova' : `Notificações: ${count} novas`;
  });
}
