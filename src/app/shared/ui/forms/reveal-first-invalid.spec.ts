import { afterEach, describe, expect, it, vi } from 'vitest';
import { revealFirstInvalid } from './reveal-first-invalid';

describe('revealFirstInvalid', () => {
  afterEach(() => document.body.replaceChildren());

  const render = (html: string) => {
    const host = document.createElement('section');
    host.innerHTML = html;
    document.body.append(host);
    return host;
  };

  it('scrolls to the first field showing an error and puts the cursor in it', () => {
    const host = render(`
      <enr-text-field id="name"><input /></enr-text-field>
      <enr-text-field id="phone"><input /><p class="enr-text-field__error">Telefone é obrigatório</p></enr-text-field>
      <enr-textarea-field id="gifts"><textarea></textarea><p class="enr-textarea-field__error">x</p></enr-textarea-field>
    `);
    const phone = host.querySelector<HTMLElement>('#phone')!;
    const scroll = vi.fn();
    phone.scrollIntoView = scroll;

    revealFirstInvalid(host);

    expect(scroll).toHaveBeenCalledWith(expect.objectContaining({ block: 'center' }));
    expect(document.activeElement).toBe(phone.querySelector('input'));
  });

  it('does nothing when every field is fine', () => {
    const host = render('<enr-text-field><input /></enr-text-field>');
    revealFirstInvalid(host);
    expect(document.activeElement).toBe(document.body);
  });
});
