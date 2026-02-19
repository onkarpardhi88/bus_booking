import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { BoardingListComponent } from './features/boarding/boarding-list.component';
import { BookingFormComponent } from './features/booking/booking-form.component';

const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'booking' },
  { path: 'booking', component: BookingFormComponent },
  { path: 'boarding', component: BoardingListComponent },
  { path: '**', redirectTo: 'booking' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule {}
