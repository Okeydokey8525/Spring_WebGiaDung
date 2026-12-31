import { GoogleReadiness } from '@/features/admin/goods/components/google-readiness';
import { siteUrl } from '@/lib/seo';

export const metadata = { title: 'Kiểm tra dữ liệu Google' };

export default function Page() {
  return <GoogleReadiness siteUrl={siteUrl} />;
}
