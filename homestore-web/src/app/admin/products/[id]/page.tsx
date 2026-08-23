import type { Metadata } from 'next';
import { parseProductEditorTab } from '@/features/admin/products/product-editor-tabs';
import { AdminProductEditorContainer } from '@/features/admin/products/components/admin-product-editor-container';

export const metadata: Metadata = {
  title: 'Chỉnh sửa sản phẩm | Admin HomeStore',
};

interface EditProductPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function EditProductPage({
  params,
  searchParams,
}: EditProductPageProps) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const activeTab = parseProductEditorTab(query.tab);

  return <AdminProductEditorContainer id={id} activeTab={activeTab} />;
}
