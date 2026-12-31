import type { CategoryChoice } from '../data/goods-api';

export const CREATE_HEADER = [
  'Tên món', 'Tên loại', 'SKU', 'Giá', 'Tồn ban đầu', 'Danh mục', 'Ảnh',
  'Mô tả ngắn', 'Chất liệu', 'Kích thước (cm)', 'Loại bếp',
].join('\t');
export const RECEIPT_HEADER = 'SKU\tSố lượng nhập thêm\tGiá nhập một đơn vị';
export const SKU_FORMAT = /^[A-Za-z0-9][A-Za-z0-9._/-]{0,79}$/;
export const IMPORT_LIMIT = 50;

export const normalizeCell = (text: string) =>
  text.normalize('NFC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('vi');

export function readTable(text: string) {
  return text.replace(/^\uFEFF/, '').split(/\r?\n/)
    .map((line, index) => ({ number: index + 1, cells: line.split('\t').map((value) => value.trim()) }))
    .filter(({ cells }) => cells.some(Boolean));
}

export function importInteger(value: string): number {
  if (/^\d{1,12}$/.test(value)) return Number(value);
  if (/^\d{1,3}([., ]\d{3})+$/.test(value)) return Number(value.replace(/[., ]/g, ''));
  return NaN;
}

export function templateHref(header: string) {
  return `data:text/tab-separated-values;charset=utf-8,${encodeURIComponent('\uFEFF' + header + '\n')}`;
}

export interface ImportKind {
  number: number;
  title: string;
  sku: string;
  price: number;
  quantity: number;
  pictures: string[];
  diameterCm?: number;
  errors: string[];
}

export interface ImportGroup {
  key: string;
  name: string;
  category: string;
  categoryId: number | null;
  description: string;
  material: string;
  stovetops: string;
  kinds: ImportKind[];
  errors: string[];
  failure?: string;
  id?: number;
}

export function readCreateTable(text: string, categories: CategoryChoice[]) {
  const table = readTable(text);
  const first = table[0]?.cells ?? [];
  const hasHeader = ['tên', 'tên món'].includes(normalizeCell(first[0] ?? ''));
  const legacy = hasHeader ? !first.some((cell) => normalizeCell(cell) === 'sku') : first.length <= 6;
  const rows = hasHeader ? table.slice(1) : table;
  const groups = new Map<string, ImportGroup>();
  const skus = new Map<string, ImportKind>();

  for (const { number, cells } of rows) {
    const [name, oldPrice = '', oldStock = '', oldCategory = '', oldPictures = '', oldDescription = ''] = cells;
    const [, title = '', sku = '', priceText = '', quantityText = '', category = '', pictures = '',
      description = '', material = '', size = '', stovetops = ''] = legacy
      ? [name, '', '', oldPrice, oldStock, oldCategory, oldPictures, oldDescription] : cells;
    const key = normalizeCell(name) || `#${number}`;
    const group = groups.get(key) ?? {
      key, name, category: '', categoryId: null, description: '', material: '', stovetops: '',
      kinds: [], errors: [],
    };
    for (const [field, value, label] of [
      ['category', category, 'danh mục'], ['description', description, 'mô tả'],
      ['material', material, 'chất liệu'], ['stovetops', stovetops, 'loại bếp'],
    ] as const) {
      if (value && group[field] && normalizeCell(group[field]) !== normalizeCell(value))
        group.errors.push(`Dòng ${number} có ${label} khác với các dòng của món này.`);
      else if (value) group[field] = value;
    }
    const price = importInteger(priceText);
    const quantity = importInteger(quantityText);
    const diameterCm = size ? importInteger(size.replace(/\s*cm$/i, '')) : undefined;
    const errors: string[] = [];
    if (cells.length < (legacy ? 3 : 5) || cells.length > (legacy ? 6 : 11))
      errors.push('Kiểm tra số cột trong bảng.');
    if (!name || name.length > 200) errors.push('Tên món phải từ 1 đến 200 ký tự.');
    if (title.length > 200) errors.push('Tên loại dài quá 200 ký tự.');
    if (sku && !SKU_FORMAT.test(sku)) errors.push('SKU chỉ dùng chữ, số và dấu . _ / -.');
    if (!Number.isInteger(price) || price <= 0 || price > 1_000_000_000) errors.push('Giá không hợp lệ.');
    if (!Number.isInteger(quantity) || quantity < 0 || quantity > 1_000_000) errors.push('Tồn ban đầu không hợp lệ.');
    if (diameterCm !== undefined && (!Number.isInteger(diameterCm) || diameterCm < 1 || diameterCm > 1000))
      errors.push('Nhập kích thước bằng số cm nguyên.');
    const kind = {
      number, title, sku, price, quantity, diameterCm, errors,
      pictures: [...new Set(pictures.split('|').map((value) => value.trim()).filter(Boolean))],
    };
    if (sku) {
      const skuKey = normalizeCell(sku);
      const other = skus.get(skuKey);
      if (other) {
        other.errors.push(`SKU trùng ở dòng ${number}.`);
        errors.push(`SKU trùng ở dòng ${other.number}.`);
      } else skus.set(skuKey, kind);
    }
    group.kinds.push(kind);
    groups.set(key, group);
  }

  for (const group of groups.values()) {
    const choices = categories.filter(({ name }) => normalizeCell(name) === normalizeCell(group.category));
    if (choices.length === 1) group.categoryId = choices[0].id;
    if (group.description.length > 500 || group.material.length > 120 || group.stovetops.length > 120)
      group.errors.push('Mô tả tối đa 500 ký tự, chất liệu và loại bếp tối đa 120 ký tự mỗi ô.');
    if (group.kinds.length > 30) group.errors.push('Mỗi món tối đa 30 loại.');
    const titles = group.kinds.map(({ title }) => normalizeCell(title));
    if (group.kinds.length > 1 && (titles.includes('') || new Set(titles).size < titles.length))
      group.errors.push('Mỗi loại của món này cần một tên riêng.');
    const pictures = group.kinds.flatMap(({ pictures: files }) => files.map(normalizeCell));
    if (pictures.length > 10) group.errors.push('Tổng số ảnh của một món tối đa 10.');
    if (new Set(pictures).size !== pictures.length) group.errors.push('Mỗi tệp ảnh chỉ gắn với một loại trong món.');
  }
  return { groups: [...groups.values()], rowCount: rows.length };
}
