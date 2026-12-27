import type { Metadata } from 'next';
import { BrandForm } from '@/features/admin/taxonomy/components/brand-form';

export const metadata: Metadata = { title: 'Thêm hãng' };

export default function NewBrandPage() {
  return <BrandForm />;
}
