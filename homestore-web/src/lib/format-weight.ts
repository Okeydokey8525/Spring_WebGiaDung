export function formatWeight(grams: number): string {
  return grams >= 1000
    ? `${(grams / 1000).toLocaleString('vi-VN')} kg`
    : `${grams} g`;
}
