import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { EnrAvatarComponent } from './enr-avatar.component';

describe('EnrAvatarComponent', () => {
  it('shows the uppercase initial when there is no photo', async () => {
    await TestBed.configureTestingModule({ imports: [EnrAvatarComponent] }).compileComponents();
    const fixture = TestBed.createComponent(EnrAvatarComponent);
    fixture.componentRef.setInput('name', ' jéssica Rodrigues');
    fixture.detectChanges();

    const avatar = fixture.nativeElement.querySelector('.enr-avatar') as HTMLElement;
    expect(avatar.textContent?.trim()).toBe('J');
    expect(avatar.getAttribute('aria-hidden')).toBe('true');
  });

  it('renders the photo and the large size', async () => {
    await TestBed.configureTestingModule({ imports: [EnrAvatarComponent] }).compileComponents();
    const fixture = TestBed.createComponent(EnrAvatarComponent);
    fixture.componentRef.setInput('photoUrl', 'https://example.com/me.png');
    fixture.componentRef.setInput('size', 'lg');
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('img')?.getAttribute('src')).toBe('https://example.com/me.png');
    expect(element.querySelector('.enr-avatar--lg')).toBeTruthy();
  });
});
