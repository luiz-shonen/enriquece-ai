import type { MockDocumentStore } from '../../testing/types/mock-window';
import { buildDemoStore } from './demo-data';

/**
 * "Experimentar sem conta": the whole app on sample data kept in this browser only. It runs on
 * the same in-memory store the E2E tests use (`window.__MOCK_DOCUMENTS__`), saved to
 * localStorage after each change, so nothing reaches Firebase and a reload keeps the edits.
 */
const FLAG_KEY = 'enriquece:demo';
const STORE_KEY = 'enriquece:demo-store';

function storage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

export function isDemoMode(): boolean {
  return storage()?.getItem(FLAG_KEY) === '1';
}

export function enterDemoMode(): void {
  storage()?.setItem(FLAG_KEY, '1');
}

/** Leaves the demo and forgets its data. */
export function leaveDemoMode(): void {
  storage()?.removeItem(FLAG_KEY);
  storage()?.removeItem(STORE_KEY);
  delete window.__MOCK_DOCUMENTS__;
}

/** Called before the app starts: loads the saved demo data (or fresh sample data). */
export function installDemoStore(): void {
  if (!isDemoMode() || window.__MOCK_DOCUMENTS__) return;
  let store: MockDocumentStore | null = null;
  try {
    const saved = storage()?.getItem(STORE_KEY);
    store = saved ? (JSON.parse(saved) as MockDocumentStore) : null;
  } catch {
    store = null;
  }
  window.__MOCK_DOCUMENTS__ = store ?? (buildDemoStore() as MockDocumentStore);

  let pending: ReturnType<typeof setTimeout> | null = null;
  window.addEventListener('__mock_doc_change__', () => {
    if (pending) clearTimeout(pending);
    pending = setTimeout(() => {
      try {
        storage()?.setItem(STORE_KEY, JSON.stringify(window.__MOCK_DOCUMENTS__ ?? {}));
      } catch {
        // Full or blocked storage: the demo keeps working, it just is not kept.
      }
    }, 150);
  });
}
