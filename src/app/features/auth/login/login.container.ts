import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
  linkedSignal,
  signal,
  untracked,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../../core/services';
import { Email, requiredText, valueObjectValidator } from '../../../core/value-objects';
import {
  EnrButtonComponent,
  EnrIconComponent,
  EnrLogoComponent,
  EnrSurfaceComponent,
  EnrTextFieldComponent,
} from '../../../shared/ui';

const WRONG_CREDENTIALS = 'E-mail ou senha incorretos.';

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** Supabase answers in English ("Invalid login credentials"): said here in Portuguese. */
function authErrorMessage(message: string, fallback: string): string {
  const text = message.toLowerCase();
  if (text.includes('invalid login credentials')) return WRONG_CREDENTIALS;
  if (text.includes('email not confirmed')) {
    return 'Confirme seu e-mail pelo link que enviamos antes de entrar.';
  }
  if (text.includes('already registered')) return 'Este e-mail já tem conta. Entre com sua senha.';
  if (text.includes('password should be at least')) {
    return 'A senha deve ter pelo menos 6 caracteres.';
  }
  if (text.includes('rate limit') || text.includes('too many')) {
    return 'Muitas tentativas seguidas. Espere alguns minutos e tente de novo.';
  }
  if (text.includes('provider is not enabled') || text.includes('unsupported provider')) {
    return 'O login com Google ainda não foi ativado. Use o link por e-mail por enquanto.';
  }
  if (text.includes('failed to fetch') || text.includes('network')) {
    return 'Sem conexão com o servidor. Verifique sua internet e tente de novo.';
  }
  return fallback;
}

@Component({
  selector: 'app-login',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    EnrButtonComponent,
    EnrIconComponent,
    EnrLogoComponent,
    EnrTextFieldComponent,
    EnrSurfaceComponent,
  ],
  templateUrl: './login.container.html',
  styleUrl: './login.container.scss',
})
export class LoginContainer {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly fb = inject(FormBuilder);

  /** `/login?senha` opens on the password form. */
  readonly senha = input<string>();
  /** "link": a sign-in link by e-mail (default); "senha": e-mail and password. */
  protected readonly mode = linkedSignal<'link' | 'senha'>(() =>
    this.senha() !== undefined ? 'senha' : 'link',
  );
  /** The e-mail the link went to: the page then says to check the inbox. */
  protected readonly linkSentTo = signal('');
  protected readonly infoMessage = signal('');

  /** Back from the e-mail link or Google, already signed in: straight to the app. */
  private readonly leaveWhenSignedIn = effect(() => {
    if (this.authService.isAuthenticated()) void untracked(() => this.redirectAfterAuth());
  });

  protected readonly features = [
    { icon: 'receipt_long', text: 'Receitas e despesas do mês, fáceis de ver no celular' },
    { icon: 'event_repeat', text: 'Despesas fixas lançadas sozinhas, todo mês' },
    { icon: 'pending', text: 'O que falta pagar e o que já venceu, sem planilha' },
    { icon: 'lightbulb', text: 'Dicas de onde economizar, mês a mês' },
  ] as const;

  protected readonly form = this.fb.nonNullable.group({
    email: ['', [requiredText, valueObjectValidator(Email.validate)]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });
  protected readonly linkForm = this.fb.nonNullable.group({
    email: ['', [requiredText, valueObjectValidator(Email.validate)]],
  });

  protected readonly loading = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly hidePassword = signal(true);

  protected async sendLink(): Promise<void> {
    if (this.linkForm.invalid) {
      this.linkForm.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    this.errorMessage.set('');
    const { email } = this.linkForm.getRawValue();
    try {
      await this.authService.sendMagicLink(email);
      this.linkSentTo.set(email.trim());
    } catch (error: unknown) {
      this.errorMessage.set(
        authErrorMessage(errorText(error), 'Não deu para enviar o link. Tente de novo.'),
      );
    } finally {
      this.loading.set(false);
    }
  }

  protected async submit(): Promise<void> {
    if (this.form.invalid) return;
    this.loading.set(true);
    this.errorMessage.set('');
    this.infoMessage.set('');
    const { email, password } = this.form.getRawValue();
    try {
      await this.authService.login(email, password);
      await this.redirectAfterAuth();
    } catch (error: unknown) {
      this.errorMessage.set(
        authErrorMessage(errorText(error), 'Erro na autenticação. Tente novamente.'),
      );
    } finally {
      this.loading.set(false);
    }
  }

  protected async createAccount(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    this.errorMessage.set('');
    this.infoMessage.set('');
    const { email, password } = this.form.getRawValue();
    try {
      const { needsConfirmation } = await this.authService.register(email, password);
      if (needsConfirmation) {
        this.infoMessage.set('Conta criada! Confirme pelo link que enviamos para ' + email + '.');
      } else {
        await this.redirectAfterAuth();
      }
    } catch (error: unknown) {
      this.errorMessage.set(
        authErrorMessage(errorText(error), 'Não deu para criar a conta. Tente de novo.'),
      );
    } finally {
      this.loading.set(false);
    }
  }

  protected async loginWithGoogle(): Promise<void> {
    this.loading.set(true);
    this.errorMessage.set('');
    try {
      // Leaves for Google and comes back signed in (see leaveWhenSignedIn).
      await this.authService.loginWithGoogle();
    } catch (error: unknown) {
      this.errorMessage.set(
        authErrorMessage(errorText(error), 'Falha ao entrar com o Google. Tente de novo.'),
      );
    } finally {
      this.loading.set(false);
    }
  }

  /** Sample data in this browser only: to try the app before having an account. */
  protected tryDemo(): void {
    this.authService.startDemo();
  }

  /** Back to the page that sent the person here, or to the Painel. Only app paths. */
  private async redirectAfterAuth(): Promise<void> {
    const redirect = this.route.snapshot.queryParamMap.get('redirect') ?? '';
    if (redirect.startsWith('/') && !redirect.startsWith('//')) {
      await this.router.navigateByUrl(redirect);
      return;
    }
    await this.router.navigate(['/']);
  }
}
