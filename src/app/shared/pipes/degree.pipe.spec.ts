import { degreeLevel, degreeTitle } from './degree.pipe';

describe('degree names', () => {
  it('writes a name in capitals as a sentence and leaves the others alone', () => {
    expect(degreeTitle("INGEGNERIA INFORMATICA E DELL'AUTOMAZIONE")).toBe("Ingegneria informatica e dell'automazione");
    expect(degreeTitle('Computer Science')).toBe('Computer Science');
    expect(degreeTitle(null)).toBe('');
  });

  it('names the level', () => {
    expect(degreeLevel('MASTER')).toBe('Master degree');
    expect(degreeLevel('SINGLE_CYCLE')).toBe('Single-cycle master degree');
    expect(degreeLevel('PHD')).toBe('PHD');
  });
});
