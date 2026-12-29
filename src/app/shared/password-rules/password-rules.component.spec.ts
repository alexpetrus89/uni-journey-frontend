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

  it('marks a password that is long enough, whatever its characters', () => {
    const fixture = render('abcdefghijkl');
    const met = fixture.nativeElement.querySelectorAll('li.ok');
    expect(met.length).toBe(1); // the length
    expect(fixture.componentInstance.valid()).toBe(true);
  });

  it('is not valid when it is short', () => {
    expect(render('Str0ng!pass').componentInstance.valid()).toBe(false);
  });
});
