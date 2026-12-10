import { describe, expect, it } from 'vitest';
import * as enrUi from './index';

describe('shared UI public API', () => {
  it('exports every foundation primitive through one feature-independent barrel', () => {
    expect(enrUi.EnrSurfaceComponent).toBeDefined();
    expect(enrUi.EnrPageLayoutComponent).toBeDefined();
    expect(enrUi.EnrPageHeaderComponent).toBeDefined();
    expect(enrUi.EnrSectionComponent).toBeDefined();
    expect(enrUi.EnrIconComponent).toBeDefined();
    expect(enrUi.ENR_ICON_MAP.menu).toBe('menu');
    expect(enrUi.EnrEmptyStateComponent).toBeDefined();
    expect(enrUi.FeedbackSnackbarComponent).toBeDefined();
    expect(enrUi.FeedbackService).toBeDefined();
    expect(enrUi.EnrBannerComponent).toBeDefined();
  });
});
