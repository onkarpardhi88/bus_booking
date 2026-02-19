export function generateSeats(): string[] {
  const seats: string[] = [];
  const columns = ['A', 'B', 'C', 'D'];

  for (let row = 1; row <= 15; row++) {
    for (const col of columns) {
      seats.push(`${col}${row}`);
    }
  }

  return seats;
}
