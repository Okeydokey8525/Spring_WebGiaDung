import type { Metadata } from 'next';
import { AdminCreateProductForm } from '@/features/admin/products/components/admin-create-product-form';

export const metadata: Metadata = {
  title: 'Thêm sản phẩm mới | Quản trị HomeStore',
};

export default function NewProductPage() {
  return <AdminCreateProductForm />;
}

