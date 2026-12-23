import React from 'react';

/** Tên hình trong `public/do-dung.svg`. */
export type GoodsArtName =
  | 'thot'
  | 'chan'
  | 'tat'
  | 'keo'
  | 'chao'
  | 'am'
  | 'ro'
  | 'hop'
  | 'choi'
  | 'khan'
  | 'ca'
  | 'noi';

/**
 * Thứ tự có ý nghĩa: "chăn ấm" phải ra cái chăn, "khăn lau" ra cái khăn.
 * So trên chữ có dấu, vì bỏ dấu thì "kéo" lẫn với "kẹo", "chân" lẫn với "chăn".
 */
const artKeywords: readonly (readonly [GoodsArtName, readonly string[]])[] = [
  ['chan', ['chăn', 'ga', 'gối', 'mền', 'nệm']],
  ['tat', ['tất', 'vớ', 'găng']],
  ['keo', ['kẹo', 'bánh', 'mứt', 'ăn vặt']],
  ['thot', ['thớt', 'dao']],
  ['chao', ['chảo', 'bếp']],
  ['noi', ['nồi', 'xoong']],
  ['khan', ['khăn', 'móc', 'tắm', 'giặt']],
  ['choi', ['chổi', 'lau', 'dọn']],
  ['ro', ['rổ', 'rá', 'chậu', 'xô', 'thau']],
  ['hop', ['hộp', 'tủ', 'kệ', 'cất']],
  ['ca', ['ca', 'cốc', 'ly', 'chén', 'bát', 'đĩa']],
  ['am', ['ấm', 'bình', 'phích']],
];

/** Chọn hình theo dòng chữ đầu tiên nhận ra được, ví dụ tên món rồi tới tên danh mục. */
export function pickGoodsArt(...texts: (string | null | undefined)[]): GoodsArtName {
  for (const text of texts) {
    if (!text) continue;
    const words = ` ${text
      .normalize('NFC')
      .toLocaleLowerCase('vi-VN')
      .split(/[^\p{L}\p{N}]+/u)
      .join(' ')} `;
    const match = artKeywords.find(([, keywords]) =>
      keywords.some((keyword) => words.includes(` ${keyword} `))
    );
    if (match) return match[0];
  }
  return 'ro';
}

export function GoodsArt({
  name,
  className,
}: {
  name: GoodsArtName;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
      <use href={`/do-dung.svg#${name}`} />
    </svg>
  );
}
