import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { signal } from '@angular/core';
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
    sendMagicLink: ReturnType<typeof vi.fn>;
    startDemo: ReturnType<typeof vi.fn>;
    isAuthenticated: ReturnType<typeof signal<boolean>>;
  };

  beforeEach(async () => {
    redirect = null;
    auth = {
      login: vi.fn().mockResolvedValue(undefined),
      register: vi.fn().mockResolvedValue(undefined),
      loginWithGoogle: vi.fn().mockResolvedValue(undefined),
      sendMagicLink: vi.fn().mockResolvedValue(undefined),
      startDemo: vi.fn(),
      isAuthenticated: signal(false),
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

  it('says what the app does and offers Google, an e-mail link and the demo', () => {
    expect(root().querySelector('[data-testid="login-title"]')?.textContent).toContain(
      'organizado',
    );
    expect(root().querySelectorAll('.login__feature').length).toBe(4);
    expect(root().querySelector('[data-testid="google-login-btn"]')).not.toBeNull();
    expect(root().querySelector('#link-form')).not.toBeNull();
    expect(root().querySelector('[data-testid="demo-login-btn"]')).not.toBeNull();
    expect(root().querySelector('#login-form')).toBeNull();
  });

  it('shows the password form when the address asks for it (?senha)', () => {
    fixture.componentRef.setInput('senha', '');
    fixture.detectChanges();
    expect(root().querySelector('#login-form')).not.toBeNull();
    expect(root().querySelector('#link-form')).toBeNull();
  });

  it('sends the sign-in link and says to check the inbox', async () => {
    const input = root().querySelector<HTMLInputElement>('[data-testid="login-link-email"]');
    input!.value = 'luiz@exemplo.com';
    input!.dispatchEvent(new Event('input'));
    root().querySelector<HTMLFormElement>('#link-form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    fixture.detectChanges();
    expect(auth.sendMagicLink).toHaveBeenCalledWith('luiz@exemplo.com');
    expect(root().querySelector('[data-testid="link-sent"]')?.textContent).toContain(
      'luiz@exemplo.com',
    );
  });

  it('starts the demo', () => {
    root().querySelector<HTMLElement>('[data-testid="demo-login-btn"] button')?.click();
    expect(auth.startDemo).toHaveBeenCalled();
  });

  it('goes to the Painel once signed in, or back to an app page that sent the person here', async () => {
    auth.isAuthenticated.set(true);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(router.navigate).toHaveBeenCalledWith(['/']);
  });

  it('follows only redirects inside the app', async () => {
    redirect = '/lancamentos';
    auth.isAuthenticated.set(true);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(router.navigateByUrl).toHaveBeenCalledWith('/lancamentos');
  });

  it('explains a failed Google sign-in', async () => {
    auth.loginWithGoogle.mockRejectedValue(
      new Error('Unsupported provider: provider is not enabled'),
    );
    root().querySelector<HTMLElement>('[data-testid="google-login-btn"] button')?.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(root().querySelector('[data-testid="login-error-alert"]')?.textContent).toContain(
      'Google ainda não foi ativado',
    );
  });
});
