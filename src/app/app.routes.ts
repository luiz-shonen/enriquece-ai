import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { superAdminGuard } from './core/guards/super-admin.guard';

export const routes: Routes = [
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/dashboard/dashboard.container').then((m) => m.DashboardContainer),
  },
  {
    path: 'lancamentos',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/transactions/transactions.container').then((m) => m.TransactionsContainer),
  },
  {
    path: 'fixas',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/recurring/recurring.container').then((m) => m.RecurringContainer),
  },
  {
    path: 'dividas',
    canActivate: [authGuard],
    loadComponent: () => import('./features/debts/debts.container').then((m) => m.DebtsContainer),
  },
  {
    path: 'ajustes',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/settings/settings.container').then((m) => m.SettingsContainer),
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login/login.container').then((m) => m.LoginContainer),
  },
  {
    path: 'design-system',
    canActivate: [superAdminGuard],
    loadComponent: () =>
      import('./features/design-system/design-system-showcase.container').then(
        (m) => m.DesignSystemShowcaseContainer,
      ),
  },
  { path: '**', redirectTo: '' },
];
