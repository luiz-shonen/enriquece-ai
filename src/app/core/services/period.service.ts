import { Injectable, computed, signal } from '@angular/core';
import type { Period, PeriodKind } from '../models/finance.model';
import {
  changePeriodKind,
  formatPeriod,
  periodContaining,
  periodMonths,
  shiftPeriod,
} from '../utils/period.utils';

const STORAGE_KEY = 'enriquece:period';

/**
 * The period on screen (a month by default), shared by Painel and Lançamentos so moving
 * between them keeps it. Kept for the tab's session only: a new visit opens on this month.
 */
@Injectable({ providedIn: 'root' })
export class PeriodService {
  readonly period = signal<Period>(this.restore() ?? periodContaining('mes'));
  readonly months = computed(() => periodMonths(this.period()));
  readonly label = computed(() => formatPeriod(this.period()));
  readonly isCurrent = computed(() => {
    const current = periodContaining(this.period().kind);
    const period = this.period();
    return current.year === period.year && current.index === period.index;
  });

  set(period: Period): void {
    this.update(period);
  }

  setKind(kind: PeriodKind): void {
    this.update(changePeriodKind(this.period(), kind));
  }

  step(amount: number): void {
    this.update(shiftPeriod(this.period(), amount));
  }

  /** Back to the period that holds today. */
  reset(): void {
    this.update(periodContaining(this.period().kind));
  }

  private update(period: Period): void {
    this.period.set(period);
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(period));
    } catch {
      // No storage: the period just is not kept across reloads.
    }
  }

  private restore(): Period | null {
    try {
      const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? 'null') as Period | null;
      return saved && ['mes', 'trimestre', 'semestre', 'ano', 'seis-meses'].includes(saved.kind)
        ? saved
        : null;
    } catch {
      return null;
    }
  }
}
