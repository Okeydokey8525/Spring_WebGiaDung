import type { Metadata } from 'next';
import { PromotionEditor } from '@/features/admin/promotions/components/promotion-editor';

export const metadata: Metadata = { title: 'Tạo đợt giảm giá' };

export default function NewPromotionPage() {
  return <PromotionEditor />;
}
