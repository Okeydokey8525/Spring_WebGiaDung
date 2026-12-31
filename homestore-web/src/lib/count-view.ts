import { getCsrfToken } from '@/lib/auth/client';
import { todayDate } from '@/lib/format-date';

const COUNTED_KEY = {
  products: 'gia-dung-tram-anh:da-tinh-luot-xem',
  articles: 'gia-dung-tram-anh:da-tinh-luot-doc',
};

/**
 * Báo máy chủ một lượt xem món hoặc bài, để trang chủ và trang tin biết thứ gì đang được quan tâm. Mỗi máy tính
 * một lần cho mỗi món, mỗi bài trong ngày; chỉ gửi thứ được xem, không gửi ai xem.
 */
export async function countView(kind: keyof typeof COUNTED_KEY, slug: string, fromSearch = false) {
  try {
    const today = todayDate();
    const saved = JSON.parse(
      localStorage.getItem(COUNTED_KEY[kind]) ?? 'null'
    ) as { day: string; slugs: string[] } | null;
    const counted = saved?.day === today ? saved.slugs : [];
    if (counted.includes(slug)) return;
    localStorage.setItem(
      COUNTED_KEY[kind],
      JSON.stringify({ day: today, slugs: [...counted, slug] })
    );
    const csrf = await getCsrfToken();
    const source = kind === 'products' && fromSearch ? '?fromSearch=true' : '';
    await fetch(`/api/backend/v1/${kind}/${encodeURIComponent(slug)}/views${source}`, {
      method: 'POST',
      credentials: 'include',
      headers: { [csrf.headerName]: csrf.token },
    });
  } catch {
    // Thiếu một lượt xem thì khách không mất gì.
  }
}
