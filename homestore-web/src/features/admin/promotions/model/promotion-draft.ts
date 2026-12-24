import { dayName, todayDate } from '@/lib/format-date';
import { formatVND } from '@/lib/format-currency';
import type {
  Promotion,
  PromotionGoods,
  SavePromotion,
} from '../data/promotion-api';

export interface PromotionDraft {
  name: string;
  startsOn: string;
  endsOn: string;
  goods: PromotionGoods[];
  /** Giá giảm đang gõ, theo mã loại. Để trống là loại đó giữ giá thường. */
  prices: Record<string, string>;
}

export const priceFieldId = (variantId: number) => `gia-giam-${variantId}`;

export function toDraft(promotion?: Promotion): PromotionDraft {
  if (!promotion)
    return {
      name: '',
      startsOn: todayDate(),
      endsOn: '',
      goods: [],
      prices: {},
    };
  return {
    name: promotion.name,
    startsOn: promotion.startsOn,
    endsOn: promotion.endsOn,
    goods: promotion.goods,
    prices: Object.fromEntries(
      Object.entries(promotion.prices).map(([id, price]) => [id, String(price)])
    ),
  };
}

/** Giá sau khi giảm, làm tròn cho dễ thối tiền: tới 1.000 đ, món dưới 20.000 đ thì tới 500 đ. */
export function reducedPrice(price: number, percent: number): number {
  const step = price >= 20_000 ? 1_000 : price >= 2_000 ? 500 : 100;
  const reduced = Math.round((price * (100 - percent)) / 100 / step) * step;
  return Math.max(Math.min(reduced, price - step), step);
}

/** Làm tròn xuống giống máy chủ, để không nói quá mức giảm. */
export const percentOff = (price: number, reduced: number) =>
  Math.floor(((price - reduced) * 100) / price);

/** Khóa là id của ô cần sửa, xếp đúng thứ tự trên trang. */
export function checkPromotion(draft: PromotionDraft): Record<string, string> {
  const errors: Record<string, string> = {};
  if (draft.goods.length === 0) errors['giam-mon'] = 'Chọn ít nhất một món.';
  for (const { kinds } of draft.goods) {
    const isEmpty = kinds.every(({ variantId }) => !draft.prices[variantId]);
    for (const { variantId, price } of kinds) {
      const reduced = draft.prices[variantId];
      if (isEmpty)
        errors[priceFieldId(variantId)] =
          kinds.length > 1 ? 'Nhập giá giảm cho một loại.' : 'Nhập giá giảm.';
      else if (reduced && Number(reduced) >= price)
        errors[priceFieldId(variantId)] =
          `Phải thấp hơn giá đang bán ${formatVND(price)}.`;
      if (isEmpty) break;
    }
  }
  if (!draft.name.trim()) errors['giam-ten'] = 'Nhập tên đợt giảm giá.';
  if (!draft.startsOn) errors['giam-bat-dau'] = 'Chọn ngày bắt đầu.';
  if (!draft.endsOn) errors['giam-ket-thuc'] = 'Chọn ngày kết thúc.';
  else if (draft.startsOn && draft.endsOn < draft.startsOn)
    errors['giam-ket-thuc'] = 'Phải từ ngày bắt đầu trở đi.';
  else if (draft.endsOn < todayDate())
    errors['giam-ket-thuc'] = 'Ngày này đã qua rồi.';
  return errors;
}

export function toRequest(draft: PromotionDraft): SavePromotion {
  return {
    name: draft.name.trim(),
    startsOn: draft.startsOn,
    endsOn: draft.endsOn,
    prices: draft.goods.flatMap(({ kinds }) =>
      kinds
        .filter(({ variantId }) => draft.prices[variantId])
        .map(({ variantId }) => ({
          variantId,
          price: Number(draft.prices[variantId]),
        }))
    ),
  };
}

export const promotionTime = (startsOn: string, endsOn: string) =>
  startsOn === endsOn
    ? `Chỉ ${dayName(startsOn)}`
    : `Từ ${dayName(startsOn)} đến hết ${dayName(endsOn)}`;

export function biggestPercent({ goods, prices }: Promotion): number {
  return Math.max(
    0,
    ...goods.flatMap(({ kinds }) =>
      kinds
        .filter(({ variantId }) => prices[variantId] !== undefined)
        .map(({ variantId, price }) => percentOff(price, prices[variantId]))
    )
  );
}

const MAX_GOODS_IN_POST = 15;

/** Bài đăng Facebook của đợt giảm: chỉ có tên, giá và ngày thật. Món đã hết hàng thì bỏ ra. */
export function facebookPost(promotion: Promotion, link: string): string {
  const lines = promotion.goods.flatMap(({ name, kinds }) => {
    const reduced = kinds
      .filter(
        ({ variantId, price, quantity }) =>
          quantity > 0 && promotion.prices[variantId] < price
      )
      .sort(
        (a, b) => promotion.prices[a.variantId] - promotion.prices[b.variantId]
      );
    if (reduced.length === 0) return [];
    const [{ variantId, price }] = reduced;
    const from = reduced.length > 1 ? 'từ ' : '';
    return `- ${name}: ${from}${formatVND(promotion.prices[variantId])} (giá thường ${formatVND(price)})`;
  });
  const more = lines.length - MAX_GOODS_IN_POST;

  return [
    promotion.name,
    promotionTime(promotion.startsOn, promotion.endsOn),
    '',
    ...lines.slice(0, MAX_GOODS_IN_POST),
    ...(more > 0 ? [`và ${more} món khác`] : []),
    ...(link ? ['', `Xem và đặt hàng: ${link}`] : []),
  ].join('\n');
}
