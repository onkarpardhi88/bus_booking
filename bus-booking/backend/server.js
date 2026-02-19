const http = require('http');
const fs = require('fs/promises');
const path = require('path');

const PORT = Number(process.env.PORT || 3000);
const DATA_FILE = path.join(__dirname, 'data', 'bookings.json');

function sendJson(response, status, payload) {
  response.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  });
  response.end(JSON.stringify(payload));
}

function parseBody(request) {
  return new Promise((resolve, reject) => {
    let data = '';
    request.on('data', (chunk) => {
      data += chunk;
    });
    request.on('end', () => {
      if (!data) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(data));
      } catch (error) {
        reject(new Error('Invalid JSON body'));
      }
    });
    request.on('error', reject);
  });
}

async function readBookings() {
  try {
    const raw = await fs.readFile(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeBookings(bookings) {
  await fs.writeFile(DATA_FILE, JSON.stringify(bookings, null, 2), 'utf8');
}

function extractRow(seat) {
  const parsed = Number(String(seat).slice(1));
  return Number.isNaN(parsed) ? 0 : parsed;
}

function normalizeSeats(seats) {
  const unique = Array.from(new Set(Array.isArray(seats) ? seats : []));
  return unique
    .filter((seat) => typeof seat === 'string' && /^[A-D](?:[1-9]|1[0-5])$/.test(seat))
    .sort((left, right) => {
      const rowDiff = extractRow(left) - extractRow(right);
      if (rowDiff !== 0) {
        return rowDiff;
      }
      return left[0].localeCompare(right[0]);
    });
}

function validateBookingPayload(payload) {
  if (!payload || typeof payload !== 'object') {
    return 'Invalid payload.';
  }

  const { travelDate, mobileNumber, seats } = payload;
  if (!travelDate || !/^\d{4}-\d{2}-\d{2}$/.test(travelDate)) {
    return 'Valid travelDate is required.';
  }

  if (!mobileNumber || !/^[6-9]\d{9}$/.test(mobileNumber)) {
    return 'Valid mobileNumber is required.';
  }

  const normalizedSeats = normalizeSeats(seats);
  if (!normalizedSeats.length) {
    return 'At least one valid seat is required.';
  }

  if (normalizedSeats.length > 6) {
    return 'Only up to 6 seats allowed per booking.';
  }

  return null;
}

function validateSeatLimit(bookings, payload, excludeBookingId) {
  const alreadyBooked = bookings
    .filter((booking) => booking.mobileNumber === payload.mobileNumber)
    .filter((booking) => booking.travelDate === payload.travelDate)
    .filter((booking) => booking.id !== excludeBookingId)
    .reduce((sum, booking) => sum + booking.seats.length, 0);

  if (alreadyBooked + payload.seats.length > 6) {
    return 'Maximum 6 seats can be booked per mobile number per day.';
  }

  return null;
}

function validateSeatAvailability(bookings, payload, excludeBookingId) {
  const bookedSeats = new Set(
    bookings
      .filter((booking) => booking.travelDate === payload.travelDate)
      .filter((booking) => booking.id !== excludeBookingId)
      .flatMap((booking) => booking.seats)
  );

  const conflictSeat = payload.seats.find((seat) => bookedSeats.has(seat));
  if (conflictSeat) {
    return `Seat ${conflictSeat} is already booked for selected travel date.`;
  }

  return null;
}

function generateBookingId() {
  const suffix = Math.floor(Math.random() * 900 + 100);
  return `BK${Date.now().toString().slice(-6)}${suffix}`;
}

const server = http.createServer(async (request, response) => {
  if (!request.url) {
    sendJson(response, 400, { message: 'Invalid request' });
    return;
  }

  if (request.method === 'OPTIONS') {
    response.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    response.end();
    return;
  }

  const url = new URL(request.url, `http://localhost:${PORT}`);

  try {
    if (request.method === 'GET' && url.pathname === '/health') {
      sendJson(response, 200, { status: 'ok' });
      return;
    }

    if (request.method === 'GET' && url.pathname === '/bookings') {
      const bookings = await readBookings();
      const travelDate = url.searchParams.get('travelDate');
      const filtered = travelDate
        ? bookings.filter((booking) => booking.travelDate === travelDate)
        : bookings;
      sendJson(response, 200, filtered);
      return;
    }

    if (request.method === 'POST' && url.pathname === '/bookings') {
      const payload = await parseBody(request);
      const validationError = validateBookingPayload(payload);
      if (validationError) {
        sendJson(response, 400, { message: validationError });
        return;
      }

      const bookings = await readBookings();
      const normalizedPayload = { ...payload, seats: normalizeSeats(payload.seats) };

      const limitError = validateSeatLimit(bookings, normalizedPayload);
      if (limitError) {
        sendJson(response, 400, { message: limitError });
        return;
      }

      const seatError = validateSeatAvailability(bookings, normalizedPayload);
      if (seatError) {
        sendJson(response, 400, { message: seatError });
        return;
      }

      const now = Date.now();
      const created = {
        id: generateBookingId(),
        travelDate: normalizedPayload.travelDate,
        mobileNumber: normalizedPayload.mobileNumber,
        seats: normalizedPayload.seats,
        boarded: false,
        createdAt: now,
        updatedAt: now
      };

      bookings.push(created);
      await writeBookings(bookings);
      sendJson(response, 201, created);
      return;
    }

    if (request.method === 'PUT' && url.pathname.startsWith('/bookings/')) {
      const bookingId = decodeURIComponent(url.pathname.split('/')[2] || '');
      const payload = await parseBody(request);
      const validationError = validateBookingPayload(payload);
      if (validationError) {
        sendJson(response, 400, { message: validationError });
        return;
      }

      const bookings = await readBookings();
      const index = bookings.findIndex((booking) => booking.id === bookingId);
      if (index === -1) {
        sendJson(response, 404, { message: 'Booking not found.' });
        return;
      }

      const normalizedPayload = { ...payload, seats: normalizeSeats(payload.seats) };

      const limitError = validateSeatLimit(bookings, normalizedPayload, bookingId);
      if (limitError) {
        sendJson(response, 400, { message: limitError });
        return;
      }

      const seatError = validateSeatAvailability(bookings, normalizedPayload, bookingId);
      if (seatError) {
        sendJson(response, 400, { message: seatError });
        return;
      }

      const updated = {
        ...bookings[index],
        ...normalizedPayload,
        updatedAt: Date.now()
      };

      bookings[index] = updated;
      await writeBookings(bookings);
      sendJson(response, 200, updated);
      return;
    }

    if (request.method === 'PATCH' && /^\/bookings\/[^/]+\/boarded$/.test(url.pathname)) {
      const bookingId = decodeURIComponent(url.pathname.split('/')[2] || '');
      const payload = await parseBody(request);

      const bookings = await readBookings();
      const index = bookings.findIndex((booking) => booking.id === bookingId);
      if (index === -1) {
        sendJson(response, 404, { message: 'Booking not found.' });
        return;
      }

      const boarded = Boolean(payload.boarded);
      const updated = {
        ...bookings[index],
        boarded,
        updatedAt: Date.now()
      };

      bookings[index] = updated;
      await writeBookings(bookings);
      sendJson(response, 200, updated);
      return;
    }

    sendJson(response, 404, { message: 'Route not found.' });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Server error.';
    sendJson(response, 500, { message });
  }
});

server.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`Bus booking API running on http://localhost:${PORT}`);
});
