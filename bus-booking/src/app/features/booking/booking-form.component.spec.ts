import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { of, throwError } from 'rxjs';
import { Booking } from '../../core/models/booking.model';
import { BookingFormComponent } from './booking-form.component';
import { BookingService } from './booking.service';

describe('BookingFormComponent', () => {
  let component: BookingFormComponent;
  let fixture: ComponentFixture<BookingFormComponent>;
  let bookingServiceSpy: jasmine.SpyObj<BookingService>;

  beforeEach(() => {
    bookingServiceSpy = jasmine.createSpyObj<BookingService>(
      'BookingService',
      ['getBookingsByDate', 'getBookedSeatsByDate', 'createBooking', 'updateBooking']
    );

    bookingServiceSpy.getBookingsByDate.and.returnValue(of([]));
    bookingServiceSpy.getBookedSeatsByDate.and.returnValue(of([]));
    bookingServiceSpy.createBooking.and.returnValue(
      of({
        id: 'BK123',
        travelDate: '2026-02-20',
        mobileNumber: '9999912345',
        seats: ['A1'],
        boarded: false,
        createdAt: 100,
        updatedAt: 100
      })
    );

    TestBed.configureTestingModule({
      declarations: [BookingFormComponent],
      imports: [ReactiveFormsModule],
      providers: [{ provide: BookingService, useValue: bookingServiceSpy }]
    });

    fixture = TestBed.createComponent(BookingFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create component and build full seat layout', () => {
    expect(component).toBeTruthy();
    expect(component.seats.length).toBe(60);
    expect(component.seats[0].label).toBe('A1');
    expect(component.seats[59].label).toBe('D15');
  });

  it('should show error if seat is selected before travel date', () => {
    component.selectSeat('A1');

    expect(component.formError).toBe('Select a travel date before choosing seats.');
    expect(component.selectedSeats.size).toBe(0);
  });

  it('should prevent selecting more than 6 seats', () => {
    component.bookingForm.patchValue({ travelDate: '2026-02-20' });

    ['A1', 'B1', 'C1', 'D1', 'A2', 'B2'].forEach((seat) => component.selectSeat(seat));
    component.selectSeat('C2');

    expect(component.selectedSeats.size).toBe(6);
    expect(component.formError).toBe('You can select up to 6 seats in one booking.');
  });

  it('should create booking and show confirmation when form is valid', () => {
    component.bookingForm.patchValue({
      travelDate: '2026-02-20',
      mobileNumber: '9999912345'
    });
    component.selectedSeats = new Set(['B1', 'A1']);

    component.submit();

    expect(bookingServiceSpy.createBooking).toHaveBeenCalledWith({
      travelDate: '2026-02-20',
      mobileNumber: '9999912345',
      seats: ['A1', 'B1']
    });
    expect(component.confirmation?.id).toBe('BK123');
    expect(component.formError).toBe('');
  });

  it('should surface create booking API error message', () => {
    bookingServiceSpy.createBooking.and.returnValue(
      throwError(() => ({
        error: {
          message: 'Maximum 6 seats can be booked per mobile number per day.'
        }
      }))
    );

    component.bookingForm.patchValue({
      travelDate: '2026-02-20',
      mobileNumber: '9999912345'
    });
    component.selectedSeats = new Set(['A1']);

    component.submit();

    expect(component.formError).toBe('Maximum 6 seats can be booked per mobile number per day.');
  });

  it('should prepare form for edit mode', () => {
    const booking: Booking = {
      id: 'BK100',
      travelDate: '2026-02-20',
      mobileNumber: '9999912345',
      seats: ['A1', 'B1'],
      boarded: false,
      createdAt: 100,
      updatedAt: 100
    };

    component.editBooking(booking);

    expect(component.editingBookingId).toBe('BK100');
    expect(component.bookingForm.value.travelDate).toBe('2026-02-20');
    expect(component.bookingForm.value.mobileNumber).toBe('9999912345');
    expect(Array.from(component.selectedSeats)).toEqual(['A1', 'B1']);
  });
});
