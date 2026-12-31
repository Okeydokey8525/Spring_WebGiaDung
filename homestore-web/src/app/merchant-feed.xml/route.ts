import { SHOP_NAME } from '@/lib/config/shop';
import { inspectOffer, type MerchantOffer } from '@/features/catalog/model/merchant-offer';
import { absoluteUrl, siteUrl } from '@/lib/seo';

const API = (process.env.HOMESTORE_API_ORIGIN ?? 'http://localhost:18080').replace(/\/+$/, '');
const PAGE_SIZE = 500;
const MAX_PAGES = 200;

function xml(value: string): string {
  return Array.from(value).filter((character) => {
    const point = character.codePointAt(0)!;
    return point === 9 || point === 10 || point === 13
      || (point >= 32 && point <= 0xd7ff) || (point >= 0xe000 && point <= 0xfffd) || point >= 0x10000;
  }).join('')
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&apos;');
}

function itemXml(offer: MerchantOffer): string {
  const { title, description, picture, issues } = inspectOffer(offer, siteUrl ?? 'http://localhost:3000');
  if (issues.length || !picture) return '';
  return [
    '<item>',
    `<g:id>${offer.variantId}</g:id>`,
    `<g:title>${xml(title)}</g:title>`,
    `<g:description>${xml(description)}</g:description>`,
    `<g:link>${xml(absoluteUrl(`/products/${encodeURIComponent(offer.slug)}?loai=${offer.variantId}`))}</g:link>`,
    `<g:image_link>${xml(picture.href)}</g:image_link>`,
    `<g:price>${offer.price} ${offer.currency}</g:price>`,
    `<g:availability>${offer.inStock ? 'in_stock' : 'out_of_stock'}</g:availability>`,
    offer.brand ? `<g:brand>${xml(offer.brand)}</g:brand>` : '',
    '</item>',
  ].join('');
}

export async function GET() {
  if (!siteUrl?.startsWith('https://'))
    return new Response('Chưa cấu hình tên miền HTTPS của cửa hàng.', { status: 404 });
  const items: string[] = [];
  let after = 0;
  try {
    for (let page = 0; page < MAX_PAGES; page++) {
      const response = await fetch(`${API}/api/v1/merchant/products?after=${after}&size=${PAGE_SIZE}`, {
        cache: 'no-store',
        headers: { Accept: 'application/json' },
      });
      if (!response.ok) throw new Error('Catalog unavailable');
      const offers = await response.json() as MerchantOffer[];
      for (const offer of offers) items.push(itemXml(offer));
      if (offers.length < PAGE_SIZE) {
        const channel = `<title>${xml(SHOP_NAME)}</title><link>${xml(siteUrl)}</link><description>${xml(SHOP_NAME)}</description>`;
        return new Response(
          `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel>${channel}${items.join('')}</channel></rss>`,
          { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8', 'Cache-Control': 'no-store' } }
        );
      }
      after = offers[offers.length - 1].variantId;
    }
  } catch {
    return new Response('Danh sách hàng tạm thời chưa có.', { status: 503 });
  }
  return new Response('Danh sách hàng vượt giới hạn của một nguồn.', { status: 503 });
}
