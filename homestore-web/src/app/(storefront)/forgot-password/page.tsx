import Link from 'next/link';
import { AuthShell } from '@/components/auth/auth-shell';
import { fetchShop } from '@/features/shop/data/public-shop';
import { contactOf } from '@/lib/config/shop';

export default async function ForgotPasswordPage() {
  const contact = contactOf(await fetchShop());
  return (
    <AuthShell
      eyebrow="Hỗ trợ tài khoản"
      title="Quên mật khẩu"
      description="Liên hệ shop để được hỗ trợ khôi phục quyền truy cập."
      footer={<Link href="/login" className="font-semibold underline">Quay lại đăng nhập</Link>}
    >
      <div className="grid gap-3">
        {contact.callHref && <a href={contact.callHref} className="font-semibold underline">Gọi shop</a>}
        {contact.zaloHref && <a href={contact.zaloHref} className="font-semibold underline">Nhắn Zalo</a>}
        {contact.messengerHref && <a href={contact.messengerHref} className="font-semibold underline">Nhắn Messenger</a>}
        {!contact.callHref && !contact.zaloHref && !contact.messengerHref && (
          <p>Shop đang cập nhật kênh hỗ trợ tài khoản.</p>
        )}
      </div>
    </AuthShell>
  );
}
