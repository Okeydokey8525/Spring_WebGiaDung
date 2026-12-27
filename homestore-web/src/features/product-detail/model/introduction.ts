import { paragraphsOf, readBody } from '@/features/articles/model/article';

export type IntroductionBlock =
  | { heading: string; id: string }
  | { paragraph: string }
  | { url: string; caption: string };

const MAX_HEADING = 60;

/** Bài chép từ Facebook không có tiêu đề đúng kiểu, nên một dòng ngắn không dấu câu cuối, có nội dung bên dưới, là tiêu đề. */
const looksLikeHeading = (paragraph: string) =>
  paragraph.length <= MAX_HEADING &&
  !paragraph.includes('\n') &&
  !/[.,;!?…)]$/u.test(paragraph) &&
  !/^[-•*+\d]/u.test(paragraph);

/** Phần kể thêm của món, chia thành tiêu đề, đoạn chữ và ảnh. `## ` ở đầu dòng luôn là tiêu đề. */
export function readIntroduction(description: string): IntroductionBlock[] {
  const pieces = readBody(description).flatMap(
    (part): (string | { url: string; caption: string })[] =>
      'text' in part ? paragraphsOf(part.text) : [part]
  );

  let headings = 0;
  return pieces.map((piece, index) => {
    if (typeof piece !== 'string') return piece;
    const marked = /^##\s+([^\n]+)$/.exec(piece)?.[1];
    const next = pieces[index + 1];
    const hasContent =
      next !== undefined &&
      (typeof next !== 'string' || !looksLikeHeading(next));
    if (marked || (hasContent && looksLikeHeading(piece)))
      return {
        heading: (marked ?? piece).replace(/:$/, '').trim(),
        id: `phan-${++headings}`,
      };
    return { paragraph: piece };
  });
}
