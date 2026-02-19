# Bus Booking System (Angular 16 + Node API)

Bus conductor-focused ticket booking and boarding tracking application.

## Features

- Screen 1: Book / Update / Edit booking
- 2x2 seat layout with 15 rows (`A1..D15`)
- Seat conflict prevention for same travel date
- Max 6 seats per mobile number per day
- Confirmation popup after successful booking
- Screen 2: Date-wise booking list + boarding status toggle
- Click-to-call action using `tel:` links
- Optimal boarding sequence (farthest row first)

## Tech Stack

- Frontend: Angular 16, Reactive Forms, HttpClient
- Backend: Node.js (`http` module, file-based JSON storage)
- Test: Jasmine + Karma

## Run Locally

Install dependencies:

```bash
npm install
```

Start backend API (Terminal 1):

```bash
npm run start:api
```

Start Angular app (Terminal 2):

```bash
npm start
```

App URL: `http://localhost:4200`
API URL: `http://localhost:3000`

## API Documentation

Base URL: `http://localhost:3000`

### Health Check

`GET /health`

Response:

```json
{
  "status": "ok"
}
```

### List Bookings by Date

`GET /bookings?travelDate=2026-02-20`

Response:

```json
[
  {
    "id": "BK163834834",
    "travelDate": "2026-02-20",
    "mobileNumber": "9999912345",
    "seats": ["A15"],
    "boarded": false,
    "createdAt": 1771530163834,
    "updatedAt": 1771530163834
  }
]
```

### Create Booking

`POST /bookings`

Request:

```json
{
  "travelDate": "2026-02-20",
  "mobileNumber": "9999912345",
  "seats": ["A15", "B15"]
}
```

Success Response (`201`):

```json
{
  "id": "BK163834834",
  "travelDate": "2026-02-20",
  "mobileNumber": "9999912345",
  "seats": ["A15", "B15"],
  "boarded": false,
  "createdAt": 1771530163834,
  "updatedAt": 1771530163834
}
```

Validation Error Response (`400` example):

```json
{
  "message": "Maximum 6 seats can be booked per mobile number per day."
}
```

### Update Booking

`PUT /bookings/:id`

Request:

```json
{
  "travelDate": "2026-02-20",
  "mobileNumber": "9999912345",
  "seats": ["A14", "B14"]
}
```

Success Response (`200`):

```json
{
  "id": "BK163834834",
  "travelDate": "2026-02-20",
  "mobileNumber": "9999912345",
  "seats": ["A14", "B14"],
  "boarded": false,
  "createdAt": 1771530163834,
  "updatedAt": 1771531163834
}
```

### Toggle Boarding Status

`PATCH /bookings/:id/boarded`

Request:

```json
{
  "boarded": true
}
```

Success Response (`200`):

```json
{
  "id": "BK163834834",
  "travelDate": "2026-02-20",
  "mobileNumber": "9999912345",
  "seats": ["A14", "B14"],
  "boarded": true,
  "createdAt": 1771530163834,
  "updatedAt": 1771532163834
}
```

## Boarding Algorithm

The optimal sequence is generated booking-wise using this priority:

1. Highest farthest-row seat first (descending max row)
2. If tied, higher nearest-row seat first (descending min row)
3. If tied, earlier booking creation time first

This follows the assumption that farthest passengers should board first to avoid blocking passengers seated behind them.

## Testing

Build:

```bash
npm run build
```

Unit tests:

```bash
npm test -- --watch=false --browsers=ChromeHeadless
```

Current test coverage includes:

- Boarding sequence utility behavior
- Booking service HTTP behavior
- Booking form component behavior (selection, constraints, submit, edit, API error handling)
