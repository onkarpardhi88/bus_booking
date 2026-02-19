import { Booking, BookingSequence } from '../../core/models/booking.model';

export function buildOptimalBoardingSequence(bookings: Booking[]): BookingSequence[] {
  return bookings
    .slice()
    .sort((left, right) => {
      const leftMaxRow = getFarthestRow(left.seats);
      const rightMaxRow = getFarthestRow(right.seats);

      if (rightMaxRow !== leftMaxRow) {
        return rightMaxRow - leftMaxRow;
      }

      const leftMinRow = getNearestRow(left.seats);
      const rightMinRow = getNearestRow(right.seats);
      if (rightMinRow !== leftMinRow) {
        return rightMinRow - leftMinRow;
      }

      return left.createdAt - right.createdAt;
    })
    .map((booking, index) => ({
      booking,
      sequenceNumber: index + 1,
      blockingRow: getFarthestRow(booking.seats)
    }));
}

function getFarthestRow(seats: string[]): number {
  return Math.max(...seats.map(extractRow));
}

function getNearestRow(seats: string[]): number {
  return Math.min(...seats.map(extractRow));
}

function extractRow(seat: string): number {
  const parsed = Number(seat.slice(1));
  return Number.isNaN(parsed) ? 0 : parsed;
}
