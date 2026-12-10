import { MatTooltipModule } from '@angular/material/tooltip';
import { Component, ChangeDetectionStrategy, inject, signal, computed } from '@angular/core';
import { RouterOutlet, RouterLink, Router, NavigationEnd } from '@angular/router';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatSidenavModule } from '@angular/material/sidenav';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs';
import {
  AuthService,
  ThemeService,
  DrawerService,
  NavigationHistoryService,
} from './core/services';
import { formatAppVersion, resolveBackRoute, showsBottomNav } from './core/utils';
import { appVersion } from '../environments/runtime-config';
import { NavigationDrawerComponent } from './shared/ui/drawer/navigation-drawer.component';
import { EnrIconComponent } from './shared/ui/actions/enr-icon.component';
import { EnrIconButtonComponent } from './shared/ui/actions/enr-icon-button.component';
import { EnrButtonComponent } from './shared/ui/actions/enr-button.component';
import { EnrAvatarComponent } from './shared/ui/data-display/enr-avatar.component';
import { EnrThemeToggleComponent } from './shared/ui/actions/enr-theme-toggle.component';
import { EnrLogoComponent } from './shared/ui/brand/enr-logo.component';
import {
  EnrNavBarComponent,
  type EnrNavBarItem,
} from './shared/ui/navigation/enr-nav-bar.component';
import { TransactionDrawerComponent } from './features/transactions/components/transaction-drawer/transaction-drawer.component';
import { RecurringDrawerComponent } from './features/recurring/components/recurring-drawer/recurring-drawer.component';
import { CategoryDrawerComponent } from './features/settings/components/category-drawer/category-drawer.component';
import { DebtDrawerComponent } from './features/debts/components/debt-drawer/debt-drawer.component';
import { PaymentMethodDrawerComponent } from './features/settings/components/payment-method-drawer/payment-method-drawer.component';

const DASHBOARD_ITEM: EnrNavBarItem = {
  route: '/',
  label: 'Painel',
  icon: 'insights',
  testId: 'nav-dashboard',
  exact: true,
};
const TRANSACTIONS_ITEM: EnrNavBarItem = {
  route: '/lancamentos',
  label: 'Lançamentos',
  icon: 'receipt_long',
  testId: 'nav-transactions',
};
const RECURRING_ITEM: EnrNavBarItem = {
  route: '/fixas',
  label: 'Fixas',
  icon: 'event_repeat',
  testId: 'nav-recurring',
};
const DEBTS_ITEM: EnrNavBarItem = {
  route: '/dividas',
  label: 'Dívidas',
  icon: 'account_balance',
  testId: 'nav-debts',
};
const SETTINGS_ITEM: EnrNavBarItem = {
  route: '/ajustes',
  label: 'Ajustes',
  icon: 'tune',
  testId: 'nav-settings',
};

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterOutlet,
    RouterLink,
    MatToolbarModule,
    MatSidenavModule,
    MatTooltipModule,
    NavigationDrawerComponent,
    EnrIconComponent,
    EnrIconButtonComponent,
    EnrButtonComponent,
    EnrAvatarComponent,
    EnrThemeToggleComponent,
    EnrLogoComponent,
    EnrNavBarComponent,
    TransactionDrawerComponent,
    RecurringDrawerComponent,
    CategoryDrawerComponent,
    PaymentMethodDrawerComponent,
    DebtDrawerComponent,
  ],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  host: {
    '(window:offline)': 'setOffline()',
    '(window:online)': 'setOnline()',
  },
})
export class App {
  private readonly authService = inject(AuthService);
  protected readonly themeService = inject(ThemeService);
  private readonly router = inject(Router);
  // Created with the app, so it records from the first screen.
  private readonly navigationHistory = inject(NavigationHistoryService);
  protected readonly drawerService = inject(DrawerService);

  // Phones get a bottom bar with the four destinations; the desktop header keeps them in the
  // centre and the avatar opens Ajustes.
  protected readonly navItems: readonly EnrNavBarItem[] = [
    DASHBOARD_ITEM,
    TRANSACTIONS_ITEM,
    RECURRING_ITEM,
    DEBTS_ITEM,
    SETTINGS_ITEM,
  ];

  protected readonly isSuperAdmin = this.authService.isSuperAdmin;
  protected readonly isDemo = this.authService.isDemo;
  /** "Versão 42 · 3777074 · 25/11 20:30", bottom right, only for the super admins. */
  protected readonly versionLabel = formatAppVersion(appVersion());
  protected readonly user = this.authService.currentUser;
  protected readonly displayName = this.authService.displayName;
  protected readonly isAuthenticated = computed(() => {
    const u = this.user();
    return u !== null && !u.isAnonymous;
  });
  protected readonly isOffline = signal(!navigator.onLine);

  protected readonly currentUrl = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map((event) => (event as NavigationEnd).urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  protected readonly showHeader = computed(() => !this.currentUrl().startsWith('/login'));
  protected readonly isDesignSystemPage = computed(() =>
    this.currentUrl().startsWith('/design-system'),
  );
  protected readonly backRoute = computed(() => resolveBackRoute(this.currentUrl()));
  protected readonly showBottomNav = computed(
    () => this.isAuthenticated() && showsBottomNav(this.currentUrl()),
  );

  protected async logout(): Promise<void> {
    await this.authService.logout();
    await this.router.navigate(['/login']);
  }

  protected openNavigation(event: Event): void {
    this.drawerService.open({ kind: 'navigation', trigger: event.currentTarget as HTMLElement });
  }

  protected navigate(route: string): void {
    this.router.navigateByUrl(route).catch(console.error);
  }

  /** The header arrow: the screen before in this tab, or the parent when there is none. */
  protected goBack(fallback: string): void {
    this.navigationHistory.back(fallback);
  }

  protected setOffline(): void {
    this.isOffline.set(true);
  }

  protected setOnline(): void {
    this.isOffline.set(false);
  }
}
