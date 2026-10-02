'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { AuthField } from '@/components/auth/auth-field';
import { AuthShell } from '@/components/auth/auth-shell';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSent, setIsSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;

    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      setIsSent(true);
    }, 800);
  };

  return (
    <AuthShell
      eyebrow="Khôi phục tài khoản"
      title="Quên mật khẩu?"
      description="Nhập email tài khoản đã đăng ký để nhận liên kết đặt lại mật khẩu an toàn."
      footer={
        <Link
          href="/login"
          className="font-semibold text-[var(--color-brand-hover)] underline-offset-4 hover:underline"
        >
          ← Quay lại đăng nhập
        </Link>
      }
    >
      <div className="mb-7">
        <h2 className="text-2xl font-bold text-[var(--color-primary)]">
          Khôi phục mật khẩu
        </h2>
        <p className="mt-2 text-sm leading-6 text-[var(--color-muted)]">
          Chúng tôi sẽ gửi một liên kết xác thực đến hòm thư của bạn.
        </p>
      </div>

      {isSent ? (
        <div className="space-y-4 rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-800">
          <p className="text-sm font-semibold">
            ✓ Đã gửi hướng dẫn khôi phục mật khẩu!
          </p>
          <p className="text-xs leading-5">
            Liên kết đặt lại mật khẩu đã được gửi tới <strong>{email}</strong>. Vui lòng kiểm tra hộp thư đến (hoặc thư mục Spam).
          </p>
          <div className="pt-2">
            <Link
              href="/login"
              className="inline-flex min-h-10 items-center justify-center rounded-lg bg-emerald-700 px-4 text-xs font-semibold text-white hover:bg-emerald-800 transition-colors"
            >
              Về trang Đăng nhập
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          <AuthField
            id="forgot-email"
            name="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            label="Email tài khoản"
            placeholder="ban@example.com"
            autoComplete="email"
          />

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex min-h-12 w-full items-center justify-center rounded-[var(--radius-control)] bg-[var(--color-brand)] px-5 font-semibold text-white transition-colors hover:bg-[var(--color-brand-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)] disabled:opacity-60"
          >
            {isSubmitting ? 'Đang xử lý...' : 'Gửi hướng dẫn'}
          </button>
        </form>
      )}
    </AuthShell>
  );
}
