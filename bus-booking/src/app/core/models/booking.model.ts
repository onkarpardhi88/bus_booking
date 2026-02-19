export interface Booking {
  id: string;
  travelDate: string;
  mobileNumber: string;
  seats: string[];
  boarded: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface BookingSequence {
  booking: Booking;
  sequenceNumber: number;
  blockingRow: number;
}
