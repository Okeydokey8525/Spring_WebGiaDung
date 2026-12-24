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

/** Hôm nay theo giờ của máy đang dùng, dạng "2026-12-24". */
export function todayDate(): string {
  const now = new Date();
  const two = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}
