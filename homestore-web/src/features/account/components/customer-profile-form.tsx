'use client';

import React, { useEffect, useState } from 'react';
import type { AuthRole, AuthUser } from '@/lib/auth/types';
import { fetchCurrentUser } from '@/lib/auth/client';
import { updateCustomerProfile, changeCustomerPassword } from '../data/account-api';

const roleNames: Record<AuthRole, string> = {
  CUSTOMER: 'Khách hàng',
  STAFF: 'Nhân viên của shop',
  ADMIN: 'Chủ shop',
};

export function CustomerProfileForm() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Profile info state
  const [fullName, setFullName] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // Password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSavingPassword, setIsSavingPassword] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    async function loadUser() {
      try {
        setIsLoading(true);
        const currentUser = await fetchCurrentUser();
        setUser(currentUser);
        if (currentUser) {
          setFullName(currentUser.fullName);
        }
      } catch {
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    }
    loadUser();
  }, []);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) return;

    try {
      setIsSavingProfile(true);
      setProfileFeedback(null);
      const updatedUser = await updateCustomerProfile({
        fullName: fullName.trim(),
      });
      setUser(updatedUser);
      setProfileFeedback({
        type: 'success',
        message: 'Cập nhật thông tin cá nhân thành công!',
      });
    } catch (err: unknown) {
      setProfileFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Lỗi khi cập nhật thông tin',
      });
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      setPasswordFeedback({
        type: 'error',
        message: 'Mật khẩu mới phải có tối thiểu 8 ký tự',
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordFeedback({
        type: 'error',
        message: 'Xác nhận mật khẩu mới không khớp',
      });
      return;
    }

    try {
      setIsSavingPassword(true);
      setPasswordFeedback(null);
      await changeCustomerPassword({
        currentPassword,
        newPassword,
        confirmPassword,
      });
      setPasswordFeedback({
        type: 'success',
        message: 'Đổi mật khẩu thành công! Hãy ghi nhớ mật khẩu mới của bạn.',
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: unknown) {
      setPasswordFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Lỗi khi đổi mật khẩu',
      });
    } finally {
      setIsSavingPassword(false);
    }
  };

  if (isLoading) {
    return (
      <div className="py-12 text-center text-xs text-[var(--color-muted)]">
        Đang tải thông tin tài khoản...
      </div>
    );
  }

  return (
    <div className="space-y-10">
      {/* Block 1: Profile Information */}
      <section className="space-y-4">
        <div>
          <h3 className="text-base font-bold text-[var(--color-primary)]">
            Thông tin cá nhân
          </h3>
          <p className="text-xs text-[var(--color-muted)]">
            Cập nhật tên hiển thị và thông tin cơ bản liên kết với tài khoản của bạn.
          </p>
        </div>

        {profileFeedback && (
          <div
            className={`rounded-lg p-3 text-xs font-semibold ${
              profileFeedback.type === 'success'
                ? 'bg-emerald-50 text-emerald-800'
                : 'bg-rose-50 text-rose-800'
            }`}
          >
            {profileFeedback.message}
          </div>
        )}

        <form onSubmit={handleUpdateProfile} className="space-y-4 max-w-lg">
          <div>
            <label className="block text-xs font-bold text-slate-700">
              Họ và tên *
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700">
              Địa chỉ Email
            </label>
            <input
              type="email"
              disabled
              value={user?.email || ''}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs text-slate-500 cursor-not-allowed"
            />
            <span className="text-[10px] text-slate-400">
              Email dùng để đăng nhập và nhận thông báo đơn hàng (không thể thay đổi).
            </span>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700">
              Vai trò tài khoản
            </label>
            <input
              type="text"
              disabled
              value={user ? roleNames[user.role] : ''}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs text-slate-500 cursor-not-allowed"
            />
          </div>

          <button
            type="submit"
            disabled={isSavingProfile}
            className="inline-flex h-10 items-center justify-center rounded-lg bg-[var(--color-brand)] px-5 text-xs font-semibold text-white transition-colors hover:bg-[var(--color-brand-hover)] disabled:opacity-50"
          >
            {isSavingProfile ? 'Đang lưu...' : 'Lưu thay đổi'}
          </button>
        </form>
      </section>

      {/* Block 2: Security & Password */}
      <section className="space-y-4 border-t border-[var(--color-border)] pt-8">
        <div>
          <h3 className="text-base font-bold text-[var(--color-primary)]">
            Đổi mật khẩu bảo mật
          </h3>
          <p className="text-xs text-[var(--color-muted)]">
            Để bảo vệ tài khoản, hãy sử dụng mật khẩu mạnh tối thiểu 8 ký tự.
          </p>
        </div>

        {passwordFeedback && (
          <div
            className={`rounded-lg p-3 text-xs font-semibold ${
              passwordFeedback.type === 'success'
                ? 'bg-emerald-50 text-emerald-800'
                : 'bg-rose-50 text-rose-800'
            }`}
          >
            {passwordFeedback.message}
          </div>
        )}

        <form onSubmit={handleChangePassword} className="space-y-4 max-w-lg">
          <div>
            <label className="block text-xs font-bold text-slate-700">
              Mật khẩu hiện tại *
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-slate-900"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-700">
                Mật khẩu mới *
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Tối thiểu 8 ký tự"
                className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700">
                Xác nhận mật khẩu mới *
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Nhập lại mật khẩu mới"
                className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-slate-900"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSavingPassword}
            className="inline-flex h-10 items-center justify-center rounded-lg bg-slate-900 px-5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-50"
          >
            {isSavingPassword ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}
          </button>
        </form>
      </section>
    </div>
  );
}
