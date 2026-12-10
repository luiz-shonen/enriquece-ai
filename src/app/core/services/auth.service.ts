import { Injectable, computed, inject, signal } from '@angular/core';
import type { Session, User } from '@supabase/supabase-js';
import type { AuthUser } from '../models';
import { SupabaseClientService } from '../data/supabase.client';
import { DEMO_UID } from '../demo/demo-data';
import { enterDemoMode, isDemoMode, leaveDemoMode } from '../demo/demo-mode';

/** The visitor of "Experimentar sem conta". */
const DEMO_USER: AuthUser = {
  uid: DEMO_UID,
  email: 'demo@enriquece.ai',
  displayName: 'Visitante',
  photoURL: null,
  isAnonymous: false,
};

const SUPER_ADMINS = ['luiz.gmr.dev@gmail.com', 'jessica.calm.dev@gmail.com'];

function toAuthUser(user: User | null | undefined): AuthUser | null {
  if (!user) return null;
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const text = (key: string) => (typeof meta[key] === 'string' ? (meta[key] as string) : null);
  return {
    uid: user.id,
    email: user.email ?? null,
    displayName: text('full_name') ?? text('name'),
    photoURL: text('avatar_url') ?? text('picture'),
    isAnonymous: user.is_anonymous ?? false,
  };
}

/** The address Supabase sends people back to (the app's base, e.g. /enriquece-ai/). */
function appBaseUrl(): string {
  return new URL('.', document.baseURI).href;
}

/**
 * Who is signed in: a Supabase account (Google, e-mail link or password) or the demo.
 * Entering or leaving the demo reloads the page, so the data layer starts on the right side.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly supabase = inject(SupabaseClientService);
  private readonly _currentUser = signal<AuthUser | null>(null);
  private readonly _loading = signal(true);
  private readonly ready: Promise<void>;

  readonly isDemo = signal(isDemoMode()).asReadonly();
  readonly currentUser = this._currentUser.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly isAuthenticated = computed(() => {
    const user = this._currentUser();
    return user !== null && !user.isAnonymous;
  });
  readonly isSuperAdmin = computed(() => SUPER_ADMINS.includes(this._currentUser()?.email ?? ''));
  readonly isAdmin = this.isSuperAdmin;

  /** The name shown for the signed-in person: their account's, else the e-mail's first part. */
  readonly displayName = computed(() => {
    const user = this._currentUser();
    if (!user) return '';
    return user.displayName || user.email?.split('@')[0] || '';
  });

  constructor() {
    if (this.isDemo()) {
      this._currentUser.set(DEMO_USER);
      this._loading.set(false);
      this.ready = Promise.resolve();
      return;
    }
    const auth = this.supabase.client.auth;
    this.ready = auth
      .getSession()
      .then(({ data }) => this.apply(data.session))
      .catch(() => this.apply(null));
    auth.onAuthStateChange((_event, session) => this.apply(session));
  }

  async waitForAuthReady(): Promise<void> {
    await this.ready;
  }

  async loginWithGoogle(): Promise<void> {
    const { error } = await this.supabase.client.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: appBaseUrl(), queryParams: { prompt: 'select_account' } },
    });
    if (error) throw error;
  }

  /** Sends a sign-in link to the e-mail: no password to remember. */
  async sendMagicLink(email: string): Promise<void> {
    const { error } = await this.supabase.client.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: appBaseUrl() },
    });
    if (error) throw error;
  }

  async login(email: string, password: string): Promise<void> {
    const { error } = await this.supabase.client.auth.signInWithPassword({ email, password });
    if (error) throw error;
  }

  /** Creates the account; with e-mail confirmation on, it is usable after the link is clicked. */
  async register(email: string, password: string): Promise<{ needsConfirmation: boolean }> {
    const { data, error } = await this.supabase.client.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: appBaseUrl() },
    });
    if (error) throw error;
    return { needsConfirmation: !data.session };
  }

  /** "Experimentar sem conta": reloads into the demo household. */
  startDemo(): void {
    enterDemoMode();
    location.assign(appBaseUrl());
  }

  async logout(): Promise<void> {
    if (this.isDemo()) {
      leaveDemoMode();
      location.assign(`${appBaseUrl()}login`);
      return;
    }
    await this.supabase.client.auth.signOut();
    this._currentUser.set(null);
  }

  private apply(session: Session | null): void {
    this._currentUser.set(toAuthUser(session?.user));
    this._loading.set(false);
  }
}
