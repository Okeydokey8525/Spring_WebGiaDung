import { dateParts, dayName, shortDate } from '@/lib/format-date';

/** "1/12 đến 24/12"; `withYear` khi so với năm khác. */
export function rangeText(from: string, to: string, withYear = false): string {
  const year = withYear ? `/${dateParts(to)[0]}` : '';
  return from === to
    ? `ngày ${shortDate(from)}${year}`
    : `${shortDate(from)} đến ${shortDate(to)}${year}`;
}

export function barName(start: string, byMonth: boolean): string {
  return byMonth ? `Tháng ${dateParts(start)[1]}` : dayName(start);
}

/** Chữ dưới trục. Tháng có tới 31 cột nên chỉ ghi ngày 1 và các ngày chẵn 5. */
export function barTick(
  start: string,
  byMonth: boolean,
  barCount: number
): string {
  const [, month, day] = dateParts(start);
  if (byMonth) return `T${month}`;
  if (barCount <= 7) return `${day}/${month}`;
  return day === 1 || day % 5 === 0 ? String(day) : '';
}

/** Tiền viết gọn cho trục: 500k, 1,5 tr. */
export function compactMoney(amount: number): string {
  if (Math.abs(amount) >= 1_000_000)
    return `${(amount / 1_000_000).toLocaleString('vi-VN')} tr`;
  return Math.abs(amount) >= 1000
    ? `${(amount / 1000).toLocaleString('vi-VN')}k`
    : String(amount);
}

/** Đỉnh trục: số tròn gần nhất không nhỏ hơn cột cao nhất, chia đôi vẫn dễ đọc. */
export function axisTop(highest: number): number {
  const unit = 10 ** Math.floor(Math.log10(Math.max(highest, 1000)));
  const step = [1, 2, 3, 4, 5, 6, 8, 10].find((n) => n * unit >= highest);
  return (step ?? 10) * unit;
}
