import { computed, Injectable, signal } from '@angular/core';
import type { AppDrawerRequest, AppDrawerType } from '../models';

/** The one side drawer of the app: navigation on the left, forms on the right. */
@Injectable({
  providedIn: 'root',
})
export class DrawerService {
  readonly request = signal<AppDrawerRequest | null>(null);
  readonly drawerType = computed<AppDrawerType | null>(() => this.request()?.kind ?? null);
  readonly isOpen = computed(() => this.request() !== null);

  public open(request: AppDrawerRequest): void {
    this.request()?.onClose?.();
    this.request.set(request);
  }

  public close(): void {
    const trigger = this.request()?.trigger;
    this.request()?.onClose?.();
    this.request.set(null);

    if (trigger) {
      queueMicrotask(() => trigger.focus());
    }
  }
}
