import type { Picture } from '@/features/admin/banners/model/banner-draft';
import { readBody } from '@/features/articles/model/article';

/** Bài đang viết: ô chữ và ảnh xen nhau, đầu và cuối luôn là ô chữ. */
export type DraftPart = { key: number } & (
  { text: string } | { picture: Picture; caption: string }
);

/** Bằng số máy chủ cho phép ở `ArticleService.java`. */
export const MAX_PICTURES = 20;

let lastKey = 0;
const textPart = (text: string): DraftPart => ({ key: ++lastKey, text });

export function toDraft(body: string): DraftPart[] {
  const draft: DraftPart[] = [];
  for (const part of readBody(body)) {
    if ('text' in part) draft.push(textPart(part.text));
    else {
      if (!endsWithText(draft)) draft.push(textPart(''));
      draft.push({
        key: ++lastKey,
        caption: part.caption,
        picture: { src: part.url, url: part.url, position: 50 },
      });
    }
  }
  return endsWithText(draft) ? draft : [...draft, textPart('')];
}

const endsWithText = (draft: DraftPart[]) => {
  const last = draft.at(-1);
  return last !== undefined && 'text' in last;
};

export const textOf = (draft: DraftPart[]) =>
  draft
    .flatMap((part) => ('text' in part ? [part.text.trim()] : []))
    .filter(Boolean)
    .join('\n\n');

/** Ảnh nằm ngay dưới đoạn đang có con trỏ; phần chữ sau đó sang ô mới. */
export function insertPicture(
  draft: DraftPart[],
  key: number,
  caret: number,
  picture: Picture
): DraftPart[] {
  return draft.flatMap((part) => {
    if (part.key !== key || !('text' in part)) return [part];
    const paragraphEnd = part.text.indexOf('\n\n', caret);
    const cut = paragraphEnd < 0 ? part.text.length : paragraphEnd;
    return [
      { ...part, text: part.text.slice(0, cut).trimEnd() },
      { key: ++lastKey, picture, caption: '' },
      textPart(part.text.slice(cut).trimStart()),
    ];
  });
}

/** Bỏ ảnh thì hai ô chữ trên dưới nhập lại làm một. */
export function removePicture(draft: DraftPart[], key: number): DraftPart[] {
  const at = draft.findIndex((part) => part.key === key);
  const before = draft[at - 1];
  const after = draft[at + 1];
  if (!before || !after || !('text' in before) || !('text' in after))
    return draft;
  const text = [before.text, after.text].filter((t) => t.trim()).join('\n\n');
  return [
    ...draft.slice(0, at - 1),
    { ...before, text },
    ...draft.slice(at + 2),
  ];
}
