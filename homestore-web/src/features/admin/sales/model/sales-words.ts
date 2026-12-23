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
const parts = (date: string) => date.split('-').map(Number);

export function shortDate(date: string): string {
  const [, month, day] = parts(date);
  return `${day}/${month}`;
}

/** "1/12 đến 24/12"; `withYear` khi so với năm khác. */
export function rangeText(from: string, to: string, withYear = false): string {
  const year = withYear ? `/${parts(to)[0]}` : '';
  return from === to
    ? `ngày ${shortDate(from)}${year}`
    : `${shortDate(from)} đến ${shortDate(to)}${year}`;
}

export function barName(start: string, byMonth: boolean): string {
  const [year, month, day] = parts(start);
  return byMonth
    ? `Tháng ${month}`
    : `${WEEKDAYS[new Date(year, month - 1, day).getDay()]} ${day}/${month}`;
}

/** Chữ dưới trục. Tháng có tới 31 cột nên chỉ ghi ngày 1 và các ngày chẵn 5. */
export function barTick(
  start: string,
  byMonth: boolean,
  barCount: number
): string {
  const [, month, day] = parts(start);
  if (byMonth) return `T${month}`;
  if (barCount <= 7) return `${day}/${month}`;
  return day === 1 || day % 5 === 0 ? String(day) : '';
}

/** Tiền viết gọn cho trục: 500k, 1,5 tr. */
export function compactMoney(amount: number): string {
  if (amount >= 1_000_000)
    return `${(amount / 1_000_000).toLocaleString('vi-VN')} tr`;
  return amount >= 1000
    ? `${(amount / 1000).toLocaleString('vi-VN')}k`
    : String(amount);
}

/** Đỉnh trục: số tròn gần nhất không nhỏ hơn cột cao nhất, chia đôi vẫn dễ đọc. */
export function axisTop(highest: number): number {
  const unit = 10 ** Math.floor(Math.log10(Math.max(highest, 1000)));
  const step = [1, 2, 3, 4, 5, 6, 8, 10].find((n) => n * unit >= highest);
  return (step ?? 10) * unit;
}
