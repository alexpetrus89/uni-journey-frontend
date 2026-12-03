import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { PasswordRulesComponent } from './password-rules.component';

describe('PasswordRulesComponent', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] }));

  function render(value: string) {
    const fixture = TestBed.createComponent(PasswordRulesComponent);
    fixture.componentRef.setInput('value', value);
    fixture.detectChanges();
    return fixture;
  }

  it('marks the rules the password meets', () => {
    const fixture = render('abcdefghijkl');
    const met = fixture.nativeElement.querySelectorAll('li.ok');
    expect(met.length).toBe(2); // length and lowercase
    expect(fixture.componentInstance.valid()).toBe(false);
  });

  it('is valid when every rule passes', () => {
    expect(render('Str0ng!passwrd').componentInstance.valid()).toBe(true);
  });
});
