import type { Metadata } from 'next';
import { CustomerList } from '@/features/admin/customers/components/customer-list';
import { pageTitle } from '@/features/admin/goods/components/styles';

export const metadata: Metadata = { title: 'Khách hàng' };

export default function AdminCustomersPage() {
  return (
    <>
      <h1 className={pageTitle}>Khách hàng</h1>
      <CustomerList />
    </>
  );
}
