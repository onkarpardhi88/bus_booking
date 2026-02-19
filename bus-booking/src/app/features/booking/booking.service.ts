import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { Booking, BookingSequence } from '../../core/models/booking.model';
import { buildOptimalBoardingSequence } from './boarding-sequence.util';

export type BookingPayload = Pick<Booking, 'travelDate' | 'mobileNumber' | 'seats'>;

@Injectable({ providedIn: 'root' })
export class BookingService {
  private readonly apiBaseUrl = 'http://localhost:3000';

  constructor(private readonly httpClient: HttpClient) {}

  getBookingsByDate(date: string): Observable<Booking[]> {
    return this.httpClient
      .get<Booking[]>(`${this.apiBaseUrl}/bookings`, {
        params: { travelDate: date }
      })
      .pipe(
        map((bookings) =>
          bookings
            .slice()
            .sort((left, right) => left.createdAt - right.createdAt)
        )
      );
  }

  getBookedSeatsByDate(date: string, excludeBookingId?: string): Observable<string[]> {
    return this.getBookingsByDate(date).pipe(
      map((bookings) =>
        bookings
          .filter((booking) => booking.id !== excludeBookingId)
          .flatMap((booking) => booking.seats)
      )
    );
  }

  createBooking(payload: BookingPayload): Observable<Booking> {
    return this.httpClient.post<Booking>(`${this.apiBaseUrl}/bookings`, payload);
  }

  updateBooking(bookingId: string, payload: BookingPayload): Observable<Booking> {
    return this.httpClient.put<Booking>(`${this.apiBaseUrl}/bookings/${bookingId}`, payload);
  }

  toggleBoardingStatus(bookingId: string, boarded: boolean): Observable<Booking> {
    return this.httpClient.patch<Booking>(`${this.apiBaseUrl}/bookings/${bookingId}/boarded`, {
      boarded: !boarded
    });
  }

  getOptimalBoardingSequence(date: string): Observable<BookingSequence[]> {
    return this.getBookingsByDate(date).pipe(map((bookings) => buildOptimalBoardingSequence(bookings)));
  }
}
