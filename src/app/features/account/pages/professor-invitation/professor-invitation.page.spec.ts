import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { ProfessorInvitationPage } from './professor-invitation.page';

describe('ProfessorInvitationPage', () => {
  async function code(url: string): Promise<string> {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([{ path: 'i', component: ProfessorInvitationPage }])] });
    const harness = await RouterTestingHarness.create(url);
    return harness.routeNativeElement!.querySelector<HTMLInputElement>('#invitationCode')!.value;
  }

  it('fills in the code of the invitation link', async () => {
    expect(await code('/i#invitation=ABCD-EFGH-JKMN')).toBe('ABCD-EFGH-JKMN');
  });

  it('still reads a link e-mailed with the code in the query', async () => {
    expect(await code('/i?invitation=ABCD-EFGH-JKMN')).toBe('ABCD-EFGH-JKMN');
  });

  it('starts empty without it', async () => {
    expect(await code('/i')).toBe('');
  });
});
