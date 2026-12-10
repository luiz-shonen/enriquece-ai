/**
 * "Experimentar sem conta": the whole app on sample data kept in this browser only. The flag
 * is read once when the app starts (main.ts and the backend provider); entering or leaving the
 * demo reloads the page so every service starts on the right side.
 */
const FLAG_KEY = 'enriquece:demo';
export const DEMO_STORE_KEY = 'enriquece:demo-store-v2';

export function browserStorage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

export function isDemoMode(): boolean {
  return browserStorage()?.getItem(FLAG_KEY) === '1';
}

export function enterDemoMode(): void {
  browserStorage()?.setItem(FLAG_KEY, '1');
}

/** Leaves the demo and forgets its data. */
export function leaveDemoMode(): void {
  browserStorage()?.removeItem(FLAG_KEY);
  browserStorage()?.removeItem(DEMO_STORE_KEY);
}
