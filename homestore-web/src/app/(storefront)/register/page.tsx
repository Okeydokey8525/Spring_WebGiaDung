import type { Metadata } from 'next';
import Link from 'next/link';
import { RegisterForm } from '@/components/auth/register-form';
import { AuthShell } from '@/components/auth/auth-shell';

export const metadata: Metadata = {
  title: 'Đăng ký',
  description: 'Tạo tài khoản Gia Dụng Trâm Ank.',
};

export default function RegisterPage() {
  return (
    <AuthShell
      eyebrow="Tạo tài khoản"
      title="Mua sắm cùng Trâm Ank"
      description="Tạo tài khoản để theo dõi các đơn hàng đã đặt."
      picture="/anh-banner/khan-bong-tram-ank.jpg"
      footer={
        <p>
          Đã có tài khoản?
          <Link
            href="/login"
            className="ml-1.5 font-semibold text-[var(--color-brand-hover)] underline-offset-4 hover:underline"
          >
            Đăng nhập
          </Link>
        </p>
      }
    >
      <div className="mb-7">
        <h2 className="text-2xl font-bold text-[var(--color-primary)]">
          Đăng ký
        </h2>
        <p className="mt-2 text-sm leading-6 text-[var(--color-muted)]">
          Tạo tài khoản khách hàng Gia Dụng Trâm Ank bằng email và mật khẩu của
          bạn.
        </p>
      </div>

      <RegisterForm />
    </AuthShell>
  );
}
