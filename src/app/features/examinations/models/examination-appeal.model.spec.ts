import { appealCfu, appealLabel } from './examination-appeal.model';
import { teachingKey, teachingLabel } from '../../professor/models/teaching.model';

describe('integrated course labels', () => {
  const module = { id: 'm1', name: 'Tecnologia dei materiali', cfu: 6 };

  it('labels a plain appeal by its course and an integrated one by course and module', () => {
    expect(appealLabel({ course: 'Fisica', module: undefined })).toBe('Fisica');
    expect(appealLabel({ course: 'Tecnologie', module })).toBe('Tecnologie – Tecnologia dei materiali');
  });

  it('uses the module CFU for a module appeal', () => {
    expect(appealCfu({ courseCfu: 12, module: undefined })).toBe(12);
    expect(appealCfu({ courseCfu: 12, module })).toBe(6);
  });

  it('keys and labels each taught module apart', () => {
    expect(teachingKey({ id: 'c1', moduleId: undefined })).toBe('c1');
    expect(teachingKey({ id: 'c1', moduleId: 'm1' })).toBe('c1/m1');
    expect(teachingLabel({ name: 'Tecnologie', moduleName: 'Modulo A' })).toBe('Tecnologie – Modulo A');
  });
});
