import type { PublicCategoryTreeItem } from './public-product';

/** Hai dòng 8 ô. */
const QUICK_BOXES = 16;

/** Các nhóm có khối riêng ở trang chủ (máy chủ chọn và xếp, xem HomeService), và các nhóm còn lại. */
export function splitGroups(
  categories: PublicCategoryTreeItem[],
  blockIds: number[]
) {
  const blocks = blockIds.flatMap(
    (id) => categories.find((category) => category.id === id) ?? []
  );
  return {
    blocks,
    others: categories.filter((category) => !blocks.includes(category)),
  };
}

/**
 * Các loại đồ nhiều món nhất, lần lượt mỗi nhóm lớn một loại để khách thấy shop có đủ thứ.
 * Từ 10 loại trở lên thì lấy số chẵn cho hai dòng bằng nhau.
 */
export function quickCategories(
  categories: PublicCategoryTreeItem[]
): PublicCategoryTreeItem[] {
  const queues = categories.map(({ children = [] }) =>
    children.toSorted((a, b) => b.productCount - a.productCount)
  );
  const deepest = Math.max(0, ...queues.map(({ length }) => length));
  const all = Array.from({ length: deepest }, (_, round) =>
    queues.flatMap((queue) => queue[round] ?? [])
  )
    .flat()
    .slice(0, QUICK_BOXES);
  return all.length < 10 ? all.slice(0, 8) : all.slice(0, all.length & ~1);
}

export const categoryHref = (slug: string) =>
  `/products?category=${encodeURIComponent(slug)}`;
