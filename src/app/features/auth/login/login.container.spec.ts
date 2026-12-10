import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { LoginContainer } from './login.container';
import { AuthService } from '../../../core/services';

describe('LoginContainer', () => {
  let fixture: ComponentFixture<LoginContainer>;
  let router: Router;
  let redirect: string | null;
  let auth: {
    login: ReturnType<typeof vi.fn>;
    register: ReturnType<typeof vi.fn>;
    loginWithGoogle: ReturnType<typeof vi.fn>;
    startDemo: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    redirect = null;
    auth = {
      login: vi.fn().mockResolvedValue(undefined),
      register: vi.fn().mockResolvedValue(undefined),
      loginWithGoogle: vi.fn().mockResolvedValue(undefined),
      startDemo: vi.fn(),
    };
    await TestBed.configureTestingModule({
      imports: [LoginContainer, NoopAnimationsModule],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: auth },
        {
          provide: ActivatedRoute,
          useValue: {
            get snapshot() {
              return { queryParamMap: convertToParamMap(redirect ? { redirect } : {}) };
            },
          },
        },
      ],
    }).compileComponents();
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    fixture = TestBed.createComponent(LoginContainer);
    fixture.detectChanges();
  });

  const root = () => fixture.nativeElement as HTMLElement;

  it('says what the app does and offers Google and the demo, not the password form', () => {
    expect(root().querySelector('[data-testid="login-title"]')?.textContent).toContain(
      'organizado',
    );
    expect(root().querySelectorAll('.login__feature').length).toBe(4);
    expect(root().querySelector('[data-testid="google-login-btn"]')).not.toBeNull();
    expect(root().querySelector('[data-testid="demo-login-btn"]')).not.toBeNull();
    expect(root().querySelector('#login-form')).toBeNull();
  });

  it('shows the password form when the address asks for it (?senha)', () => {
    fixture.componentRef.setInput('senha', '');
    fixture.detectChanges();
    expect(root().querySelector('#login-form')).not.toBeNull();
  });

  it('opens the demo on the Painel', async () => {
    root().querySelector<HTMLElement>('[data-testid="demo-login-btn"] button')?.click();
    await fixture.whenStable();
    expect(auth.startDemo).toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/']);
  });

  it('goes to the Painel after Google, or back to an app page that sent the person here', async () => {
    root().querySelector<HTMLElement>('[data-testid="google-login-btn"] button')?.click();
    await fixture.whenStable();
    expect(router.navigate).toHaveBeenCalledWith(['/']);

    redirect = '/lancamentos';
    root().querySelector<HTMLElement>('[data-testid="google-login-btn"] button')?.click();
    await fixture.whenStable();
    expect(router.navigateByUrl).toHaveBeenCalledWith('/lancamentos');
  });

  it('ignores a redirect that leaves the app', async () => {
    redirect = '//evil.example';
    root().querySelector<HTMLElement>('[data-testid="google-login-btn"] button')?.click();
    await fixture.whenStable();
    expect(router.navigateByUrl).not.toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/']);
  });

  it('explains a failed Google sign-in', async () => {
    auth.loginWithGoogle.mockRejectedValue(
      new Error('Firebase: Error (auth/network-request-failed).'),
    );
    root().querySelector<HTMLElement>('[data-testid="google-login-btn"] button')?.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(root().querySelector('[data-testid="login-error-alert"]')?.textContent).toContain(
      'Sem conexão',
    );
  });
});
