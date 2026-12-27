import React from 'react';

/** Mỗi hình đi với những chữ hay gặp trong tên thông số, viết thường không dấu. Hình đầu tiên khớp thì lấy. */
const ICONS: { words: RegExp; path: string }[] = [
  // Tia chớp
  {
    words: /cong suat|dien|pin|den|nguon/,
    path: 'M13 2 5 13.5h5.5L10 22l9-12.5h-6z',
  },
  // Giọt nước
  {
    words: /dung tich|nuoc|the tich/,
    path: 'M12 2.5S5 10.5 5 15a7 7 0 0 0 14 0c0-4.5-7-12.5-7-12.5z',
  },
  // Quả cân
  {
    words: /nang|khoi luong|trong luong|dong goi|so luong|quy cach|bo gom/,
    path: 'M12 2a3.5 3.5 0 0 0-3.2 5H6L3 21h18L18 7h-2.8A3.5 3.5 0 0 0 12 2zm0 2.2a1.4 1.4 0 1 1 0 2.8 1.4 1.4 0 0 1 0-2.8z',
  },
  // Thước
  {
    words: /kich thuoc|duong kinh|dai|rong|cao|co|size|day/,
    path: 'M2 8h20v9H2zm3 0v4h1.8V8zm4 0v5.5h1.8V8zm4 0v4h1.8V8zm4 0v5.5h1.8V8z',
  },
  // Ngọn lửa
  {
    words: /bep|nhiet|nong|lua/,
    path: 'M12.5 2c.8 4-4.5 6-4.5 11 0-1.5-1-2.5-1.8-3C4.500 12 4 13.500 4 15.200a8 7 0 0 0 16 0C20 9.500 15 7.500 12.500 2z',
  },
  // Chấm màu
  {
    words: /mau|hoa tiet|kieu/,
    path: 'M12 3a9 9 0 1 0 0 18c1.700 0 2.300-1.200 1.700-2.400-.7-1.500.2-2.800 1.800-2.800H18a3 3 0 0 0 3-3.300C20.500 6.800 16.700 3 12 3zM7.500 13a1.500 1.500 0 1 1 0-3 1.500 1.500 0 0 1 0 3zm3-4.500a1.500 1.500 0 1 1 0-3 1.500 1.500 0 0 1 0 3zm5 0a1.500 1.500 0 1 1 0-3 1.500 1.500 0 0 1 0 3z',
  },
  // Ghim bản đồ
  {
    words: /xuat xu|noi|vung|nguon goc|que/,
    path: 'M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 4.500a2.500 2.500 0 1 1 0 5 2.500 2.500 0 0 1 0-5z',
  },
  // Lịch
  {
    words: /han|ngay|bao hanh|bao quan/,
    path: 'M7 2v2H3v17h18V4h-4V2h-2v2H9V2zM5 9h14v10H5z',
  },
  // Lớp vật liệu
  {
    words: /chat lieu|vai|go|thanh phan|men/,
    path: 'm12 3 10 5-10 5L2 8zm-7.500 8.300L2 12.500l10 5 10-5-2.500-1.200L12 15zm0 4.500L2 17l10 5 10-5-2.500-1.200L12 19.500z',
  },
];

const OTHER =
  'M4 5h3v3H4zm5 0h11v3H9zM4 10.500h3v3H4zm5 0h11v3H9zM4 16h3v3H4zm5 0h11v3H9z';

const plain = (text: string) =>
  text
    .toLowerCase()
    .replaceAll('đ', 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

export function SpecIcon({ name }: { name: string }) {
  const words = ` ${plain(name)} `;
  const found = ICONS.find((icon) =>
    new RegExp(` (${icon.words.source}) `).test(words)
  );
  return (
    <svg
      viewBox="0 0 24 24"
      width="26"
      height="26"
      fill="currentColor"
      fillRule="evenodd"
      aria-hidden="true"
      className="shrink-0 text-[var(--color-brand)]"
    >
      <path d={found?.path ?? OTHER} />
    </svg>
  );
}
