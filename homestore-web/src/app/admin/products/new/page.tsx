import type { Metadata } from 'next';
import { GoodsCreate } from '@/features/admin/goods/components/goods-create';

export const metadata: Metadata = { title: 'Đăng món mới' };

export default function NewProductPage() {
  return <GoodsCreate />;
}
