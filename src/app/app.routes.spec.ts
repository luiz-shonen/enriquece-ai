import { describe, expect, it } from 'vitest';
import { routes } from './app.routes';
import { authGuard } from './core/guards/auth.guard';
import { superAdminGuard } from './core/guards/super-admin.guard';

describe('app routes', () => {
  const byPath = (path: string) => routes.find((route) => route.path === path);

  it('keeps every money page behind sign-in', () => {
    for (const path of ['', 'lancamentos', 'fixas', 'ajustes']) {
      expect(byPath(path)?.canActivate).toEqual([authGuard]);
      expect(byPath(path)?.loadComponent).toBeDefined();
    }
  });

  it('leaves the login open and the design system to super admins', () => {
    expect(byPath('login')?.canActivate).toBeUndefined();
    expect(byPath('design-system')?.canActivate).toEqual([superAdminGuard]);
  });

  it('sends unknown addresses to the Painel', () => {
    expect(byPath('**')?.redirectTo).toBe('');
  });

  it('loads the page of each route', async () => {
    const names = await Promise.all(
      ['', 'lancamentos', 'fixas', 'ajustes', 'login'].map(async (path) => {
        const component = await byPath(path)?.loadComponent?.();
        return (component as { name?: string } | undefined)?.name?.replace(/^_/, '');
      }),
    );
    expect(names).toEqual([
      'DashboardContainer',
      'TransactionsContainer',
      'RecurringContainer',
      'SettingsContainer',
      'LoginContainer',
    ]);
  });
});
