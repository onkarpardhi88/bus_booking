import { Booking } from '../../core/models/booking.model';
import { buildOptimalBoardingSequence } from './boarding-sequence.util';

describe('buildOptimalBoardingSequence', () => {
  it('should order bookings from farthest seat to nearest seat', () => {
    const bookings: Booking[] = [
      {
        id: '111',
        travelDate: '2026-02-20',
        mobileNumber: '9999912345',
        seats: ['A1'],
        boarded: false,
        createdAt: 1,
        updatedAt: 1
      },
      {
        id: '222',
        travelDate: '2026-02-20',
        mobileNumber: '9999912346',
        seats: ['A7'],
        boarded: false,
        createdAt: 2,
        updatedAt: 2
      },
      {
        id: '333',
        travelDate: '2026-02-20',
        mobileNumber: '9999912347',
        seats: ['A15'],
        boarded: false,
        createdAt: 3,
        updatedAt: 3
      }
    ];

    const sequence = buildOptimalBoardingSequence(bookings);

    expect(sequence.map((item) => item.booking.id)).toEqual(['333', '222', '111']);
    expect(sequence.map((item) => item.sequenceNumber)).toEqual([1, 2, 3]);
    expect(sequence.map((item) => item.blockingRow)).toEqual([15, 7, 1]);
  });
});
