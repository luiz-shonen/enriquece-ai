import { describe, expect, it } from 'vitest';
import { isPrimaryDestination, resolveBackRoute, showsBottomNav } from './navigation.utils';

describe('navigation utils', () => {
  it('treats Painel, Lançamentos, Fixas and Ajustes as primary destinations', () => {
    expect(isPrimaryDestination('/')).toBe(true);
    expect(isPrimaryDestination('/lancamentos?categoria=mercado')).toBe(true);
    expect(isPrimaryDestination('/fixas/')).toBe(true);
    expect(isPrimaryDestination('/ajustes#categorias')).toBe(true);
    expect(isPrimaryDestination('/design-system')).toBe(false);
  });

  it('shows the bottom bar only on its destinations', () => {
    expect(showsBottomNav('/')).toBe(true);
    expect(showsBottomNav('/fixas')).toBe(true);
    expect(showsBottomNav('/login')).toBe(false);
    expect(showsBottomNav('/design-system')).toBe(false);
  });

  it('has no back arrow on primary destinations, login or the design system', () => {
    expect(resolveBackRoute('/')).toBeNull();
    expect(resolveBackRoute('/ajustes')).toBeNull();
    expect(resolveBackRoute('/login')).toBeNull();
    expect(resolveBackRoute('/design-system#colors')).toBeNull();
    expect(resolveBackRoute('/algo/novo')).toBe('/');
  });
});
