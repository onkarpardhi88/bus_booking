import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Subject, forkJoin, takeUntil } from 'rxjs';
import { Booking } from '../../core/models/booking.model';
import { BookingService, BookingPayload } from './booking.service';

type Seat = {
  label: string;
  row: number;
};

@Component({
  selector: 'app-booking-form',
  templateUrl: './booking-form.component.html',
  styleUrls: ['./booking-form.component.scss']
})
export class BookingFormComponent implements OnInit, OnDestroy {
  bookingForm: FormGroup;
  seats: Seat[] = this.buildSeatLayout();
  blockedSeats = new Set<string>();
  selectedSeats = new Set<string>();
  editingBookingId: string | null = null;
  bookingsForDate: Booking[] = [];

  formError = '';
  confirmation: Booking | null = null;
  isSubmitting = false;

  private readonly destroy$ = new Subject<void>();

  constructor(
    private readonly formBuilder: FormBuilder,
    private readonly bookingService: BookingService
  ) {
    this.bookingForm = this.formBuilder.group({
      travelDate: ['', Validators.required],
      mobileNumber: [
        '',
        [Validators.required, Validators.pattern(/^[6-9][0-9]{9}$/)]
      ]
    });
  }

  ngOnInit(): void {
    this.bookingForm.controls['travelDate'].valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe((value: string) => {
        this.refreshSeatAvailability(value || '');
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  get isEditMode(): boolean {
    return !!this.editingBookingId;
  }

  get selectedSeatText(): string {
    return this.selectedSeats.size
      ? Array.from(this.selectedSeats).sort(this.compareSeat).join(', ')
      : 'None';
  }

  get today(): string {
    return new Date().toISOString().split('T')[0];
  }

  selectSeat(seatLabel: string): void {
    if (!this.bookingForm.value.travelDate) {
      this.formError = 'Select a travel date before choosing seats.';
      return;
    }

    if (this.blockedSeats.has(seatLabel) && !this.selectedSeats.has(seatLabel)) {
      return;
    }

    this.formError = '';

    if (this.selectedSeats.has(seatLabel)) {
      this.selectedSeats.delete(seatLabel);
      return;
    }

    if (this.selectedSeats.size >= 6) {
      this.formError = 'You can select up to 6 seats in one booking.';
      return;
    }

    this.selectedSeats.add(seatLabel);
  }

  submit(): void {
    this.formError = '';

    if (this.bookingForm.invalid) {
      this.bookingForm.markAllAsTouched();
      return;
    }

    const sortedSeats = Array.from(this.selectedSeats).sort(this.compareSeat);
    if (sortedSeats.length === 0) {
      this.formError = 'Please select at least one seat.';
      return;
    }

    const payload: BookingPayload = {
      travelDate: this.bookingForm.value.travelDate,
      mobileNumber: this.bookingForm.value.mobileNumber,
      seats: sortedSeats
    };

    this.isSubmitting = true;

    const request$ = this.editingBookingId
      ? this.bookingService.updateBooking(this.editingBookingId, payload)
      : this.bookingService.createBooking(payload);

    request$.pipe(takeUntil(this.destroy$)).subscribe({
      next: (saved) => {
        this.confirmation = saved;
        this.clearForm();
        this.refreshSeatAvailability(payload.travelDate);
        this.isSubmitting = false;
      },
      error: (error: HttpErrorResponse) => {
        this.formError = error.error?.message || 'Unexpected booking error.';
        this.isSubmitting = false;
      }
    });
  }

  editBooking(booking: Booking): void {
    this.editingBookingId = booking.id;
    this.bookingForm.patchValue({
      travelDate: booking.travelDate,
      mobileNumber: booking.mobileNumber
    });
    this.selectedSeats = new Set(booking.seats);
    this.refreshSeatAvailability(booking.travelDate);
  }

  cancelEdit(): void {
    this.clearForm();
    this.refreshSeatAvailability(this.bookingForm.value.travelDate || '');
  }

  closeConfirmation(): void {
    this.confirmation = null;
  }

  isSeatBlocked(seatLabel: string): boolean {
    return this.blockedSeats.has(seatLabel) && !this.selectedSeats.has(seatLabel);
  }

  isSeatSelected(seatLabel: string): boolean {
    return this.selectedSeats.has(seatLabel);
  }

  trackBySeat(_: number, seat: Seat): string {
    return seat.label;
  }

  private clearForm(): void {
    const currentDate = this.bookingForm.value.travelDate;
    this.editingBookingId = null;
    this.selectedSeats.clear();
    this.bookingForm.patchValue({ mobileNumber: '' });
    this.bookingForm.markAsPristine();
    this.bookingForm.markAsUntouched();

    if (!currentDate) {
      this.bookingForm.patchValue({ travelDate: '' });
    }
  }

  private refreshSeatAvailability(date: string): void {
    if (!date) {
      this.blockedSeats.clear();
      this.bookingsForDate = [];
      return;
    }

    forkJoin({
      bookings: this.bookingService.getBookingsByDate(date),
      bookedSeats: this.bookingService.getBookedSeatsByDate(date, this.editingBookingId || undefined)
    })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: ({ bookings, bookedSeats }) => {
          this.bookingsForDate = bookings;
          this.blockedSeats = new Set(bookedSeats);
        },
        error: () => {
          this.formError = 'Unable to load bookings. Check backend API status.';
          this.bookingsForDate = [];
          this.blockedSeats.clear();
        }
      });
  }

  private buildSeatLayout(): Seat[] {
    const rows = 15;
    const columns = ['A', 'B', 'C', 'D'];
    const seatMatrix: Seat[] = [];

    for (let row = 1; row <= rows; row += 1) {
      for (const column of columns) {
        seatMatrix.push({ label: `${column}${row}`, row });
      }
    }

    return seatMatrix;
  }

  private compareSeat(left: string, right: string): number {
    const leftColumn = left[0];
    const rightColumn = right[0];
    const leftRow = Number(left.slice(1));
    const rightRow = Number(right.slice(1));

    if (leftRow !== rightRow) {
      return leftRow - rightRow;
    }

    return leftColumn.localeCompare(rightColumn);
  }
}
