import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { HOME_SECTIONS, type HomeSection } from '@/features/home/data/home-api';
import { getServerAuthUser } from '@/lib/auth/server';
import { HomeContent } from '../_home-content';

export const metadata: Metadata = {
  title: 'Xem trước trang chủ',
  robots: { index: false, follow: false },
};

export default async function HomePreviewPage({
  searchParams,
}: {
  searchParams: Promise<{ sections?: string | string[]; groups?: string | string[] }>;
}) {
  const user = await getServerAuthUser();
  if (!user || user.mustChangePassword || (user.role !== 'ADMIN' && !user.parts.includes('BANNERS'))) {
    notFound();
  }
  const { sections, groups } = await searchParams;
  const accepted = new Set<string>(HOME_SECTIONS);
  const order = typeof sections === 'string'
    ? sections.split(',').filter((key): key is HomeSection => accepted.has(key))
    : [];
  const blockIds = typeof groups === 'string'
    ? groups.split(',').filter((id) => /^[1-9]\d{0,14}$/.test(id)).map(Number)
    : [];

  return (
    <HomeContent preview={{ sections: [...new Set(order)], groups: [...new Set(blockIds)].slice(0, 6) }} />
  );
}
