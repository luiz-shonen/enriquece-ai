import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';
import { ensureRuntimeConfig } from './environments/firebase-config';
import { installDemoStore, isDemoMode } from './app/core/demo/demo-mode';

// "Experimentar sem conta": the sample data must be in place before any service reads it,
// and the demo never talks to Firebase, so it does not wait for its runtime config.
installDemoStore();

(isDemoMode() ? Promise.resolve() : ensureRuntimeConfig())
  .then(() => bootstrapApplication(App, appConfig))
  .catch((err) => console.error(err));
