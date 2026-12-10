import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type EnrAvatarSize = 'md' | 'lg';

/** Round avatar: the user's photo, or the first letter of their name on a neutral disc. */
@Component({
  selector: 'enr-avatar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './enr-avatar.component.html',
  styleUrl: './enr-avatar.component.scss',
})
export class EnrAvatarComponent {
  public readonly name = input('');
  public readonly photoUrl = input<string | null>(null);
  public readonly size = input<EnrAvatarSize>('md');
  public readonly highlighted = input(false);

  protected readonly initial = computed(() => this.name().trim().charAt(0).toUpperCase() || '?');
}
