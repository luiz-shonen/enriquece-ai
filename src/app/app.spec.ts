import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { signal } from '@angular/core';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { App } from './app';
import { FirebaseService } from './core/services/firebase.service';
import { AuthService } from './core/services';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([]),
        provideNoopAnimations(),
        {
          provide: FirebaseService,
          useValue: { firestore: {}, auth: {} },
        },
        {
          provide: AuthService,
          useValue: {
            isAdmin: signal(false),
            isSuperAdmin: signal(false),
            currentUser: signal(null),
            displayName: signal(''),
            isDemo: signal(false),
            logout: vi.fn(),
          },
        },
      ],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('shows the four destinations in the header and the avatar opens Ajustes', () => {
    Object.assign(TestBed.inject(AuthService), {
      currentUser: signal({ uid: 'user-1', email: 'user@test.com', isAnonymous: false }),
      isSuperAdmin: signal(false),
    });

    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('[data-testid="navigation-menu-trigger"]')).toBeNull();
    const headerNav = compiled.querySelector('.app-toolbar enr-nav-bar');
    expect(headerNav?.textContent).toContain('Painel');
    expect(headerNav?.textContent).toContain('Lançamentos');
    expect(headerNav?.textContent).toContain('Fixas');
    const avatar = compiled.querySelector('[data-testid="header-profile-link"]');
    expect(avatar?.getAttribute('href')).toBe('/ajustes');
    expect(avatar?.getAttribute('aria-label')).toBe('Ajustes e conta · user@test.com');
  });

  it('shows the deployed version only to the super admins', () => {
    (globalThis as { __enriqueceAiRuntimeConfig?: unknown }).__enriqueceAiRuntimeConfig = {
      app: { version: '42', commit: '3777074' },
    };
    const auth = TestBed.inject(AuthService);
    Object.assign(auth, {
      currentUser: signal({ uid: 'luiz', email: 'luiz.gmr.dev@gmail.com', isAnonymous: false }),
      isSuperAdmin: signal(true),
    });
    const admin = TestBed.createComponent(App);
    admin.detectChanges();
    const version = (admin.nativeElement as HTMLElement).querySelector(
      '[data-testid="app-version"]',
    );
    expect(version?.textContent?.trim()).toBe('Versão 42 · 3777074');

    Object.assign(auth, {
      currentUser: signal({ uid: 'user-1', email: 'user@test.com', isAnonymous: false }),
      isSuperAdmin: signal(false),
    });
    const member = TestBed.createComponent(App);
    member.detectChanges();
    expect(
      (member.nativeElement as HTMLElement).querySelector('[data-testid="app-version"]'),
    ).toBeNull();
    delete (globalThis as { __enriqueceAiRuntimeConfig?: unknown }).__enriqueceAiRuntimeConfig;
  });

  it('shows the bottom bar with the four destinations on the Painel', () => {
    Object.assign(TestBed.inject(AuthService), {
      currentUser: signal({ uid: 'user-1', email: 'user@test.com', isAnonymous: false }),
      isSuperAdmin: signal(false),
    });

    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    const bottomNav = (fixture.nativeElement as HTMLElement).querySelector('.app-bottom-nav');
    const links = Array.from(bottomNav?.querySelectorAll('a') ?? []);
    const labels = links.map((link) =>
      link.querySelector('.enr-nav-bar__label')?.textContent?.trim(),
    );
    expect(labels).toEqual(['Painel', 'Lançamentos', 'Fixas', 'Ajustes']);
    expect(links[0].getAttribute('aria-current')).toBe('page');
  });

  it('offers an Entrar button (not a bare link) to visitors and hides the bottom bar', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const login = compiled.querySelector('[data-testid="header-login-btn"]');
    expect(login?.tagName).toBe('BUTTON');
    expect(login?.textContent).toContain('Entrar');
    expect(compiled.querySelector('.app-bottom-nav')).toBeNull();
  });
});
