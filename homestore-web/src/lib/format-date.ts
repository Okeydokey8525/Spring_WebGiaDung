const WEEKDAYS = [
  'Chủ nhật',
  'Thứ Hai',
  'Thứ Ba',
  'Thứ Tư',
  'Thứ Năm',
  'Thứ Sáu',
  'Thứ Bảy',
];

/** Tách chữ thay vì `new Date('2026-12-24')`: cách kia hiểu là giờ quốc tế, có máy lùi mất một ngày. */
export const dateParts = (date: string) => date.split('-').map(Number);

/** "24/12" từ "2026-12-24". */
export function shortDate(date: string): string {
  const [, month, day] = dateParts(date);
  return `${day}/${month}`;
}

/** "Thứ Năm 24/12" từ "2026-12-24". */
export function dayName(date: string): string {
  const [year, month, day] = dateParts(date);
  return `${WEEKDAYS[new Date(year, month - 1, day).getDay()]} ${day}/${month}`;
}

function toText(date: Date): string {
  const two = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

/** Hôm nay theo giờ của máy đang dùng, dạng "2026-12-24". */
export const todayDate = () => toText(new Date());

/** "2026-12-27" từ "2026-12-24" và 3. */
export function addDays(date: string, days: number): string {
  const [year, month, day] = dateParts(date);
  return toText(new Date(year, month - 1, day + days));
}
