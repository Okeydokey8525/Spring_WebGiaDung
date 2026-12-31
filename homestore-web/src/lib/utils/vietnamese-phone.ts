/** Same normalization as PhoneNumbers on the API. */
export function normalizeVietnamesePhone(value: string) {
  const digits = value.replace(/\D/g, '');
  if (digits.startsWith('0084')) return '0' + digits.slice(4);
  if (digits.startsWith('84') && digits.length >= 11) return '0' + digits.slice(2);
  return digits;
}

export const isVietnamesePhone = (normalized: string) => /^0\d{9,10}$/.test(normalized);
