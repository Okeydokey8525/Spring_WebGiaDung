export const focusRing =
  'focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-focus-ring)] focus-visible:ring-offset-2';

const button = `inline-flex min-h-[52px] items-center justify-center gap-2 rounded-[var(--radius-control)] px-5 text-[17px] font-bold aria-disabled:opacity-60 ${focusRing}`;

export const mainButton = `${button} bg-[var(--color-sun)] text-[var(--color-brand-hover)] hover:bg-[#ffc71f]`;
export const callButton = `${button} bg-[var(--color-brand)] text-white hover:bg-[var(--color-brand-hover)]`;
export const outlineButton = `${button} border-2 border-[var(--color-brand)] text-[var(--color-brand)] hover:bg-[var(--color-brand-soft)]`;

export const pageTitle =
  'font-editorial text-[32px] font-extrabold leading-[1.1] text-[var(--color-brand)] lg:text-[42px]';

/**
 * Chữ trong ô nhập từ 16px trở lên, nhỏ hơn thì iPhone tự phóng to trang khi chạm vào.
 * Ô đang gõ viền xanh, không dùng màu hồng chung của web: ở biểu mẫu, đỏ hồng nghĩa là điền sai.
 */
export const inputBox = `min-h-[52px] w-full rounded-[var(--radius-control)] border-2 border-[var(--color-border-strong)] bg-white px-3.5 text-[17px] aria-invalid:border-[var(--color-price)] focus:border-[var(--color-brand)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand)]`;

/** Nhãn bọc ô radio: bấm cả ô để chọn. */
export const choiceChip =
  'grid min-h-12 cursor-pointer place-items-center rounded-[var(--radius-control)] border-2 border-[var(--color-border-strong)] px-4 font-medium hover:border-[var(--color-brand)] has-checked:border-[var(--color-brand)] has-checked:bg-[var(--color-brand)] has-checked:text-white has-focus-visible:ring-3 has-focus-visible:ring-[var(--color-focus-ring)] has-focus-visible:ring-offset-2';

export const errorBox =
  'rounded-[var(--radius-control)] bg-[var(--color-accent-warm)] px-4 py-3 font-medium';
