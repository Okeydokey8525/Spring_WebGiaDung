/** Bỏ dấu và viết thường, để gõ "chao" cũng tìm ra "Chảo". */
export const plainText = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .trim();
