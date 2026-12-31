import type { MetadataRoute } from 'next';
import { fetchArticles } from '@/features/articles/data/public-articles';
import {
  fetchPublicCategories,
  fetchPublicProducts,
} from '@/features/catalog/data/catalog-api';
import { categoryHref } from '@/features/catalog/model/product-filter';
import type { PublicCategoryTreeItem } from '@/features/catalog/model/public-product';
import { absoluteUrl } from '@/lib/seo';
import { fetchPublicPolicies } from '@/features/shop/data/public-policies';
import { shopPolicies } from '@/features/shop/model/shop-policies';

export const dynamic = 'force-dynamic';

const PRODUCTS_PER_REQUEST = 100;
const ARTICLES_PER_REQUEST = 48;
/** Một sơ đồ web chứa tối đa 50.000 địa chỉ; shop còn rất xa mức đó. */
const MAX_REQUESTS = 100;

async function everyPage<T>(
  read: (page: number) => Promise<{ items: T[]; totalPages: number } | null>
): Promise<T[]> {
  const items: T[] = [];
  for (let page = 0; page < MAX_REQUESTS; page++) {
    const result = await read(page);
    items.push(...(result?.items ?? []));
    if (!result || page + 1 >= result.totalPages) break;
  }
  return items;
}

const withChildren = (
  categories: PublicCategoryTreeItem[]
): PublicCategoryTreeItem[] =>
  categories.flatMap((category) => [
    category,
    ...withChildren(category.children ?? []),
  ]);

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [categories, products, articles, policies] = await Promise.all([
    fetchPublicCategories(),
    everyPage((page) =>
      fetchPublicProducts({ page, size: PRODUCTS_PER_REQUEST })
    ),
    everyPage((page) => fetchArticles({ page, size: ARTICLES_PER_REQUEST })),
    fetchPublicPolicies(),
  ]);

  return [
    ...['/', '/products', '/news'].map((path) => ({ url: absoluteUrl(path) })),
    ...policies.map(({ kind }) => ({ url: absoluteUrl(shopPolicies[kind].href) })),
    ...withChildren(categories).map(({ slug }) => ({
      url: absoluteUrl(categoryHref(slug)),
    })),
    ...products.map(({ slug }) => ({ url: absoluteUrl(`/products/${slug}`) })),
    ...articles.map(({ slug, publishedOn }) => ({
      url: absoluteUrl(`/news/${slug}`),
      lastModified: publishedOn,
    })),
  ];
}
