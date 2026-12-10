import type { FirebaseOptions } from 'firebase/app';

interface RuntimeFirebaseConfig {
  apiKey?: string;
}

interface EnriqueceAiRuntimeConfig {
  firebase?: RuntimeFirebaseConfig;
  /** What was deployed, written by the CD: `version` grows by one each deploy. */
  app?: AppVersion;
}

export interface AppVersion {
  /** "42" on production (the CD run number), "pr-24" on a PR preview. */
  readonly version?: string;
  /** The short commit that was built ("3777074"). */
  readonly commit?: string;
  /** When it was deployed, ISO 8601. */
  readonly deployedAt?: string;
}

type RuntimeGlobal = typeof globalThis & {
  __enriqueceAiRuntimeConfig?: EnriqueceAiRuntimeConfig;
};

const RUNTIME_CONFIG_URL = 'runtime-config.js';

/** The key E2E tests serve themselves; it only reaches Firebase when the real one is missing. */
export const PLACEHOLDER_FIREBASE_API_KEY = 'test-firebase-api-key';

function runtimeConfig(): EnriqueceAiRuntimeConfig | undefined {
  return (globalThis as RuntimeGlobal).__enriqueceAiRuntimeConfig;
}

/**
 * `index.html` loads `runtime-config.js` before the app, but that request can fail
 * (a deploy swapping files, a flaky network). Load it again, skipping every cache,
 * so the first sign-in does not go out with the placeholder key and need a reload.
 */
export async function ensureRuntimeConfig(attempts = 2): Promise<void> {
  for (let attempt = 1; !runtimeConfig() && attempt <= attempts; attempt++) {
    await new Promise<void>((resolve) => {
      const script = document.createElement('script');
      script.src = `${RUNTIME_CONFIG_URL}?retry=${Date.now()}`;
      script.onload = script.onerror = () => {
        script.remove();
        resolve();
      };
      document.head.appendChild(script);
    });
  }
  if (!runtimeConfig()) {
    console.error(`${RUNTIME_CONFIG_URL} did not load; Firebase gets the placeholder API key.`);
  }
}

/**
 * Firebase web API keys are public client identifiers, but keeping the live
 * value outside source control allows it to be rotated without a code change.
 * The key is read when Firebase starts, after `ensureRuntimeConfig`, not when
 * this module loads.
 */
// The Firebase project of Enriquece aí. Until it exists, "Experimentar sem conta" runs the
// whole app on sample data in the browser; create the project and replace these ids.
export const firebaseConfig: FirebaseOptions = {
  projectId: 'enriquece-ai',
  appId: '1:000000000000:web:0000000000000000000000',
  storageBucket: 'enriquece-ai.firebasestorage.app',
  get apiKey(): string {
    return runtimeConfig()?.firebase?.apiKey ?? PLACEHOLDER_FIREBASE_API_KEY;
  },
  authDomain: 'enriquece-ai.firebaseapp.com',
  messagingSenderId: '000000000000',
};

/** The deployed version, for the super admins' footer; null when running locally. */
export function appVersion(): AppVersion | null {
  const app = runtimeConfig()?.app;
  return app?.version ? app : null;
}
