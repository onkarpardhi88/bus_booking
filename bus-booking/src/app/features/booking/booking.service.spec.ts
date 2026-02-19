import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { BookingService } from './booking.service';
import { Booking } from '../../core/models/booking.model';

describe('BookingService', () => {
  let service: BookingService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule]
    });

    service = TestBed.inject(BookingService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should fetch bookings by date and sort by createdAt', () => {
    const response: Booking[] = [
      {
        id: 'B2',
        travelDate: '2026-02-20',
        mobileNumber: '9999911111',
        seats: ['A2'],
        boarded: false,
        createdAt: 20,
        updatedAt: 20
      },
      {
        id: 'B1',
        travelDate: '2026-02-20',
        mobileNumber: '9999922222',
        seats: ['A1'],
        boarded: false,
        createdAt: 10,
        updatedAt: 10
      }
    ];

    let result: Booking[] = [];
    service.getBookingsByDate('2026-02-20').subscribe((bookings) => {
      result = bookings;
    });

    const request = httpMock.expectOne((req) => req.method === 'GET' && req.url === 'http://localhost:3000/bookings');
    expect(request.request.params.get('travelDate')).toBe('2026-02-20');
    request.flush(response);

    expect(result.map((booking) => booking.id)).toEqual(['B1', 'B2']);
  });

  it('should build optimal sequence from farthest row to nearest row', () => {
    const response: Booking[] = [
      {
        id: '111',
        travelDate: '2026-02-20',
        mobileNumber: '9999911111',
        seats: ['A1'],
        boarded: false,
        createdAt: 1,
        updatedAt: 1
      },
      {
        id: '333',
        travelDate: '2026-02-20',
        mobileNumber: '9999933333',
        seats: ['A15'],
        boarded: false,
        createdAt: 3,
        updatedAt: 3
      },
      {
        id: '222',
        travelDate: '2026-02-20',
        mobileNumber: '9999922222',
        seats: ['A7'],
        boarded: false,
        createdAt: 2,
        updatedAt: 2
      }
    ];

    let order: string[] = [];
    service.getOptimalBoardingSequence('2026-02-20').subscribe((sequence) => {
      order = sequence.map((item) => item.booking.id);
    });

    const request = httpMock.expectOne((req) => req.method === 'GET' && req.url === 'http://localhost:3000/bookings');
    request.flush(response);

    expect(order).toEqual(['333', '222', '111']);
  });
});
