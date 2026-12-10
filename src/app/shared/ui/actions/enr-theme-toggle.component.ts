import { ChangeDetectionStrategy, Component, model } from '@angular/core';
import { MatTooltipModule } from '@angular/material/tooltip';
import { EnrIconComponent } from './enr-icon.component';

/**
 * Light / dark switch for the header: a sun and a moon, with a thumb that slides to the one
 * in use. The page decides what "dark" means (ThemeService) and listens to `darkChange`.
 */
@Component({
  selector: 'enr-theme-toggle',
  standalone: true,
  imports: [MatTooltipModule, EnrIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './enr-theme-toggle.component.html',
  styleUrl: './enr-theme-toggle.component.scss',
})
export class EnrThemeToggleComponent {
  public readonly dark = model(false);

  protected choose(dark: boolean): void {
    this.dark.set(dark);
  }
}
