import { addDays, dayName, shortDate, todayDate } from '@/lib/format-date';

/** Đợt giảm giá đang chạy. */
export interface RunningPromotion {
  name: string;
  endsOn: string;
}

const COUNT_DAYS_UNDER = 7;

/** Thời gian còn lại, tính từ ngày kết thúc thật của đợt giảm. */
export function timeLeft(endsOn: string): string {
  const today = todayDate();
  if (endsOn <= today) return 'Chỉ còn hôm nay';
  for (let days = 1; days < COUNT_DAYS_UNDER; days++)
    if (addDays(today, days) === endsOn)
      return `Còn ${days + 1} ngày, đến hết ${dayName(endsOn)}`;
  return `Đến hết ${dayName(endsOn)}`;
}

/** Ghi dưới giá của một món. */
export const lastDay = (endsOn: string) =>
  endsOn <= todayDate()
    ? 'Chỉ giảm hôm nay'
    : `Giảm đến hết ${shortDate(endsOn)}`;
