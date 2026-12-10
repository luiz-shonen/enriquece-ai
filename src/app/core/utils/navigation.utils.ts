/** Top-level destinations that show the primary navigation instead of a back arrow. */
const PRIMARY_DESTINATIONS: readonly string[] = [
  '/',
  '/lancamentos',
  '/fixas',
  '/dividas',
  '/ajustes',
];

function pathOf(url: string): string {
  const path = url.split(/[?#]/)[0].replace(/\/+$/, '');
  return path === '' ? '/' : path;
}

/** True on the screens reachable from the bottom bar (Painel, Lançamentos, Fixas, Dívidas, Ajustes). */
export function isPrimaryDestination(url: string): boolean {
  return PRIMARY_DESTINATIONS.includes(pathOf(url));
}

/** True where the bottom bar shows on a phone: its own destinations. */
export function showsBottomNav(url: string): boolean {
  return isPrimaryDestination(url);
}

/**
 * Where the header back arrow leads from a sub-page when there is no screen before it in the
 * tab, or null on primary destinations and on screens with their own navigation.
 */
export function resolveBackRoute(url: string): string | null {
  const path = pathOf(url);
  if (isPrimaryDestination(path) || path === '/login' || path.startsWith('/design-system')) {
    return null;
  }
  return '/';
}
