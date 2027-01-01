import { PersonalIdLabelPipe, PersonalIdNumberPipe } from './personal-id';

describe('what identifies a person', () => {
  const shown = (value: string) => [new PersonalIdLabelPipe().transform(value), new PersonalIdNumberPipe().transform(value)];

  it('shows a tax code as it is and a document with its country', () => {
    expect(shown('RSSMRA80E15H501Z')).toEqual(['Tax code', 'RSSMRA80E15H501Z']);
    expect(shown('PASSPORT FR 12AB34567')).toEqual(['Passport number', '12AB34567 (FR)']);
    expect(shown('NATIONAL_ID NL ABC123')).toEqual(['Identity card number', 'ABC123 (NL)']);
  });
});
