import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy } from '@angular/core';
import { Subject, forkJoin, takeUntil } from 'rxjs';
import { Booking, BookingSequence } from '../../core/models/booking.model';
import { BookingService } from '../booking/booking.service';

@Component({
  selector: 'app-boarding-list',
  templateUrl: './boarding-list.component.html',
  styleUrls: ['./boarding-list.component.scss']
})
export class BoardingListComponent implements OnDestroy {
  selectedDate = '';
  bookings: Booking[] = [];
  sequence: BookingSequence[] = [];
  loadMessage = '';

  private readonly destroy$ = new Subject<void>();

  constructor(private readonly bookingService: BookingService) {}

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  get today(): string {
    return new Date().toISOString().split('T')[0];
  }

  onDateChange(date: string): void {
    this.selectedDate = date;

    if (!date) {
      this.bookings = [];
      this.sequence = [];
      this.loadMessage = '';
      return;
    }

    this.reloadData(date);
  }

  toggleBoarded(bookingId: string, boarded: boolean): void {
    this.bookingService
      .toggleBoardingStatus(bookingId, boarded)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.reloadData(this.selectedDate);
        },
        error: (error: HttpErrorResponse) => {
          this.loadMessage = error.error?.message || 'Unable to update boarding status.';
        }
      });
  }

  getEstimatedTotalTime(): number {
    if (!this.sequence.length) {
      return 0;
    }

    return this.sequence.length * 60;
  }

  private reloadData(date: string): void {
    forkJoin({
      bookings: this.bookingService.getBookingsByDate(date),
      sequence: this.bookingService.getOptimalBoardingSequence(date)
    })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: ({ bookings, sequence }) => {
          this.bookings = bookings;
          this.sequence = sequence;
          this.loadMessage = bookings.length ? '' : 'No bookings found for the selected date.';
        },
        error: (error: HttpErrorResponse) => {
          this.loadMessage = error.error?.message || 'Unable to load bookings. Check backend API status.';
          this.bookings = [];
          this.sequence = [];
        }
      });
  }
}
