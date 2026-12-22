import { CourseTypePipe } from './course-type.pipe';

describe('CourseTypePipe', () => {
  const pipe = new CourseTypePipe();

  it('maps known types', () => {
    expect(pipe.transform('ING_CIVILE')).toBe('Civil engineering');
    expect(pipe.transform('fisica')).toBe('Physics');
  });

  it('humanizes unknown types', () => {
    expect(pipe.transform('FINAL_EXAM')).toBe('Final exam');
  });

  it('handles empty values', () => {
    expect(pipe.transform(null)).toBe('');
  });
});
