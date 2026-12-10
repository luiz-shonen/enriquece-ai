/**
 * What the deploy writes in `public/runtime-config.js` (served with no-cache): the version the
 * super admins see in the footer. Nothing secret lives here.
 */
interface EnriqueceAiRuntimeConfig {
  app?: AppVersion;
}

export interface AppVersion {
  /** "42" in production (the CD run number). */
  readonly version?: string;
  /** The short commit that was built ("3777074"). */
  readonly commit?: string;
  /** When it was deployed, ISO 8601. */
  readonly deployedAt?: string;
}

type RuntimeGlobal = typeof globalThis & {
  __enriqueceAiRuntimeConfig?: EnriqueceAiRuntimeConfig;
};

/** The deployed version, for the super admins' footer; null when running locally. */
export function appVersion(): AppVersion | null {
  const app = (globalThis as RuntimeGlobal).__enriqueceAiRuntimeConfig?.app;
  return app?.version ? app : null;
}
