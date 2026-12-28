import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { ProfessorInvitationPage } from './professor-invitation.page';

describe('ProfessorInvitationPage', () => {
  function code(invitation?: string): string {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])] });
    const fixture = TestBed.createComponent(ProfessorInvitationPage);
    if (invitation) fixture.componentRef.setInput('invitation', invitation);
    fixture.detectChanges();
    return (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>('#invitationCode')!.value;
  }

  it('fills in the code of the invitation link', () => {
    expect(code('ABCD-EFGH-JKMN')).toBe('ABCD-EFGH-JKMN');
  });

  it('starts empty without it', () => {
    expect(code()).toBe('');
  });
});
