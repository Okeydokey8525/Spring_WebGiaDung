import React from 'react';
import type { Metadata } from 'next';
import { AdminShell } from '@/components/admin/admin-shell';

export const metadata: Metadata = {
  title: {
    default: 'Quản trị | Gia Dụng Trâm Anh',
    template: '%s | Quản trị Gia Dụng Trâm Anh',
  },
  description: 'Giao diện quản trị nội bộ Gia Dụng Trâm Anh.',
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AdminShell>{children}</AdminShell>;
}
