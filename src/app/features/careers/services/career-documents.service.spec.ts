import { HttpHeaders, HttpResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { Career } from '../models/career.model';
import { CareerDocumentsService, fileName } from './career-documents.service';

const career: Career = {
  careerId: 'c1',
  register: '100011',
  degreeCourse: null,
  status: 'ACTIVE',
  current: true,
  enrolledOn: '2023-10-02',
  graduatedOn: null,
  finalGrade: null,
  finalHonors: false,
  earnedCfu: null,
  totalCfu: null,
  _links: { 'document-transcript': { href: 'http://localhost:8081/api/v1/student/careers/100011/documents/transcript' } },
};

describe('CareerDocumentsService', () => {
  let service: CareerDocumentsService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: LOCALE_ID, useValue: 'it' }],
    });
    service = TestBed.inject(CareerDocumentsService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('follows the document link on the same origin, in the language of the UI', () => {
    let name: string | undefined;
    service.fetch(career, 'transcript').subscribe((file) => (name = file.fileName));

    const request = http.expectOne((req) => req.url === '/api/v1/student/careers/100011/documents/transcript');
    expect(request.request.params.get('lang')).toBe('it');
    expect(request.request.params.get('download')).toBe('true');
    expect(request.request.responseType).toBe('blob');
    request.flush(new Blob(['%PDF']), { headers: { 'Content-Disposition': 'attachment; filename="transcript-100011.pdf"' } });

    expect(name).toBe('transcript-100011.pdf');
  });

  it('fails without calling the backend when the career has no such document', () => {
    let failed = false;
    service.fetch(career, 'degree-certificate').subscribe({ error: () => (failed = true) });
    expect(failed).toBe(true);
  });

  it('falls back to a name of its own when Content-Disposition is missing', () => {
    expect(fileName(new HttpResponse({ headers: new HttpHeaders() }), 'booklet-1.pdf')).toBe('booklet-1.pdf');
  });
});
